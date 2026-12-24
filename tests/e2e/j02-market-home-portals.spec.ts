import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { readLifeFoodReceiptV4 } from "../../packages/core/life-food-purchase-v4.ts";
import { designMarketFloor } from "../../apps/web/src/market-floor-plan.ts";
import { worldById } from "../../packages/core/content.ts";
import type { Point } from "../../packages/core/world.ts";
import { clearWordCard } from "./helpers/life-object.ts";

const walletKey = "lingotrip:life:wallet:v1:china";
const walkKey = "lingotrip:life:walk:v1:china";
const routeQuery =
  "?life=walk&destination=china&life-market-food=mixed-preview&life-home-meal=preview";
const region = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
const canvas = (page: Page) => region(page).locator("canvas");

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
async function enterPortal(page: Page, mobile: boolean, world: string) {
  const marker = canvas(page);
  await expect(marker).toHaveAttribute("data-life-home-route-portal", /,/u);
  const [x, y] = (await marker.getAttribute("data-life-home-route-portal"))!
    .split(",")
    .map(Number);
  await clickAt(page, mobile, world, { x, y }, 0, true);
}
async function move(
  page: Page,
  mobile: boolean,
  world: string,
  points: Point[],
) {
  for (const point of points) {
    await clickAt(page, mobile, world, point);
    await expect
      .poll(
        async () => {
          const [x, y] = (await region(page).getAttribute("data-position"))!
            .split(",")
            .map(Number);
          return Math.hypot(x - point.x, y - point.y);
        },
        { timeout: 12000, message: `${world} route via ${point.x},${point.y}` },
      )
      .toBeLessThan(world === "hutong" ? 0.45 : 0.26);
  }
}

test("one profile buys real ingredients in Beijing and cooks the meal after walking home", async ({
  page,
  isMobile,
}, info) => dinnerJourney(page, isMobile, info, false));

test("standard logistics can shop, cook and review the ingredients from the public root", async ({
  page,
  isMobile,
}, info) => dinnerJourney(page, isMobile, info, true));

