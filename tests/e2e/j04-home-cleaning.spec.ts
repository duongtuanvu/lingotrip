import { expect, test, type Page } from "@playwright/test";
import type { Point } from "../../packages/core/world.ts";
import { clearWordCard } from "./helpers/life-object.ts";
const stage = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
async function tap(page: Page, mobile: boolean, to: Point) {
  const canvas = stage(page).locator("canvas");
  await expect(canvas).toHaveAttribute("data-camera-zoom", /\d/);
  await canvas.scrollIntoViewIfNeeded();
  const box = (await canvas.boundingBox())!;
  const cam = await canvas.evaluate((el) => ({
    x: Number(el.dataset.cameraX),
    y: Number(el.dataset.cameraY),
    z: Number(el.dataset.cameraZoom),
  }));
  const at = {
    x: box.x + box.width / 2 + (to.x - cam.x) * cam.z,
    y: box.y + box.height / 2 + (to.y - cam.y) * cam.z,
  };
  await clearWordCard(page, at);
  expect(
    await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.tagName,
      at,
    ),
  ).toBe("CANVAS");
  if (mobile) await page.touchscreen.tap(at.x, at.y);
  else await page.mouse.click(at.x, at.y);
}
const walletKey = "lingotrip:life:wallet:v1:china";
const home = "beijing-life-apartment";
const clockKey = "lingotrip:life:clock:v1:china";
const canvas = (page: Page) => stage(page).locator("canvas");
const panel = (page: Page) =>
  page.getByRole("region", { name: "Nấu ăn trong căn hộ" });
const fixture = {
  "lingotrip:life:character:v1:china": {
    version: 1,
    revision: 1,
    character: {
      destination: "china",
      name: "An",
      role: "office",
      goal: "career",
      beginning: "settling",
      look: "traveler-male",
    },
  },
  "lingotrip:life:walk:v1:china": {
    version: 1,
    walk: { world: home, position: { x: 4.5, y: 6.4 } },
  },
  [clockKey]: {
    version: 1,
    destination: "china",
    clock: { version: 1, elapsedMinutes: 480 },
  },
  [walletKey]: {
    version: 1,
    destination: "china",
    inventory: {
      version: 1,
      journey: "beijing",
      fen: 6500,
      openingFen: 0,
      applied: ["life-wage-test", "life-expense-apartment-lease-d1"],
      wallet: [
        { id: "life-wage-test", deltaFen: 10000, afterFen: 10000 },
        {
          id: "life-expense-apartment-lease-d1",
          deltaFen: -3500,
          afterFen: 6500,
        },
      ],
      lines: [
        { kind: "stack", item: "tomato", owner: "player", count: 2 },
        { kind: "stack", item: "egg", owner: "player", count: 2 },
      ],
    },
  },
};
async function clickFixture(
  page: Page,
  mobile: boolean,
  target: "kitchen" | "table",
  region = panel(page),
) {
  const badge = await canvas(page).getAttribute(
    `data-life-home-${target}-badge`,
  );
  expect(badge).toMatch(/^-?[0-9.]+,-?[0-9.]+$/u);
  const [x, y] = badge!.split(",").map(Number);
  await tap(page, mobile, { x, y });
  await expect(region).toBeVisible({ timeout: 16000 });
}
async function seed(
  page: Page,
  { cleaning = true, expired = false, meal = true } = {},
) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const records = structuredClone(fixture);
  if (expired) records[clockKey].clock.elapsedMinutes = 14 * 1440 + 720;
  await page.addInitScript((records) => {
    for (const [key, value] of Object.entries(records))
      if (localStorage.getItem(key) === null)
        localStorage.setItem(key, JSON.stringify(value));
  }, records);
  await page.goto(
    `/?life=walk&destination=china${meal ? "&life-home-meal=preview" : ""}${cleaning ? "&life-home-cleaning=preview" : ""}`,
  );
  await expect(canvas(page)).toHaveAttribute("data-scene", home);
}

const saved = (page: Page, key: string) =>
  page.evaluate((key) => localStorage.getItem(key), key);
const minute = async (page: Page) =>
  JSON.parse((await saved(page, clockKey))!).clock.elapsedMinutes as number;
const clean = (page: Page) =>
  panel(page).getByRole("button", { name: /^Lau bàn(?:$|[ ·])/u });
