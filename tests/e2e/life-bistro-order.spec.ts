import { expect, test, type Page } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { lifeBistro } from "../../packages/core/life-bistro-world.ts";
import type { Point } from "../../packages/core/world.ts";
import { clearWordCard } from "./helpers/life-object.ts";

const route = "/?life=walk&destination=china";
const preview =
  route + "&life-bistro=preview&life-cafe=preview&life-clock=preview";
const stage = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
const canvas = (page: Page) => stage(page).locator("canvas");
const door = "data-life-bistro-door-badge";
const host = "data-life-bistro-host-badge";
const walkKey = "lingotrip:life:walk:v1:china";
const walletKey = "lingotrip:life:wallet:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const restaurantKey = "lingotrip:life:restaurant-dining:v1:china";
const cafeVisitKey = "lingotrip:life:cafe-visit:v1:china";
const bistroVisitKey = "lingotrip:life:bistro-visit:v1:china";
const exit = "data-life-bistro-exit-badge";
const londonKey = "lingotrip:rpg:inventory:london:v1";
const v7Key = "lingotrip:restaurant-pilot:meal:v1";
const clockKey = "lingotrip:life:clock:v1:china";
const untouched = [travelKey, londonKey, restaurantKey, v7Key, cafeVisitKey];
const pickup = "data-life-bistro-tray-badge";
const table = "data-life-bistro-table-badge";
const drink = "data-life-bistro-drink";
const cash = "Thanh toán 8 CNY";
const tea = /một ly hồng trà nóng/iu;
const panel = (page: Page) =>
  page.getByRole("region", { name: "Gọi đồ uống ở quán Đông Ngõ" });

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
        walk: { world: lifeBistro.street, position: lifeBistro.doorstep },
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
      [cafeVisitKey]: "cafe-intact",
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
async function press(page: Page, mobile: boolean, name: string | RegExp) {
  const control = panel(page).getByRole("button", { name, exact: true });
  if (mobile) await control.tap();
  else await control.click();
}
async function atBistro(page: Page, mobile: boolean, target: string) {
  await badge(page, mobile, lifeBistro.world, target);
  await expect(panel(page)).toBeVisible({ timeout: 16_000 });
}

async function enter(page: Page, mobile: boolean) {
  await expect(canvas(page)).toHaveAttribute("data-scene", lifeBistro.street);
  await badge(page, mobile, lifeBistro.street, door);
  await expect(canvas(page)).toHaveAttribute("data-scene", lifeBistro.world, {
    timeout: 16_000,
  });
  await atBistro(page, mobile, host);
}
const exactButton = (page: Page, name: string | RegExp) =>
  panel(page).getByRole("button", { name, exact: true });

