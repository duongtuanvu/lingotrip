import { expect, test, type Page } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { lifeCafe } from "../../packages/core/life-cafe-world.ts";
import type { Point } from "../../packages/core/world.ts";
import { clearWordCard } from "./helpers/life-object.ts";

const route = "/?life=walk&destination=china";
const preview = route + "&life-cafe=preview";
const stage = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
const canvas = (page: Page) => stage(page).locator("canvas");
const door = "data-life-cafe-door-badge";
const barista = "data-life-cafe-barista-badge";
const exit = "data-life-cafe-exit-badge";
const walkKey = "lingotrip:life:walk:v1:china";
const walletKey = "lingotrip:life:wallet:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const restaurantKey = "lingotrip:life:restaurant-dining:v1:china";
const cafeVisitKey = "lingotrip:life:cafe-visit:v1:china";
const londonKey = "lingotrip:rpg:inventory:london:v1";
const v7Key = "lingotrip:restaurant-pilot:meal:v1";
const clockKey = "lingotrip:life:clock:v1:china";
const untouched = [travelKey, londonKey, restaurantKey, v7Key, clockKey];
const pickup = "data-life-cafe-pickup-badge";
const table = "data-life-cafe-table-badge";
const drink = "data-life-cafe-drink";
const cash = "Thanh toán 12 CNY";
const panel = (page: Page) =>
  page.getByRole("region", { name: "Gọi đồ uống ở quán cà phê" });

async function seed(page: Page) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(
    (records) => {
      for (const [key, value] of Object.entries(records))
        if (localStorage.getItem(key) === null)
          localStorage.setItem(key, JSON.stringify(value));
    },
    {
      "lingotrip:life:character:v1:china": {
        version: 1,
        revision: 1,
        character: {
          name: "An",
          destination: "china",
          role: "office",
          goal: "career",
          beginning: "settling",
          look: "traveler-male",
        },
      },
      [walkKey]: {
        version: 1,
        walk: { world: lifeCafe.street, position: lifeCafe.doorstep },
      },
      [walletKey]: {
        version: 1,
        destination: "china",
        inventory: {
          version: 1,
          journey: "beijing",
          fen: 6500,
          openingFen: 0,
          applied: ["life-wage-test"],
          wallet: [{ id: "life-wage-test", deltaFen: 6500, afterFen: 6500 }],
          lines: [{ kind: "stack", item: "tomato", owner: "player", count: 1 }],
        },
      },
      [travelKey]: "travel-intact",
      [restaurantKey]: "restaurant-intact",
      [v7Key]: "travel-restaurant-intact",
      [londonKey]: "london-intact",
      [clockKey]: {
        version: 1,
        destination: "china",
        clock: { version: 1, elapsedMinutes: 15 * 60 },
      },
    },
  );
}

const read = (page: Page, keys: string[]) =>
  page.evaluate((keys) => keys.map((key) => localStorage.getItem(key)), keys);
async function clickAt(
  page: Page,
  mobile: boolean,
  world: string,
  to: Point,
  lift = 0,
  projected = false,
) {
  const board = canvas(page);
  await expect(board).toHaveAttribute("data-scene", world);
  await expect(board).toHaveAttribute("data-camera-zoom", /\d/u);
  await board.scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      board.evaluate(async (el) => {
        const snapshot = () =>
          [
            el.dataset.cameraX,
            el.dataset.cameraY,
            el.getBoundingClientRect().x,
            el.getBoundingClientRect().y,
          ].join(",");
        const prior = snapshot();
        for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
        return prior === snapshot();
      }),
    )
    .toBe(true);
  const box = (await board.boundingBox())!;
  const camera = await board.evaluate((el) => ({
    x: Number(el.dataset.cameraX),
    y: Number(el.dataset.cameraY),
    z: Number(el.dataset.cameraZoom),
  }));
  const p = projected ? to : layerProject(to);
  const coords = {
    x: box.x + box.width / 2 + (p.x - camera.x) * camera.z,
    y: box.y + box.height / 2 + (p.y - camera.y - lift) * camera.z,
  };
  await clearWordCard(page, coords);
  expect(
    await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.tagName,
      coords,
    ),
    `${world} ${JSON.stringify({ to, lift, coords })}`,
  ).toBe("CANVAS");
  if (mobile) await page.touchscreen.tap(coords.x, coords.y);
  else await page.mouse.click(coords.x, coords.y);
}
async function badge(page: Page, mobile: boolean, world: string, attr: string) {
  const board = canvas(page);
  await expect(board).toHaveAttribute(attr, /,/u);
  const [x, y] = (await board.getAttribute(attr))!.split(",").map(Number);
  await clickAt(page, mobile, world, { x, y }, 0, true);
}
async function press(page: Page, mobile: boolean, name: string) {
  const control = panel(page).getByRole("button", { name, exact: true });
  if (mobile) await control.tap();
  else await control.click();
}
async function atCafe(page: Page, mobile: boolean, target: string) {
  await badge(page, mobile, lifeCafe.world, target);
  await expect(panel(page)).toBeVisible({ timeout: 16_000 });
}

