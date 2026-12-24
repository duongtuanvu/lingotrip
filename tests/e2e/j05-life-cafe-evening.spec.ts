import { expect, test, type Page } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { lifeCafe } from "../../packages/core/life-cafe-world.ts";
import type { Point } from "../../packages/core/world.ts";
import { clearWordCard } from "./helpers/life-object.ts";

const route = "/?life=walk&destination=china";
const cafePreview = route + "&life-cafe=preview&life-clock=preview";
const preview = cafePreview + "&life-cafe-evening=preview";
const stage = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
const canvas = (page: Page) => stage(page).locator("canvas");
const door = "data-life-cafe-door-badge";
const barista = "data-life-cafe-barista-badge";
const walkKey = "lingotrip:life:walk:v1:china";
const walletKey = "lingotrip:life:wallet:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const restaurantKey = "lingotrip:life:restaurant-dining:v1:china";
const cafeVisitKey = "lingotrip:life:cafe-visit:v1:china";
const londonKey = "lingotrip:rpg:inventory:london:v1";
const v7Key = "lingotrip:restaurant-pilot:meal:v1";
const clockKey = "lingotrip:life:clock:v1:china";
const untouched = [travelKey, londonKey, restaurantKey, v7Key];
const pickup = "data-life-cafe-pickup-badge";
const table = "data-life-cafe-table-badge";
const drink = "data-life-cafe-drink";
const cash = "Thanh toán 8 CNY";
const tea = "Gọi một ly trà nóng";
const eveningLabel = "Đồ uống buổi tối";
const panel = (page: Page) =>
  page.getByRole("region", { name: "Gọi đồ uống ở quán cà phê" });

async function seed(page: Page, minutes: number) {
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
        clock: { version: 1, elapsedMinutes: minutes },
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

async function enter(page: Page, mobile: boolean) {
  await expect(canvas(page)).toHaveAttribute("data-scene", lifeCafe.street);
  await badge(page, mobile, lifeCafe.street, door);
  await expect(canvas(page)).toHaveAttribute("data-scene", lifeCafe.world, {
    timeout: 16_000,
  });
  await atCafe(page, mobile, barista);
}
const exactButton = (page: Page, name: string) =>
  panel(page).getByRole("button", { name, exact: true });

for (const [when, time, url] of [
  ["before the evening window at 17:59", 17 * 60 + 59, preview],
  ["with no evening preview at 20:50", 20 * 60 + 50, cafePreview],
] as const) {
  test(`the ordinary café menu stays unchanged ${when}`, async ({
    page,
    isMobile,
  }) => {
    await seed(page, time);
    await page.goto(url);
    const keys = [walletKey, clockKey, ...untouched];
    const original = await read(page, keys);
    await enter(page, isMobile);
    await expect(
      exactButton(page, "Gọi một ly cà phê không đường"),
    ).toBeEnabled();
    await expect(exactButton(page, tea)).toHaveCount(0);
    await expect(panel(page)).not.toContainText(eveningLabel);
    expect(await read(page, keys)).toEqual(original);
  });
}

test("optional evening tea ordered before closing remains collectible and payable afterward", async ({
  page,
  isMobile,
}, info) => {
  test.setTimeout(90_000);
  await seed(page, 20 * 60 + 50);
  await page.goto(preview);
  const clock = page.getByLabel("Thời gian trong game");
  await expect(clock).toContainText("20:50");
  const stable = await read(page, untouched);
  const [walletBefore, initialClock] = await read(page, [walletKey, clockKey]);
  await enter(page, isMobile);
  await expect(panel(page)).toContainText(eveningLabel);
  await expect(exactButton(page, tea)).toBeEnabled();
  await expect(panel(page)).toContainText("Vui lòng cho tôi một ly trà nóng.");

  const skip = exactButton(page, "Chưa gọi đồ uống");
  await expect(skip).toBeVisible();
  const [menu] = await read(page, [cafeVisitKey]);
  expect(JSON.parse(menu!).phase).toBe("menu");
  await press(page, isMobile, "Chưa gọi đồ uống");
  await expect(panel(page)).toHaveCount(0);
  expect(await read(page, [walletKey, clockKey, cafeVisitKey])).toEqual([
    walletBefore,
    initialClock,
    menu,
  ]);
  await atCafe(page, isMobile, barista);
  await press(page, isMobile, tea);
  await expect(canvas(page)).toHaveAttribute(drink, "on-pickup");
  await press(page, isMobile, "Đóng");

  const wait = page.getByRole("button", { name: "Chờ 15 phút", exact: true });
  if (isMobile) await wait.tap();
  else await wait.click();
  const confirm = page.getByRole("button", {
    name: "Xác nhận chờ",
    exact: true,
  });
  if (await confirm.isVisible()) {
    if (isMobile) await confirm.tap();
    else await confirm.click();
  }
  await expect(clock).toContainText("21:05");
  const [afterClock] = await read(page, [clockKey]);
  expect(JSON.parse(afterClock!).clock.elapsedMinutes).toBe(21 * 60 + 5);
  expect(await read(page, [walletKey])).toEqual([walletBefore]);

  await atCafe(page, isMobile, pickup);
  await press(page, isMobile, "Nhận đồ uống");
  await expect(canvas(page)).toHaveAttribute(drink, "carrying");
  await press(page, isMobile, "Đóng");
  await atCafe(page, isMobile, table);
  await press(page, isMobile, "Uống tại bàn");
  await expect(canvas(page)).toHaveAttribute(drink, "table-empty");
  await press(page, isMobile, "Đóng");
  await atCafe(page, isMobile, barista);
  await press(page, isMobile, "Xin tính tiền");
  await expect(panel(page)).toContainText(/Tổng hóa đơn:\s*8 CNY/u);
  expect(await read(page, [walletKey])).toEqual([walletBefore]);
  await press(page, isMobile, cash);
  await expect(panel(page)).toContainText("Đã thanh toán: 8 CNY.");
  await expect(panel(page)).toContainText("Ví Life: 57 CNY.");
  const [paid, savedVisit] = await read(page, [walletKey, cafeVisitKey]);
  const order = JSON.parse(savedVisit!);
  expect(order.phase).toBe("paid");
  const before = JSON.parse(walletBefore!).inventory;
  const receipt = {
    id: `life-expense-cafe-${order.id}`,
    deltaFen: -800,
    afterFen: 5700,
  };
  expect(JSON.parse(paid!).inventory).toEqual({
    ...before,
    fen: 5700,
    applied: [...before.applied, receipt.id],
    wallet: [...before.wallet, receipt],
  });
  await panel(page).screenshot({
    path: info.outputPath("cafe-evening-tea-paid.png"),
    scale: "css",
  });

  await page.reload();
  await expect(canvas(page)).toHaveAttribute("data-scene", lifeCafe.world);
  await expect(clock).toContainText("21:05");
  await atCafe(page, isMobile, barista);
  await expect(panel(page)).toContainText("Đã thanh toán: 8 CNY.");
  await expect(exactButton(page, cash)).toHaveCount(0);
  expect(await read(page, [walletKey, cafeVisitKey, clockKey])).toEqual([
    paid,
    savedVisit,
    afterClock,
  ]);
  expect(await read(page, untouched)).toEqual(stable);
});
