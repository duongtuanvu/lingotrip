import { expect, test, type Page } from "@playwright/test";
import { streetRainActor } from "../../apps/web/src/life-street-rain-actor.ts";
import { lifeOffice } from "../../packages/core/life-office-world.ts";
import { clearWordCard } from "./helpers/life-object.ts";

const normal = "/?life=walk&destination=china";
const preview = normal + "&life-clock=preview";
const clockKey = "lingotrip:life:clock:v1:china";
const profileKey = "lingotrip:life:character:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const walletKey = "lingotrip:life:wallet:v1:china";
const canvas = (p: Page) =>
  p.getByRole("region", { name: "Khu đi thử Life" }).locator("canvas");
const weather = (p: Page) => p.getByLabel("Thời tiết trong game");
const read = (page: Page, keys: string[]) =>
  page.evaluate((keys) => keys.map((key) => localStorage.getItem(key)), keys);
async function seed(
  page: Page,
  reducedMotion: "reduce" | "no-preference",
  corrupt = false,
  shelterScene = false,
) {
  await page.emulateMedia({ reducedMotion });
  await page.addInitScript(
    (records) => {
      for (const [key, value] of Object.entries(records))
        if (localStorage.getItem(key) === null)
          localStorage.setItem(key, JSON.stringify(value));
    },
    {
      [profileKey]: {
        version: 1,
        revision: 1,
        character: {
          destination: "china",
          look: "traveler-male",
          role: "office",
          beginning: "settling",
          goal: "career",
          name: "Lữ khách An",
        },
      },
      "lingotrip:life:walk:v1:china": {
        version: 1,
        walk: {
          world: lifeOffice.street,
          position: shelterScene ? { x: 2, y: 5.1 } : { x: 8.24, y: 4.7 },
        },
      },
      [clockKey]: {
        version: 1,
        destination: "china",
        clock: {
          version: corrupt ? 99 : 1,
          elapsedMinutes: 8 * 1440 + (shelterScene ? 17 : 11) * 60 + 45,
        },
      },
      [travelKey]: "unchanged-Travel",
    },
  );
}
async function tap(
  page: Page,
  mobile: boolean,
  world: string,
  badge = "data-life-office-door-hit",
) {
  const render = canvas(page);
  await expect(render).toBeAttached();
  await render.scrollIntoViewIfNeeded();
  await expect(render).toHaveAttribute("data-scene", world);
  await expect(render).toHaveAttribute("data-renderer", "layered");
  await expect(render).toHaveAttribute("data-camera-zoom", /\d/);
  await expect(render).toHaveAttribute(badge, /,/);
  // A new scene is reported before its smooth camera and flex layout settle.
  await expect
    .poll(() =>
      render.evaluate(async (element) => {
        const measure = () => {
          const b = element.getBoundingClientRect();
          return [
            element.dataset.cameraX,
            element.dataset.cameraY,
            b.x,
            b.y,
            b.width,
            b.height,
          ].join(",");
        };
        const first = measure();
        for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
        return first === measure();
      }),
    )
    .toBe(true);
  const { x, y } = await render.evaluate((element, badge) => {
    const box = element.getBoundingClientRect();
    const [px, py] = element.getAttribute(badge)!.split(",").map(Number);
    const zoom = Number(element.dataset.cameraZoom);
    return {
      x: box.x + box.width / 2 + (px - Number(element.dataset.cameraX)) * zoom,
      y: box.y + box.height / 2 + (py - Number(element.dataset.cameraY)) * zoom,
    };
  }, badge);
  await clearWordCard(page, { x, y });
  expect(
    await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.tagName,
      { x, y },
    ),
  ).toBe("CANVAS");
  if (mobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

test("rain paints the street after noon and does not block the real office door", async ({
  page,
  isMobile,
}, info) => {
  await seed(page, "no-preference");
  const view = canvas(page);
  await page.goto(normal);
  await expect(view).toHaveAttribute("data-scene", "dongcheng");
  await expect(weather(page)).toHaveCount(0);
  expect(await view.getAttribute("data-life-weather")).toBeNull();
  const heritage = await read(page, [profileKey, travelKey, walletKey]);
  await page.goto(preview);
  await expect(view).toHaveAttribute("data-life-weather", "clear");
  await expect(weather(page)).toHaveText("Trời quang.");
  await expect(view).toHaveAttribute("data-camera-zoom", /\d/);
  const clear = await view.screenshot({
    path: info.outputPath("dongcheng-clear.png"),
    scale: "css",
  });
  await page.getByRole("button", { name: "Chờ 15 phút", exact: true }).click();
  await page.getByRole("button", { name: "Xác nhận chờ", exact: true }).click();
  await expect(page.getByLabel("Thời gian trong game")).toContainText("12:00");
  await expect(weather(page)).toHaveText("Trời đang mưa.");
  await expect(view).toHaveAttribute("data-life-weather", "rain");
  await expect(view).toHaveAttribute("data-life-weather-motion", "animated");
  await expect(view).toHaveAttribute("data-life-weather-particle-count", "24");
  const wet = await view.screenshot({
    path: info.outputPath("dongcheng-rain.png"),
    scale: "css",
  });
  expect(wet.equals(clear)).toBe(false);
  const clock = await read(page, [clockKey]);
  await page.reload();
  await expect(weather(page)).toHaveText("Trời đang mưa.");
  await tap(page, isMobile, lifeOffice.street);
  await expect(view).toHaveAttribute("data-scene", lifeOffice.world);
  await expect(weather(page)).toHaveCount(0);
  expect(await view.getAttribute("data-life-weather")).toBeNull();
  expect(await view.getAttribute("data-life-weather-motion")).toBeNull();
  await tap(page, isMobile, lifeOffice.world);
  await expect(view).toHaveAttribute("data-scene", lifeOffice.street);
  await expect(view).toHaveAttribute("data-life-weather", "rain");
  expect(await read(page, [clockKey])).toEqual(clock);
  expect(await read(page, [profileKey, travelKey, walletKey])).toEqual(
    heritage,
  );
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(await page.evaluate(() => window.innerWidth));
});

test("reduced motion shows weather text without moving particles or a new audio stream", async ({
  page,
}) => {
  await seed(page, "reduce");
  await page.goto(preview);
  await expect(weather(page)).toHaveText("Trời quang.");
  await page.getByRole("button", { name: "Chờ 15 phút", exact: true }).click();
  await page.getByRole("button", { name: "Xác nhận chờ", exact: true }).click();
  const view = canvas(page);
  await expect(weather(page)).toHaveText("Trời đang mưa.");
  await expect(view).toHaveAttribute("data-life-weather-motion", "static");
  await expect(view).toHaveAttribute("data-life-weather-particle-count", "0");
  await expect(page.locator("audio")).toHaveCount(0);
});

test("invalid saved clock does not show weather or overwrite the save", async ({
  page,
}) => {
  await seed(page, "no-preference", true);
  await page.goto(preview);
  const saved = await read(page, [clockKey]);
  await expect(canvas(page)).toHaveAttribute("data-scene", "dongcheng");
  await expect(page.getByLabel("Thời gian trong game")).toHaveText(
    "Chưa đọc được giờ trong game.",
  );
  await expect(weather(page)).toHaveCount(0);
  expect(await canvas(page).getAttribute("data-life-weather")).toBeNull();
  expect(await read(page, [clockKey])).toEqual(saved);
});

test("weather audio loads only after consent and stops on indoor entry", async ({
  page,
  context,
  isMobile,
}) => {
  const requests: string[] = [];
  context.on("request", (request) => {
    const path = new URL(request.url()).pathname;
    if (path.startsWith("/audio/ambience/")) requests.push(path);
  });
  const toggle = page.getByRole("button", { name: "Âm nền", exact: true });
  const media = page.locator("audio[data-ambient-audio]");
  const view = canvas(page);
  const playing = () =>
    media.evaluate((el) => {
      const audio = el as HTMLAudioElement;
      return !audio.paused && audio.readyState >= 2;
    });
  await seed(page, "no-preference");
  await page.goto(normal);
  await expect(view).toHaveAttribute("data-scene", lifeOffice.street);
  await expect(toggle).toHaveCount(0);
  expect(requests).toEqual([]);
  await page.goto(preview);
  await expect(weather(page)).toHaveText("Trời quang.");
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await expect(media).toHaveCount(0);
  expect(requests).toEqual([]);
  await toggle.click();
  await expect(media).toHaveCount(1);
  await expect(media).toHaveAttribute("data-ambient-audio", "street");
  await expect.poll(playing).toBe(true);
  expect(requests).toContain("/audio/ambience/street.mp3");
  expect(requests).not.toContain("/audio/ambience/rain.mp3");
  await page.getByRole("button", { name: "Chờ 15 phút", exact: true }).click();
  await page.getByRole("button", { name: "Xác nhận chờ", exact: true }).click();
  await expect(weather(page)).toHaveText("Trời đang mưa.");
  await expect(media).toHaveCount(1);
  await expect(media).toHaveAttribute("data-ambient-audio", "rain");
  await expect.poll(playing).toBe(true);
  expect(requests).toContain("/audio/ambience/rain.mp3");
  expect([...new Set(requests)].sort()).toEqual([
    "/audio/ambience/rain.mp3",
    "/audio/ambience/street.mp3",
  ]);
  const previous = await media.elementHandle();
  await tap(page, isMobile, lifeOffice.street);
  await expect(view).toHaveAttribute("data-scene", lifeOffice.world);
  await expect(media).toHaveCount(0);
  expect(
    await previous?.evaluate((el) => (el as HTMLAudioElement).paused),
  ).toBe(true);
  await previous?.dispose();
  await tap(page, isMobile, lifeOffice.world);
  await expect(view).toHaveAttribute("data-scene", lifeOffice.street);
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await expect(media).toHaveCount(0);
  await toggle.click();
  await expect(media).toHaveAttribute("data-ambient-audio", "rain");
  await expect.poll(playing).toBe(true);
  const rested = await media.elementHandle();
  await toggle.click();
  await expect(media).toHaveCount(0);
  expect(await rested?.evaluate((el) => (el as HTMLAudioElement).paused)).toBe(
    true,
  );
  await rested?.dispose();
});

test("Lý Văn walks with his umbrella to the shelter and returns when the rain stops", async ({
  page,
  isMobile,
}, info) => {
  test.setTimeout(55_000);
  await seed(page, "no-preference", false, true);
  await page.goto(preview);
  const view = canvas(page);
  await expect(view).toHaveAttribute("data-scene", "dongcheng");
  await expect(weather(page)).toHaveText("Trời đang mưa.");
  const home = { x: 10.7, y: 5.7 };
  const target = streetRainActor.waitingPoint;
  const attr = "data-life-rain-actor-position";
  const at = async (p: { x: number; y: number }) => {
    const pos = await view.getAttribute(attr);
    if (!pos) return Infinity;
    const [x, y] = pos.split(",").map(Number);
    return Math.hypot(x - p.x, y - p.y);
  };
  await expect
    .poll(async () => Math.min(await at(home), await at(target)))
    .toBeGreaterThan(0.2);
  await expect.poll(() => at(target), { timeout: 16000 }).toBeLessThan(0.08);
  await tap(page, isMobile, "dongcheng", "data-life-rain-actor-badge");
  await expect(
    page.getByRole("status").filter({ hasText: /^Lý Văn$/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Khu đi thử Life" }),
  ).toHaveAttribute("data-position", "2.00,5.10");
  await view.screenshot({
    path: info.outputPath("ly-van-umbrella.png"),
    scale: "css",
  });
  await page.getByRole("button", { name: "Chờ 15 phút", exact: true }).click();
  await expect(weather(page)).toHaveText("Trời nhiều mây.");
  await expect.poll(() => at(home), { timeout: 16000 }).toBeLessThan(0.08);
});