async function press(page: Page, mobile: boolean, name: string) {
  const button = panel(page).getByRole("button", { name, exact: true });
  if (mobile) await button.tap();
  else await button.click();
}

test("wiping the real apartment table adds five minutes without touching the meal journal or wallet", async ({
  page,
  isMobile,
}) => {
  await seed(page);
  const wallet = await saved(page, walletKey);
  const before = await minute(page);
  await clickFixture(page, isMobile, "table");
  await expect(clean(page)).toBeEnabled();
  if (isMobile) await clean(page).tap();
  else await clean(page).click();

  await expect(panel(page)).toContainText("Bạn đã lau sạch mặt bàn.");
  await expect.poll(() => minute(page)).toBe(before + 5);
  expect(await saved(page, walletKey)).toBe(wallet);
  await expect(canvas(page)).not.toHaveAttribute("data-life-home-dish", /./);
  await page.reload();
  await expect(canvas(page)).toHaveAttribute("data-scene", home);
  expect(await minute(page)).toBe(before + 5);
  expect(await saved(page, walletKey)).toBe(wallet);
});

test("a served meal and an empty plate both block wiping while the regular meal actions still work", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(90_000);
  await seed(page);
  await clickFixture(page, isMobile, "kitchen");
  await press(page, isMobile, "Sơ chế cà chua và trứng");
  await press(page, isMobile, "Nấu trứng xào cà chua");
  await expect(canvas(page)).toHaveAttribute(
    "data-life-home-dish",
    "kitchen-full",
  );
  await press(page, isMobile, "Quay lại căn hộ");
  await clickFixture(page, isMobile, "table");
  await expect(clean(page)).toBeEnabled();
  await press(page, isMobile, "Bày món ra bàn");
  await expect(canvas(page)).toHaveAttribute(
    "data-life-home-dish",
    "table-full",
  );
  const servedWallet = await saved(page, walletKey);
  const servedMinute = await minute(page);
  await expect(clean(page)).toBeDisabled();
  await expect(panel(page)).toContainText(/dọn đĩa/iu);
  expect(await minute(page)).toBe(servedMinute);
  expect(await saved(page, walletKey)).toBe(servedWallet);

  await press(page, isMobile, "Dùng bữa");
  await expect(canvas(page)).toHaveAttribute(
    "data-life-home-dish",
    "table-empty",
  );
  const eatenWallet = await saved(page, walletKey);
  const eatenMinute = await minute(page);
  await expect(clean(page)).toBeDisabled();
  await expect(panel(page)).toContainText(/dọn đĩa/iu);
  expect(await minute(page)).toBe(eatenMinute);
  expect(await saved(page, walletKey)).toBe(eatenWallet);
  await press(page, isMobile, "Quay lại căn hộ");
  await clickFixture(page, isMobile, "kitchen");
  await press(page, isMobile, "Dọn đĩa ở bồn rửa");
  await expect(canvas(page)).not.toHaveAttribute("data-life-home-dish", /./);
  await press(page, isMobile, "Quay lại căn hộ");
  await clickFixture(page, isMobile, "table");
  await expect(clean(page)).toBeEnabled();
});

test("an expired lease cannot spend clock time by wiping the table", async ({
  page,
  isMobile,
}) => {
  await seed(page, { expired: true });
  const time = await minute(page);
  const wallet = await saved(page, walletKey);
  await clickFixture(page, isMobile, "table");
  await expect(clean(page)).toBeDisabled();
  expect(await minute(page)).toBe(time);
  expect(await saved(page, walletKey)).toBe(wallet);
});

test("meal-only preview does not expose table wiping", async ({
  page,
  isMobile,
}) => {
  await seed(page, { cleaning: false });
  await clickFixture(page, isMobile, "table");
  await expect(clean(page)).toHaveCount(0);
});

test("standalone cleaning preview presents no cooking controls", async ({
  page,
  isMobile,
}) => {
  await seed(page, { meal: false });
  const region = page.getByRole("region", { name: "Dọn bàn trong căn hộ" });
  const before = await minute(page);
  await clickFixture(page, isMobile, "table", region);
  await expect(panel(page)).toHaveCount(0);
  await expect(region.getByRole("button")).toHaveCount(2);
  const wipe = region.getByRole("button", { name: "Lau bàn", exact: true });
  if (isMobile) await wipe.tap();
  else await wipe.click();
  await expect.poll(() => minute(page)).toBe(before + 5);
});