async function dinnerJourney(
  page: Page,
  isMobile: boolean,
  info: TestInfo,
  standard: boolean,
) {
  test.setTimeout(135000);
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
          destination: "china",
          name: "An",
          role: standard ? "logistics" : "office",
          goal: standard ? "independence" : "career",
          beginning: "settling",
          look: "traveler-male",
        },
      },
      [walkKey]: {
        version: 1,
        walk: { world: "market", position: { x: 2.75, y: 9.75 } },
      },
      "lingotrip:life:clock:v1:china": {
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
          lines: [],
        },
      },
    },
  );
  await page.goto(standard ? "/" : routeQuery);
  const before = await page.evaluate(
    (key) => localStorage.getItem(key),
    walletKey,
  );
  const shop = page.getByRole("region", {
    name: "Mua thực phẩm ở chợ",
    exact: true,
  });
  const meal = page.getByRole("region", { name: "Nấu ăn trong căn hộ" });
  async function button(section: typeof meal, name: string) {
    const control = section.getByRole("button", { name, exact: true });
    if (isMobile) await control.tap();
    else await control.click();
  }
  async function badge(attr: string, world: string) {
    const board = canvas(page);
    await expect(board).toHaveAttribute(attr, /,/u);
    const [x, y] = (await board.getAttribute(attr))!.split(",").map(Number);
    await clickAt(page, isMobile, world, { x, y }, 0, true);
  }
  const map = designMarketFloor(worldById.get("market")!, routeQuery);
  async function marketObject(id: string, lift = 19) {
    const at = map.entities.find((e) => e.id === id)!;
    await clickAt(page, isMobile, "market", at, lift);
  }
  await move(page, isMobile, "market", [
    { x: 4.25, y: 9.85 },
    { x: 5.25, y: 7.75 },
    { x: 6.75, y: 6.25 },
    { x: 7.75, y: 4.75 },
    { x: 10.15, y: 4.75 },
  ]);
  await badge("data-life-fresh-egg-badge", "market");
  await shop.getByLabel("Số quả trứng gà", { exact: true }).fill("2");
  await button(shop, "Thêm vào giỏ");
  await button(shop, "Quay lại chợ");
  await move(page, isMobile, "market", [{ x: 10.75, y: 4.75 }]);
  await marketObject("vegetable-crate");
  await shop.getByLabel("Số quả cà chua", { exact: true }).fill("2");
  await button(shop, "Thêm vào giỏ");
  await button(shop, "Quay lại chợ");
  await move(page, isMobile, "market", [{ x: 12.85, y: 10.1 }]);
  await marketObject("market-scale");
  await button(shop, "Cân giỏ hàng");
  await expect(shop).toContainText(/370\s*g/u);
  await button(shop, "Quay lại chợ");
  await move(page, isMobile, "market", [{ x: 15.45, y: 13.85 }]);
  await marketObject("packing-station");
  await button(shop, "Đóng gói giỏ hàng");
  await button(shop, "Quay lại chợ");
  await move(page, isMobile, "market", [
    { x: 15.25, y: 12.65 },
    { x: 14.85, y: 10 },
    { x: 11.85, y: 10.65 },
    { x: 9.25, y: 9.85 },
  ]);
  await marketObject("sun", 34);
  expect(
    await page.evaluate((key) => localStorage.getItem(key), walletKey),
  ).toBe(before);
  await button(shop, "Xác nhận mua");
  const receipt = shop.getByRole("region", { name: "Biên nhận mua thực phẩm" });
  await expect(receipt).toContainText("¥5.00");
  await expect(receipt).toContainText("2 quả cà chua");
  await expect(receipt).toContainText("2 quả trứng gà");
  await receipt.screenshot({
    path: info.outputPath("journey-market-receipt.png"),
    scale: "css",
  });
  const paid = await page.evaluate(
    (key) => localStorage.getItem(key),
    walletKey,
  );
  const inventory = JSON.parse(paid!).inventory;
  const id = "j01-food-v4-r2-t2-e2";
  const scope = { mode: "life", destination: "china", world: "market" };
  const beforeCooking = readLifeFoodReceiptV4(scope, inventory, id);
  expect(beforeCooking).toMatchObject({
    afterFen: 6000,
    totalFen: 500,
    totalWeightGrams: 370,
  });
  await button(shop, "Quay lại chợ");
  await move(page, isMobile, "market", [
    { x: 7.75, y: 9.25 },
    { x: 5.25, y: 9.25 },
    { x: 2.75, y: 9.25 },
  ]);
  await enterPortal(page, isMobile, "market");
  await expect(canvas(page)).toHaveAttribute("data-scene", "hutong", {
    timeout: 15000,
  });
  if (isMobile) {
    await move(page, isMobile, "hutong", [
      { x: 12.1, y: 8.8 },
      { x: 9, y: 8.8 },
      { x: 7.5, y: 9 },
      { x: 5.25, y: 11.75 },
    ]);
  }
  await enterPortal(page, isMobile, "hutong");
  await expect(canvas(page)).toHaveAttribute("data-scene", "dongcheng", {
    timeout: 15000,
  });
  await enterPortal(page, isMobile, "dongcheng");
  await expect(canvas(page)).toHaveAttribute(
    "data-scene",
    "beijing-life-apartment",
    { timeout: 15000 },
  );
  expect(
    await page.evaluate((key) => localStorage.getItem(key), walletKey),
  ).toBe(paid);
  const home = "beijing-life-apartment";
  await badge("data-life-home-kitchen-badge", home);
  if (standard) {
    await meal.getByText("Ôn hai từ đã gặp ở chợ").click();
    const practice = meal.locator("details");
    const first = await practice.locator("span[lang='zh-CN']").innerText();
    expect(["鸡蛋", "西红柿"]).toContain(first);
    const egg = first === "鸡蛋";
    await button(practice, egg ? "Cà chua" : "Trứng gà");
    await expect(practice).toContainText("thử lần nữa");
    await button(practice, egg ? "Trứng gà" : "Cà chua");
    await button(practice, "Từ tiếp theo");
    await button(practice, egg ? "Cà chua" : "Trứng gà");
    await button(practice, "Hoàn tất ôn tập");
    await expect(practice).toContainText("cả hai nguyên liệu");
  }
  await button(meal, "Sơ chế cà chua và trứng");
  await button(meal, "Nấu trứng xào cà chua");
  await expect(canvas(page)).toHaveAttribute(
    "data-life-home-dish",
    "kitchen-full",
  );
  await page.reload();
  await expect(canvas(page)).toHaveAttribute(
    "data-life-home-dish",
    "kitchen-full",
  );
  await badge("data-life-home-table-badge", home);
  await button(meal, "Bày món ra bàn");
  await expect(canvas(page)).toHaveAttribute(
    "data-life-home-dish",
    "table-full",
  );
  await button(meal, "Quay lại căn hộ");
  await region(page).screenshot({
    path: info.outputPath("journey-apartment-table.png"),
    scale: "css",
  });
  await badge("data-life-home-table-badge", home);
  await button(meal, "Dùng bữa");
  await button(meal, "Quay lại căn hộ");
  await badge("data-life-home-kitchen-badge", home);
  await button(meal, "Dọn đĩa ở bồn rửa");
  await expect(meal).toContainText("Bạn đã dọn đĩa xong.");
  const after = await page.evaluate(
    (key) => localStorage.getItem(key),
    walletKey,
  );
  const cooked = JSON.parse(after!).inventory;
  expect(cooked.fen).toBe(6000);
  expect(cooked.wallet).toEqual(inventory.wallet);
  expect(
    cooked.lines.filter((line: { owner: string }) => line.owner === "player"),
  ).toEqual([]);
  expect(readLifeFoodReceiptV4(scope, cooked, id)).toEqual(beforeCooking);
}
