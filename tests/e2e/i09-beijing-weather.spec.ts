import { expect, test, type Page } from "@playwright/test";
import { lifeOffice } from "../../packages/core/life-office-world.ts";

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
        walk: { world: lifeOffice.street, position: { x: 8.24, y: 4.7 } },
      },
      [clockKey]: {
        version: 1,
        destination: "china",
        clock: {
          version: corrupt ? 99 : 1,
          elapsedMinutes: 8 * 1440 + 11 * 60 + 45,
        },
      },
      [travelKey]: "unchanged-Travel",
    },
  );
}
async function tap(page: Page, mobile: boolean, world: string) {
  const render = canvas(page);
  await expect(render).toBeAttached();
  await render.scrollIntoViewIfNeeded();
  await expect(render).toHaveAttribute("data-scene", world);
  await expect(render).toHaveAttribute("data-renderer", "layered");
  await expect(render).toHaveAttribute("data-camera-zoom", /\d/);
  await expect(render).toHaveAttribute("data-life-office-door-hit", /,/);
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
  const { x, y } = await render.evaluate((element) => {
    const box = element.getBoundingClientRect();
    const [px, py] = element.dataset.lifeOfficeDoorHit!.split(",").map(Number);
    const zoom = Number(element.dataset.cameraZoom);
    return {
      x: box.x + box.width / 2 + (px - Number(element.dataset.cameraX)) * zoom,
      y: box.y + box.height / 2 + (py - Number(element.dataset.cameraY)) * zoom,
    };
  });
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