test("a real Hutong café visit orders, collects, drinks, pays exactly once, and exits with its receipt unchanged", async ({
  page,
  isMobile,
}, info) => {
  test.setTimeout(90_000);
  await seed(page);
  await page.goto(preview);
  await expect(canvas(page)).toHaveAttribute("data-scene", lifeCafe.street);
  const protectedBytes = await read(page, untouched);
  const [walletBefore, startingVisit] = await read(page, [
    walletKey,
    cafeVisitKey,
  ]);
  expect(startingVisit).toBeNull();

  await badge(page, isMobile, lifeCafe.street, door);
  await expect(canvas(page)).toHaveAttribute("data-scene", lifeCafe.world, {
    timeout: 16_000,
  });
  await atCafe(page, isMobile, barista);
  await expect(panel(page)).toContainText("我想要一杯不加糖的咖啡。");
  await expect(panel(page)).toContainText(
    "Tôi muốn một ly cà phê không thêm đường.",
  );
  await press(page, isMobile, "Gọi một ly cà phê không đường");
  await expect(canvas(page)).toHaveAttribute(drink, "on-pickup");
  await expect(
    panel(page).getByRole("button", { name: "Nhận đồ uống", exact: true }),
  ).toHaveCount(0);
  await press(page, isMobile, "Đóng");

  await atCafe(page, isMobile, pickup);
  await press(page, isMobile, "Nhận đồ uống");
  await expect(canvas(page)).toHaveAttribute(drink, "carrying");
  await expect(
    panel(page).getByRole("button", { name: "Uống tại bàn", exact: true }),
  ).toHaveCount(0);
  await press(page, isMobile, "Đóng");
  await atCafe(page, isMobile, table);
  await press(page, isMobile, "Uống tại bàn");
  await expect(canvas(page)).toHaveAttribute(drink, "table-empty");
  expect(await read(page, [walletKey])).toEqual([walletBefore]);
  await press(page, isMobile, "Đóng");

  await atCafe(page, isMobile, barista);
  await press(page, isMobile, "Xin tính tiền");
  await expect(panel(page)).toContainText(/Tổng hóa đơn:\s*12 CNY/u);
  await expect(panel(page)).toContainText("Ví Life: 65 CNY.");
  expect(await read(page, [walletKey])).toEqual([walletBefore]);
  await press(page, isMobile, cash);
  await expect(panel(page)).toContainText("Đã thanh toán: 12 CNY.");
  await expect(panel(page)).toContainText("Ví Life: 53 CNY.");
  const [paid, savedVisit] = await read(page, [walletKey, cafeVisitKey]);
  const order = JSON.parse(savedVisit!);
  expect(order).toMatchObject({ drinkId: "unsweetenedCoffee", phase: "paid" });
  const before = JSON.parse(walletBefore!).inventory;
  const receipt = {
    id: `life-expense-cafe-${order.id}`,
    deltaFen: -1200,
    afterFen: 5300,
  };
  expect(JSON.parse(paid!).inventory).toEqual({
    ...before,
    fen: 5300,
    applied: [...before.applied, receipt.id],
    wallet: [...before.wallet, receipt],
  });
  await panel(page).screenshot({
    path: info.outputPath("cafe-paid-receipt.png"),
    scale: "css",
  });

  await page.reload();
  await expect(canvas(page)).toHaveAttribute("data-scene", lifeCafe.world);
  await atCafe(page, isMobile, barista);
  await expect(panel(page)).toContainText("Đã thanh toán: 12 CNY.");
  await expect(
    panel(page).getByRole("button", { name: cash, exact: true }),
  ).toHaveCount(0);
  expect(await read(page, [walletKey, cafeVisitKey])).toEqual([
    paid,
    savedVisit,
  ]);
  await press(page, isMobile, "Đóng");
  await badge(page, isMobile, lifeCafe.world, exit);
  await expect(canvas(page)).toHaveAttribute("data-scene", lifeCafe.street, {
    timeout: 16_000,
  });
  expect(await read(page, [walletKey, cafeVisitKey])).toEqual([
    paid,
    savedVisit,
  ]);
  expect(await read(page, untouched)).toEqual(protectedBytes);
});
