import { expect, type Locator, type Page } from "@playwright/test";
import { readApartmentLease } from "../../../packages/core/life-apartment-lease.ts";
import { createLifeClock } from "../../../packages/core/life-clock.ts";
import { readLifeFoodReceiptV4 } from "../../../packages/core/life-food-purchase-v4.ts";
import { readLifeHomeMeal } from "../../../packages/core/life-home-meal.ts";
import type { InventoryState } from "../../../packages/core/inventory.ts";
import { lifeHome } from "../../../packages/core/life-worlds.ts";
import { clearWordCard } from "./life-object.ts";

const home = {
  mode: "life",
  destination: "china",
  world: lifeHome.world,
} as const;
const walletKey = "lingotrip:life:wallet:v1:china";
const clockKey = "lingotrip:life:clock:v1:china";
const deskBadge = "data-life-apartment-renewal-desk-badge";
const kitchenBadge = "data-life-home-kitchen-badge";
const tableBadge = "data-life-home-table-badge";
const dish = "data-life-home-dish";
const day9At08 = 8 * 1440 + 480;
const leaseId = "life-expense-apartment-lease-d9";
const stage = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
const canvas = (page: Page) => stage(page).locator("canvas");
const lease = (page: Page) =>
  page.getByRole("region", { name: "Thuê căn hộ Đông Thành", exact: true });
const meal = (page: Page) =>
  page.getByRole("region", { name: "Nấu ăn trong căn hộ", exact: true });
const bytes = (page: Page, key: string) =>
  page.evaluate((key) => localStorage.getItem(key), key);

async function wallet(page: Page): Promise<InventoryState> {
  const raw = await bytes(page, walletKey);
  expect(raw).not.toBeNull();
  return JSON.parse(raw!).inventory as InventoryState;
}
async function minute(page: Page) {
  const raw = await bytes(page, clockKey);
  expect(raw).not.toBeNull();
  return JSON.parse(raw!).clock.elapsedMinutes as number;
}
function count(inventory: InventoryState, item: "tomato" | "egg") {
  return inventory.lines.reduce(
    (total, line) =>
      total +
      (line.kind === "stack" && line.owner === "player" && line.item === item
        ? line.count
        : 0),
    0,
  );
}
async function press(control: Locator, mobile: boolean) {
  if (mobile) await control.tap();
  else await control.click();
}
const button = (within: Locator, name: string | RegExp) =>
  within.getByRole("button", { name, exact: true });

async function openFixture(
  page: Page,
  mobile: boolean,
  attr: string,
  panel: Locator,
) {
  const board = canvas(page);
  await expect(board).toHaveAttribute("data-scene", lifeHome.world);
  await expect(board).toHaveAttribute(attr, /^-?[0-9.]+,-?[0-9.]+$/u);
  await expect(board).toHaveAttribute("data-camera-zoom", /\d/u);
  await board.scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      board.evaluate(async (el) => {
        const sample = () => {
          const box = el.getBoundingClientRect();
          return [
            el.dataset.cameraX,
            el.dataset.cameraY,
            el.dataset.cameraZoom,
            box.x,
            box.y,
            box.width,
            box.height,
          ].join(",");
        };
        const before = sample();
        for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
        return before === sample();
      }),
    )
    .toBe(true);
  const tap = await board.evaluate((el, attr) => {
    const [x, y] = el.getAttribute(attr)!.split(",").map(Number);
    const rect = el.getBoundingClientRect();
    const z = Number(el.dataset.cameraZoom);
    const sx = rect.x + rect.width / 2 + (x - Number(el.dataset.cameraX)) * z;
    const sy = rect.y + rect.height / 2 + (y - Number(el.dataset.cameraY)) * z;
    return { x: sx, y: sy };
  }, attr);
  await clearWordCard(page, tap);
  expect(
    await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.tagName,
      tap,
    ),
    `Physical apartment fixture ${attr}`,
  ).toBe("CANVAS");
  if (mobile) await page.touchscreen.tap(tap.x, tap.y);
  else await page.mouse.click(tap.x, tap.y);
  await expect(panel).toBeVisible({ timeout: 16000 });
}

