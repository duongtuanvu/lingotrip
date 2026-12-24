import { expect, test, type Page } from "@playwright/test";
import { clearWordCard } from "./helpers/life-object.ts";

const normal = "/?life=walk&destination=china";
const preview = normal + "&life-clock=preview";
const exterior = "hutong";
const shop = "restaurant";
const clockKey = "lingotrip:life:clock:v1:china";
const profileKey = "lingotrip:life:character:v1:china";
const heritage = [
  profileKey,
  "lingotrip:life:wallet:v1:china",
  "lingotrip:rpg:inventory:beijing:v1",
  "lingotrip:life:career:restaurant:v1:china",
];
const stage = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
const canvas = (page: Page) => stage(page).locator("canvas");
const sign = (page: Page) =>
  page.getByRole("region", {
    name: "Giờ mở cửa nhà hàng",
    exact: true,
  });
const output = (page: Page) => page.getByLabel("Thời gian trong game");
const wait = (page: Page) =>
  page.getByRole("button", { name: "Chờ 15 phút", exact: true });
const read = (page: Page, keys: string[]) =>
  page.evaluate((keys) => keys.map((key) => localStorage.getItem(key)), keys);

async function seed(page: Page, ending: boolean) {
  const elapsedMinutes = ending ? 20 * 60 + 45 : 9 * 60 + 45;
  await page.emulateMedia({ reducedMotion: "reduce" });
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
          // Monday has no hospitality shift boundary at the restaurant opening or closing.
          role: "hospitality",
          beginning: "settling",
          goal: "career",
          name: "Lữ khách An",
        },
      },
      "lingotrip:life:walk:v1:china": {
        version: 1,
        walk: ending
          ? { world: shop, position: { x: 5.15, y: 10.38 } }
          : { world: exterior, position: { x: 9.57, y: 5.5 } },
      },
      [clockKey]: {
        version: 1,
        destination: "china",
        clock: { version: 1, elapsedMinutes },
      },
      [heritage[2]]: "unchanged-travel",
      [heritage[3]]: { version: 1, day: 1, stage: "handed-over" },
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
  const box = (await render.boundingBox())!;
  const view = await render.evaluate((element) => ({
    x: Number(element.dataset.cameraX),
    y: Number(element.dataset.cameraY),
    zoom: Number(element.dataset.cameraZoom),
  }));
  await expect(render).toHaveAttribute("data-life-restaurant-door-hit", /,/);
  const [px, py] = (await render.getAttribute("data-life-restaurant-door-hit"))!
    .split(",")
    .map(Number);
  const x = box.x + box.width / 2 + (px - view.x) * view.zoom;
  const y = box.y + box.height / 2 + (py - view.y) * view.zoom;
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

test("the preview restaurant opens at 10:00 without changing the existing Hutong door", async ({
  page,
  isMobile,
}) => {
  await seed(page, false);
  await page.goto(normal);
  await expect(canvas(page)).toHaveAttribute("data-scene", exterior);
  await expect(sign(page)).toHaveCount(0);
  const stable = await read(page, heritage);

  await page.goto(preview);
  await expect(output(page)).toContainText("09:45");
  await expect(sign(page)).toContainText(/chưa mở cửa|đang đóng cửa/i);
  await expect(sign(page)).toContainText("10:00");
  await wait(page).click();
  await expect(output(page)).toContainText("10:00");
  await expect(sign(page)).toContainText(/đang mở cửa/i);
  await expect(sign(page)).toContainText("21:00");
  await tap(page, isMobile, exterior);
  await expect(canvas(page)).toHaveAttribute("data-scene", shop);
  await expect(sign(page)).toHaveCount(0);
  expect(await read(page, heritage)).toEqual(stable);
});

test("the restaurant closes at 21:00, but the real exit and entrance remain available", async ({
  page,
  isMobile,
}) => {
  await seed(page, true);
  await page.goto(preview);
  await expect(canvas(page)).toHaveAttribute("data-scene", shop);
  await expect(output(page)).toContainText("20:45");
  const stable = await read(page, heritage);
  await wait(page).click();
  await expect(output(page)).toContainText("21:00");
  const savedClock = await read(page, [clockKey]);
  await page.reload();
  await expect(canvas(page)).toHaveAttribute("data-scene", shop);
  await expect(output(page)).toContainText("21:00");
  await tap(page, isMobile, shop);
  await expect(canvas(page)).toHaveAttribute("data-scene", exterior);
  await expect(stage(page)).toHaveAttribute("data-position", "9.57,4.94");
  await expect(sign(page)).toContainText(/đang đóng cửa|đã đóng cửa/i);
  await expect(sign(page)).toContainText("10:00");
  // I06-B04 is advisory even after closing. The shop's separate access
  // policy must not leak into restaurant portal handling.
  await tap(page, isMobile, exterior);
  await expect(canvas(page)).toHaveAttribute("data-scene", shop);
  expect(await read(page, [clockKey])).toEqual(savedClock);
  expect(await read(page, heritage)).toEqual(stable);
});