test("a tea ordered at Đông Ngõ before closing can be collected and paid once after closing", async ({
  page,
  isMobile,
}, info) => {
  test.setTimeout(120_000);
  await seed(page, 21 * 60 + 50);
  await page.goto(preview);
  const clock = page.getByLabel("Thời gian trong game");
  await expect(clock).toContainText("21:50");
  const stable = await read(page, untouched);
  const [walletBefore, initialClock] = await read(page, [walletKey, clockKey]);
  await enter(page, isMobile);
  await expect(exactButton(page, tea)).toBeEnabled();
  await expect(exactButton(page, /một ly sữa đậu nành ấm/iu)).toBeEnabled();
  await expect(panel(page)).toContainText(
    "Vui lòng cho tôi một ly hồng trà nóng.",
  );
  await expect(panel(page)).toContainText("请给我一杯热红茶。");

  const skip = exactButton(page, /chưa gọi đồ uống|không gọi đồ uống/iu);
  await expect(skip).toBeVisible();
  const [menu] = await read(page, [bistroVisitKey]);
  expect(JSON.parse(menu!).phase).toBe("menu");
  if (isMobile) await skip.tap();
  else await skip.click();
  await expect(panel(page)).toHaveCount(0);
  expect(await read(page, [walletKey, clockKey, bistroVisitKey])).toEqual([
    walletBefore,
    initialClock,
    menu,
  ]);

  await atBistro(page, isMobile, host);
  await press(page, isMobile, tea);
  await expect(canvas(page)).toHaveAttribute(drink, "on-pickup");
  await press(page, isMobile, "Đóng");
  await stage(page).screenshot({
    path: info.outputPath("bistro-tea-prepared.png"),
    scale: "css",
  });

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
  await expect(clock).toContainText("22:05");
  const [afterClock] = await read(page, [clockKey]);
  expect(JSON.parse(afterClock!).clock.elapsedMinutes).toBe(22 * 60 + 5);
  expect(await read(page, [walletKey])).toEqual([walletBefore]);

  await atBistro(page, isMobile, pickup);
  await press(page, isMobile, "Nhận đồ uống");
  await expect(canvas(page)).toHaveAttribute(drink, "carrying");
  await press(page, isMobile, "Đóng");
  await atBistro(page, isMobile, table);
  await press(page, isMobile, "Uống tại bàn");
  await expect(canvas(page)).toHaveAttribute(drink, "table-empty");
  await press(page, isMobile, "Đóng");
  await stage(page).screenshot({
    path: info.outputPath("bistro-tea-at-table.png"),
    scale: "css",
  });
  await atBistro(page, isMobile, host);
  await press(page, isMobile, "Xin tính tiền");
  await expect(panel(page)).toContainText(/Tổng hóa đơn:\s*8 CNY/u);
  expect(await read(page, [walletKey])).toEqual([walletBefore]);
  await press(page, isMobile, cash);
  await expect(panel(page)).toContainText("Đã thanh toán: 8 CNY.");
  await expect(panel(page)).toContainText("Ví Life: 57 CNY.");
  const [paid, savedVisit] = await read(page, [walletKey, bistroVisitKey]);
  const order = JSON.parse(savedVisit!);
  expect(order.phase).toBe("paid");
  expect(order.drinkId).toBe("hotBlackTea");
  const before = JSON.parse(walletBefore!).inventory;
  const receipt = {
    id: `life-expense-bistro-${order.id}`,
    deltaFen: -800,
    afterFen: 5700,
  };
  expect(JSON.parse(paid!).inventory).toEqual({
    ...before,
    fen: 5700,
    applied: [...before.applied, receipt.id],
    wallet: [...before.wallet, receipt],
  });

  await page.reload();
  await expect(canvas(page)).toHaveAttribute("data-scene", lifeBistro.world);
  await expect(clock).toContainText("22:05");
  await atBistro(page, isMobile, host);
  await expect(panel(page)).toContainText("Đã thanh toán: 8 CNY.");
  await expect(exactButton(page, cash)).toHaveCount(0);
  await panel(page).screenshot({
    path: info.outputPath("bistro-tea-paid.png"),
    scale: "css",
  });
  await press(page, isMobile, "Đóng");

  await badge(page, isMobile, lifeBistro.world, exit);
  await expect(canvas(page)).toHaveAttribute("data-scene", lifeBistro.street, {
    timeout: 16_000,
  });
  expect(await read(page, [walletKey, bistroVisitKey, clockKey])).toEqual([
    paid,
    savedVisit,
    afterClock,
  ]);
  expect(await read(page, untouched)).toEqual(stable);
});

for (const [label, minute] of [
  ["17:59", 17 * 60 + 59],
  ["22:00", 22 * 60],
] as const) {
  test(`the Đông Ngõ host cannot accept a new order at ${label}`, async ({
    page,
    isMobile,
  }) => {
    await seed(page, minute);
    await page.goto(preview);
    const keys = [walletKey, clockKey, ...untouched];
    const original = await read(page, keys);
    await enter(page, isMobile);
    await expect(panel(page)).toContainText(
      "Quán nhận đơn mới từ 18:00 đến trước 22:00",
    );
    await expect(exactButton(page, tea)).toHaveCount(0);
    await expect(exactButton(page, /một ly sữa đậu nành ấm/iu)).toHaveCount(0);
    const [state] = await read(page, [bistroVisitKey]);
    if (state) expect(JSON.parse(state).phase).toBe("menu");
    await expect(canvas(page)).not.toHaveAttribute(drink, "on-pickup");
    expect(await read(page, keys)).toEqual(original);
  });
}
