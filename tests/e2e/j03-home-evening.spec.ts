import { expect, test, type Page } from "@playwright/test";
import type { Point } from "../../packages/core/world.ts";
import { layerProject } from "../../apps/web/src/layered-market.ts";
const stage = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
async function tap(
  page: Page,
  mobile: boolean,
  to: Point,
  lift = 0,
  projected = false,
) {
  const canvas = stage(page).locator("canvas");
  await expect(canvas).toHaveAttribute("data-camera-zoom", /\d/);
  await canvas.scrollIntoViewIfNeeded();
  const box = (await canvas.boundingBox())!;
  const cam = await canvas.evaluate((el) => ({
    x: Number(el.dataset.cameraX),
    y: Number(el.dataset.cameraY),
    z: Number(el.dataset.cameraZoom),
  }));
  const p = projected ? to : layerProject(to);
  const at = {
    x: box.x + box.width / 2 + (p.x - cam.x) * cam.z,
    y: box.y + box.height / 2 + (p.y - cam.y - lift) * cam.z,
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
import { lifeHome, lifeWorldById } from "../../packages/core/life-worlds.ts";
import { advanceLifeHomeMeal } from "../../packages/core/life-home-meal.ts";
import { quoteLifeFoodBasketV4 } from "../../packages/core/life-food-basket-v4.ts";
import { confirmLifeFoodPurchaseV4 } from "../../packages/core/life-food-purchase-v4.ts";
import type { InventoryState } from "../../packages/core/inventory.ts";
import { clearWordCard } from "./helpers/life-object.ts";
const profileKey = "lingotrip:life:character:v1:china";
const walletKey = "lingotrip:life:wallet:v1:china";
const clockKey = "lingotrip:life:clock:v1:china";
const walkKey = "lingotrip:life:walk:v1:china";
const lease = "life-expense-apartment-lease-d1";
const home = {
  mode: "life",
  destination: "china",
  world: lifeHome.world,
} as const;
const market = { ...home, world: "market" };
const bedtime = 4 * 1440 + 1320;
const avatar = {
  name: "An",
  destination: "china",
  role: "office",
  goal: "career",
  beginning: "settling",
  look: "traveler-male",
  hair: "cropped",
  outfit: "casual",
} as const;
const board = (page: Page) => stage(page).locator("canvas");
const stored = (page: Page, key: string) =>
  page.evaluate((key) => localStorage.getItem(key), key);

function anEarlierMeal() {
  const rented: InventoryState = {
    version: 1,
    journey: "beijing",
    fen: 6500,
    openingFen: 0,
    applied: ["life-wage-test", lease],
    wallet: [
      { id: "life-wage-test", deltaFen: 10000, afterFen: 10000 },
      { id: lease, deltaFen: -3500, afterFen: 6500 },
    ],
    lines: [],
  };
  const purchase = quoteLifeFoodBasketV4(market, 2, [
    { item: "tomato", quantity: 2 },
    { item: "egg", quantity: 2 },
  ])!;
  const paid = confirmLifeFoodPurchaseV4(market, rented, purchase);
  if (!paid.ok) throw Error("Earlier checkout fixture could not be created");
  const base = paid.state.applied.length;
  const prep = advanceLifeHomeMeal(home, paid.state, {
    base,
    expectedRevision: base,
    action: "prep",
    target: lifeHome.kitchen,
  });
  if (!prep.ok) throw Error("Earlier prep fixture could not be created");
  const cooked = advanceLifeHomeMeal(home, prep.state, {
    base,
    expectedRevision: base + 1,
    action: "cook",
    target: lifeHome.kitchen,
  });
  if (!cooked.ok) throw Error("Earlier meal fixture could not be created");
  return cooked.state;
}
async function openFixture(page: Page, mobile: boolean, attr: string) {
  await expect(board(page)).toHaveAttribute(attr, /,/u);
  const [x, y] = (await board(page).getAttribute(attr))!.split(",").map(Number);
  await tap(page, mobile, { x, y }, 0, true);
}
async function button(
  page: Page,
  mobile: boolean,
  region: string,
  name: string | RegExp,
) {
  const btn = page
    .getByRole("region", { name: region, exact: true })
    .getByRole("button", { name });
  if (mobile) await btn.tap();
  else await btn.click();
}

test("one apartment profile changes clothes, washes, does laundry and wakes with the meal and purse intact", async ({
  page,
  isMobile,
}, info) => {
  test.setTimeout(90000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(
    (records) => {
      for (const [key, value] of Object.entries(records))
        if (localStorage.getItem(key) === null)
          localStorage.setItem(key, JSON.stringify(value));
    },
    {
      [profileKey]: { version: 1, revision: 1, character: avatar },
      [clockKey]: {
        version: 1,
        destination: "china",
        clock: { version: 1, elapsedMinutes: bedtime },
      },
      [walkKey]: {
        version: 1,
        walk: { world: lifeHome.world, position: { x: 4.5, y: 6.4 } },
      },
      [walletKey]: {
        version: 1,
        destination: "china",
        inventory: anEarlierMeal(),
      },
    },
  );
  await page.goto(
    "/?life=walk&destination=china&life-home-wardrobe=preview&life-home-care=preview&life-home-laundry=preview&life-home-meal=preview",
  );
  await expect(board(page)).toHaveAttribute("data-scene", lifeHome.world);
  await expect(board(page)).toHaveAttribute(
    "data-life-home-dish",
    "kitchen-full",
  );
  const originalWallet = await stored(page, walletKey);

  await openFixture(page, isMobile, "data-life-home-wardrobe-badge");
  await button(page, isMobile, "Thay trang phục", "Trang phục công sở");
  await expect(board(page)).toHaveCount(1);
  await expect(board(page)).toHaveAttribute(
    "data-life-appearance",
    "male-cropped-office",
  );
  await expect(board(page)).toHaveAttribute(
    "data-life-home-dish",
    "kitchen-full",
  );

  await openFixture(page, isMobile, "data-life-home-care-door-badge");
  await button(page, isMobile, "Khu vệ sinh riêng", /Tắm/);
  await expect(
    page.getByRole("region", { name: "Khu vệ sinh riêng" }),
  ).toContainText("Bạn đã tắm sau cửa đóng.");
  expect(JSON.parse((await stored(page, clockKey))!).clock.elapsedMinutes).toBe(
    bedtime + 15,
  );
  await button(page, isMobile, "Khu vệ sinh riêng", "Quay lại căn hộ");

  await openFixture(page, isMobile, "data-life-home-laundry-badge");
  await button(page, isMobile, "Khu giặt và phơi đồ", /Giặt và phơi quần áo/);
  await expect(
    page.getByRole("region", { name: "Khu giặt và phơi đồ" }),
  ).toContainText("Bạn đã giặt và phơi quần áo.");
  expect(JSON.parse((await stored(page, clockKey))!).clock.elapsedMinutes).toBe(
    bedtime + 35,
  );
  await button(page, isMobile, "Khu giặt và phơi đồ", "Quay lại căn hộ");

  const bed = lifeWorldById("china", lifeHome.world)!.entities.find(
    (e) => e.id === lifeHome.bed,
  )!;
  await tap(page, isMobile, bed, 29);
  await button(page, isMobile, "Nghỉ tại căn hộ", "Nghỉ qua đêm ở căn hộ");
  const shownClock = page.getByRole("status", { name: "Thời gian trong game" });
  await expect(shownClock).toContainText(/Ngày 6.*08:00/u);
  expect(JSON.parse((await stored(page, clockKey))!).clock.elapsedMinutes).toBe(
    5 * 1440 + 480,
  );
  expect(await stored(page, walletKey)).toBe(originalWallet);
  expect(JSON.parse((await stored(page, profileKey))!)).toEqual({
    version: 1,
    revision: 2,
    character: { ...avatar, outfit: "office" },
  });
  const position = await stage(page).getAttribute("data-position");
  await page.reload();
  await expect(board(page)).toHaveAttribute("data-scene", lifeHome.world);
  await expect(board(page)).toHaveAttribute(
    "data-life-home-dish",
    "kitchen-full",
  );
  await expect(board(page)).toHaveAttribute(
    "data-life-appearance",
    "male-cropped-office",
  );
  await expect(stage(page)).toHaveAttribute("data-position", position!);
  await expect(shownClock).toContainText(/Ngày 6.*08:00/u);
  expect(await stored(page, walletKey)).toBe(originalWallet);
  await regionScreenshot(page, info.outputPath("morning-routine.png"));
});
async function regionScreenshot(page: Page, path: string) {
  await stage(page).screenshot({ path, scale: "css" });
}
