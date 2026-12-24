import { expect, test, type Page } from "@playwright/test";
import { streetRainActor } from "../../apps/web/src/life-street-rain-actor.ts";
import { lifeRainRouteReading } from "../../packages/language/life-rain-route-card.ts";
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

const card = "data-life-rain-card-badge";
const actor = "data-life-rain-actor-badge";
const reading = (page: Page) =>
  page.getByRole("region", { name: "Thẻ chỉ đường của Lý Văn", exact: true });
const wait = (page: Page) =>
  page.getByRole("button", { name: "Chờ 15 phút", exact: true });
async function waitForLi(page: Page) {
  const view = canvas(page);
  await view.scrollIntoViewIfNeeded();
  const target = streetRainActor.waitingPoint;
  await expect
    .poll(
      async () => {
        const value = await view.getAttribute("data-life-rain-actor-position");
        if (!value) return Infinity;
        const [x, y] = value.split(",").map(Number);
        return Math.hypot(x - target.x, y - target.y);
      },
      { timeout: 16000 },
    )
    .toBeLessThan(0.08);
}

test("the real rain card supports a wrong-answer retry, reload, and return to the sheltered Lý Văn", async ({
  page,
  isMobile,
}, info) => {
  test.setTimeout(75000);
  await seed(page, "no-preference", false, true);
  const keys = [profileKey, travelKey, walletKey];
  await page.goto(normal);
  await expect(canvas(page)).toHaveAttribute("data-scene", lifeOffice.street);
  await expect(canvas(page)).not.toHaveAttribute(card, /.+/);
  const stable = await read(page, keys);

  await page.goto(preview);
  await expect(page.getByLabel("Thời gian trong game")).toContainText("17:45");
  await expect(weather(page)).toHaveText("Trời đang mưa.");
  await waitForLi(page);
  await expect(canvas(page)).toHaveAttribute(card, /,/, { timeout: 12000 });
  await canvas(page).screenshot({
    path: info.outputPath("dongcheng-physical-card.png"),
    scale: "css",
  });
  await tap(page, isMobile, lifeOffice.street, card);
  const panel = reading(page);
  await expect(panel).toContainText(lifeRainRouteReading.zh);
  await panel.screenshot({
    path: info.outputPath("dongcheng-card-reading.png"),
    scale: "css",
  });
  await expect(
    panel.getByRole("button", { name: "Không nhận việc" }),
  ).toBeVisible();
  await panel
    .getByRole("button", {
      name: "Lâm đang đứng trước cửa xưởng.",
      exact: true,
    })
    .click();
  const correct = panel.getByRole("button", {
    name: "Lý Văn đang đứng cạnh nhà chờ xe buýt.",
    exact: true,
  });
  await expect(panel.getByRole("status")).toContainText("thử chọn lại");
  await expect(correct).toBeEnabled();
  await expect(panel.getByRole("button", { name: /Trả.*thẻ/i })).toHaveCount(0);
  await correct.click();
  await expect(panel.getByRole("status")).toContainText(
    "đã xác định đúng người nhận",
  );
  expect(await read(page, keys)).toEqual(stable);

  await page.reload();
  await expect(weather(page)).toHaveText("Trời đang mưa.");
  await waitForLi(page);
  await expect(panel.getByRole("status")).toContainText(
    "đã xác định đúng người nhận",
  );
  await expect(panel.getByRole("button", { name: /Trả.*thẻ/i })).toHaveCount(0);
  await tap(page, isMobile, lifeOffice.street, actor);
  const give = panel.getByRole("button", { name: /Trả.*thẻ/i });
  await expect(give).toBeVisible();
  await give.click();
  await expect(panel.getByRole("status")).toContainText("Bạn đã trả tấm thẻ");
  await expect(give).toHaveCount(0);

  // At day 9, 18:00 is explicitly no longer the current rain block.
  await wait(page).click();
  await expect(weather(page)).toHaveText("Trời nhiều mây.");
  await expect(canvas(page)).not.toHaveAttribute(card, /.+/);
  expect(await read(page, keys)).toEqual(stable);
});

test("an unclaimed physical card is removed when the rain stops", async ({
  page,
}) => {
  await seed(page, "no-preference", false, true);
  await page.goto(preview);
  await waitForLi(page);
  await expect(canvas(page)).toHaveAttribute(card, /,/, { timeout: 12000 });
  await wait(page).click();
  await expect(weather(page)).toHaveText("Trời nhiều mây.");
  await expect(canvas(page)).not.toHaveAttribute(card, /.+/);
  await expect(reading(page)).toHaveCount(0);
});

test("declining is optional and the card does not reappear in the same shower after reload", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(65_000);
  await seed(page, "reduce", false, true);
  await page.goto(preview);
  await waitForLi(page);
  await tap(page, isMobile, lifeOffice.street, card);
  const panel = reading(page);
  await panel
    .getByRole("button", { name: "Không nhận việc", exact: true })
    .click();
  await expect(panel.getByRole("status")).toContainText(
    "Bạn không nhận việc lần này",
  );
  await expect(canvas(page)).not.toHaveAttribute(card, /.+/);
  await page.reload();
  await waitForLi(page);
  await expect(canvas(page)).not.toHaveAttribute(card, /.+/);
  await expect(panel).toHaveCount(0);
});
