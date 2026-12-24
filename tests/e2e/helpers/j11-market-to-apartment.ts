import { expect, type Page } from "@playwright/test";
import { layerProject } from "../../../apps/web/src/layered-market.ts";
import { readLifeFoodReceiptV4 } from "../../../packages/core/life-food-purchase-v4.ts";
import { designMarketFloor } from "../../../apps/web/src/market-floor-plan.ts";
import { worldById } from "../../../packages/core/content.ts";
import type { Point } from "../../../packages/core/world.ts";
import { clearWordCard } from "./life-object.ts";

const walletKey = "lingotrip:life:wallet:v1:china";
const region = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
const canvas = (page: Page) => region(page).locator("canvas");

export async function clickAt(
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

/** Purchase 2 tomatoes and 2 eggs and walk through each actual door on Day 9. */
export async function buyMealGroceriesAndWalkHome(
  page: Page,
  mobile: boolean,
  { interruptBeforePayment = false } = {},
): Promise<void> {
  const shop = page.getByRole("region", {
    name: "Mua thực phẩm ở chợ",
    exact: true,
  });
  const wallet = () =>
    page.evaluate((key) => localStorage.getItem(key), walletKey);
  const before = await wallet();
  expect(before).not.toBeNull();
  const previous = JSON.parse(before!).inventory;
  expect(previous.fen).toBe(4200);
  const orderId = `j01-food-v4-r${previous.applied.length}-t2-e2`;
  expect(
    readLifeFoodReceiptV4(
      { mode: "life", destination: "china", world: "market" },
      previous,
      orderId,
    ),
  ).toBeUndefined();
  await expect(page.getByLabel("Thời gian trong game")).toContainText(
    /Ngày 9.*08:00/u,
  );
  async function press(name: string) {
    const button = shop.getByRole("button", { name, exact: true });
    if (mobile) await button.tap();
    else await button.click();
  }
  const map = designMarketFloor(
    worldById.get("market")!,
    new URL(page.url()).search,
  );
  async function object(id: string, lift = 19) {
    const at = map.entities.find((entity) => entity.id === id);
    if (!at) throw new Error(`Missing market entity ${id}`);
    await clickAt(page, mobile, "market", at, lift);
  }
  const egg = "data-life-fresh-egg-badge";
  const board = canvas(page);
  async function prepareQuote() {
    await move(page, mobile, "market", [
      { x: 6.75, y: 6.25 },
      { x: 7.75, y: 4.75 },
      { x: 10.15, y: 4.75 },
    ]);
    await expect(board).toHaveAttribute(egg, /,/u);
    const [x, y] = (await board.getAttribute(egg))!.split(",").map(Number);
    await clickAt(page, mobile, "market", { x, y }, 0, true);
    await shop.getByLabel("Số quả trứng gà", { exact: true }).fill("2");
    await press("Thêm vào giỏ");
    await press("Quay lại chợ");

    await move(page, mobile, "market", [{ x: 10.75, y: 4.75 }]);
    await object("vegetable-crate");
    await shop.getByLabel("Số quả cà chua", { exact: true }).fill("2");
    await press("Thêm vào giỏ");
    await press("Quay lại chợ");

    await move(page, mobile, "market", [{ x: 12.85, y: 10.1 }]);
    await object("market-scale");
    await press("Cân giỏ hàng");
    await expect(shop).toContainText(/370\s*g/u);
    await press("Quay lại chợ");

    await move(page, mobile, "market", [{ x: 15.45, y: 13.85 }]);
    await object("packing-station");
    await press("Đóng gói giỏ hàng");
    await press("Quay lại chợ");
    await move(page, mobile, "market", [
      { x: 15.25, y: 12.65 },
      { x: 14.85, y: 10 },
      { x: 11.85, y: 10.65 },
      { x: 9.25, y: 9.85 },
    ]);
    await object("sun", 34);
    expect(await wallet()).toBe(before);
    await expect(
      shop.getByRole("button", { name: "Xác nhận mua" }),
    ).toBeEnabled();
  }
  await prepareQuote();
  if (interruptBeforePayment) {
    // Unconfirmed shopping drafts are transient; restore the location, not the quote.
    const atCheckout = await region(page).getAttribute("data-position");
    await page.reload();
    await expect(board).toHaveAttribute("data-scene", "market");
    await expect(region(page)).toHaveAttribute("data-position", atCheckout!);
    await expect(
      shop.getByRole("button", { name: "Xác nhận mua" }),
    ).toHaveCount(0);
    expect(await wallet()).toBe(before);
    await prepareQuote();
  }
  await press("Xác nhận mua");
  const receipt = shop.getByRole("region", { name: "Biên nhận mua thực phẩm" });
  await expect(receipt).toContainText("¥5.00");
  await expect(receipt).toContainText("2 quả cà chua");
  await expect(receipt).toContainText("2 quả trứng gà");

  const paid = await wallet();
  expect(paid).not.toBeNull();
  const inventory = JSON.parse(paid!).inventory;
  expect(inventory.fen).toBe(3700);
  expect(inventory.wallet.slice(0, -1)).toEqual(previous.wallet);
  expect(
    readLifeFoodReceiptV4(
      { mode: "life", destination: "china", world: "market" },
      inventory,
      orderId,
    ),
  ).toMatchObject({ afterFen: 3700, totalFen: 500, totalWeightGrams: 370 });

  if (interruptBeforePayment) {
    await page.reload();
    await expect(board).toHaveAttribute("data-scene", "market");
    expect(await wallet()).toBe(paid);
    await object("sun", 34);
    await expect(receipt).toContainText("¥5.00");
    await expect(
      shop.getByRole("button", { name: "Xác nhận mua" }),
    ).toHaveCount(0);
    expect(await wallet()).toBe(paid);
  }
  await press("Quay lại chợ");
  await walkFromFreshMarketToApartment(page, mobile);
  expect(await wallet()).toBe(paid);
}

/** Traverse the existing three physical portals from the market to the apartment. */
export async function walkFromFreshMarketToApartment(
  page: Page,
  mobile: boolean,
) {
  const board = canvas(page);
  await move(page, mobile, "market", [
    { x: 7.75, y: 9.25 },
    { x: 5.25, y: 9.25 },
    { x: 2.75, y: 9.25 },
  ]);
  await enterPortal(page, mobile, "market");
  await expect(board).toHaveAttribute("data-scene", "hutong", {
    timeout: 15000,
  });
  if (mobile) {
    await move(page, mobile, "hutong", [
      { x: 12.1, y: 8.8 },
      { x: 9, y: 8.8 },
      { x: 7.5, y: 9 },
      { x: 5.25, y: 11.75 },
    ]);
  }
  await enterPortal(page, mobile, "hutong");
  await expect(board).toHaveAttribute("data-scene", "dongcheng", {
    timeout: 15000,
  });
  await enterPortal(page, mobile, "dongcheng");
  await expect(board).toHaveAttribute("data-scene", "beijing-life-apartment", {
    timeout: 15000,
  });
}