/** Drive the genuine Day 9 lease and meal. Browser storage is only read for assertions. */
export async function leaseCookAndCleanFirstMeal(
  page: Page,
  mobile: boolean,
): Promise<void> {
  await expect(canvas(page)).toHaveAttribute("data-scene", lifeHome.world);
  const before = await wallet(page);
  const initialClock = await bytes(page, clockKey);
  expect(await minute(page)).toBe(day9At08);
  expect(before.fen).toBe(3700);
  expect(before.wallet.filter(({ id }) => id.startsWith("life-wage-"))).toEqual(
    [1, 2, 3, 4, 5, 8, 9].map((day, index) => ({
      id: `life-wage-logistics-day-${day}`,
      deltaFen: 600,
      afterFen: 600 * (index + 1),
    })),
  );
  expect(before.wallet).toHaveLength(8);
  expect(count(before, "tomato")).toBe(2);
  expect(count(before, "egg")).toBe(2);
  const foodId = before.wallet.at(-1)!.id;
  const market = { ...home, world: "market" };
  const food = readLifeFoodReceiptV4(market, before, foodId);
  expect(food).toMatchObject({
    totalFen: 500,
    afterFen: 3700,
    totalWeightGrams: 370,
  });
  expect(
    readApartmentLease(home, before, createLifeClock(day9At08)),
  ).toBeUndefined();

  await openFixture(page, mobile, deskBadge, lease(page));
  await expect(lease(page)).toContainText("14 đêm giá 35 CNY trong game.");
  await expect(lease(page)).toContainText(
    "Ngày thuê: 9. Hết hạn lúc 12:00 ngày 23.",
  );
  expect(await wallet(page)).toEqual(before);
  await press(button(lease(page), "Xác nhận thuê 14 đêm"), mobile);
  await expect(lease(page)).toContainText(
    "Hợp đồng hiện tại: đến 12:00 ngày 23.",
  );
  await expect(button(lease(page), "Xác nhận thuê 14 đêm")).toHaveCount(0);
  const leased = await wallet(page);
  expect(leased.fen).toBe(200);
  expect(leased.wallet).toEqual([
    ...before.wallet,
    { id: leaseId, deltaFen: -3500, afterFen: 200 },
  ]);
  expect(leased.applied).toEqual([...before.applied, leaseId]);
  expect(readApartmentLease(home, leased, createLifeClock(day9At08))).toEqual({
    id: leaseId,
    startDay: 9,
    checkoutDay: 23,
  });
  expect(await bytes(page, clockKey)).toBe(initialClock);
  await press(button(lease(page), "Đóng"), mobile);

  await openFixture(page, mobile, kitchenBadge, meal(page));
  await press(button(meal(page), "Sơ chế cà chua và trứng"), mobile);
  await press(button(meal(page), "Nấu trứng xào cà chua"), mobile);
  await expect(canvas(page)).toHaveAttribute(dish, "kitchen-full");
  await press(button(meal(page), "Quay lại căn hộ"), mobile);

  await openFixture(page, mobile, tableBadge, meal(page));
  await press(button(meal(page), "Bày món ra bàn"), mobile);
  await expect(canvas(page)).toHaveAttribute(dish, "table-full");
  const wipe = button(meal(page), /^Lau bàn(?:$|[ ·])/u);
  await expect(wipe).toBeDisabled();
  await press(button(meal(page), "Dùng bữa"), mobile);
  await expect(canvas(page)).toHaveAttribute(dish, "table-empty");
  await expect(wipe).toBeDisabled();
  await press(button(meal(page), "Quay lại căn hộ"), mobile);

  await openFixture(page, mobile, kitchenBadge, meal(page));
  await press(button(meal(page), "Dọn đĩa ở bồn rửa"), mobile);
  await expect(meal(page)).toContainText("Bạn đã dọn đĩa xong.");
  await expect(canvas(page)).not.toHaveAttribute(dish, /./u);
  const cooked = await wallet(page);
  expect(cooked.fen).toBe(200);
  expect(cooked.wallet).toEqual(leased.wallet);
  expect(cooked.applied.slice(0, leased.applied.length)).toEqual(
    leased.applied,
  );
  expect(cooked.applied).toHaveLength(leased.applied.length + 5);
  expect(count(cooked, "tomato")).toBe(0);
  expect(count(cooked, "egg")).toBe(0);
  expect(readLifeHomeMeal(home, cooked)?.current?.stage).toBe("cleaned");
  expect(readLifeFoodReceiptV4(market, cooked, foodId)).toEqual(food);
  expect(await bytes(page, clockKey)).toBe(initialClock);
  await press(button(meal(page), "Quay lại căn hộ"), mobile);

  await openFixture(page, mobile, tableBadge, meal(page));
  await expect(wipe).toBeEnabled();
  const cookedRaw = await bytes(page, walletKey);
  await press(wipe, mobile);
  await expect(meal(page)).toContainText("Bạn đã lau sạch mặt bàn.");
  await expect.poll(() => minute(page)).toBe(day9At08 + 5);
  expect(await bytes(page, walletKey)).toBe(cookedRaw);
  const afterWipe = await bytes(page, clockKey);
  await press(button(meal(page), "Quay lại căn hộ"), mobile);

  await page.reload();
  await expect(canvas(page)).toHaveAttribute("data-scene", lifeHome.world);
  await expect(canvas(page)).not.toHaveAttribute(dish, /./u);
  expect(await bytes(page, walletKey)).toBe(cookedRaw);
  expect(await bytes(page, clockKey)).toBe(afterWipe);
  await openFixture(page, mobile, deskBadge, lease(page));
  await expect(lease(page)).toContainText(
    "Hợp đồng hiện tại: đến 12:00 ngày 23.",
  );
  await expect(button(lease(page), "Xác nhận thuê 14 đêm")).toHaveCount(0);
  expect(await bytes(page, walletKey)).toBe(cookedRaw);
  expect(await bytes(page, clockKey)).toBe(afterWipe);
  await press(button(lease(page), "Đóng"), mobile);
}
