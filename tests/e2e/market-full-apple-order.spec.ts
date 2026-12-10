import { expect, test, type Page } from "@playwright/test";
import { designMarketFloor } from "../../apps/web/src/market-floor-plan.ts";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { worldById } from "../../packages/core/content.ts";
import type { InventoryState } from "../../packages/core/inventory.ts";
import { fresh } from "../../packages/core/profile.ts";
import type { Point } from "../../packages/core/world.ts";

const query = "?visual-style=cartoon&map-actions=preview";
const floor = designMarketFloor(worldById.get("market")!, query);
const stockKey = "lingotrip:rpg:inventory:beijing:v1";
const positionKey = "lingotrip:preview:beijing:market-floor-position:v1";
const stage = (page: Page) =>
  page.getByRole("region", { name: "Thế giới trò chơi" });
const canvas = (page: Page) => stage(page).locator("canvas");
const close = (page: Page) =>
  page.getByRole("button", { name: "Đóng", exact: true }).click();

async function snapshot(page: Page): Promise<InventoryState | null> {
  return page.evaluate((key) => {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw).stock : null;
  }, stockKey);
}

async function expectNotPaid(page: Page) {
  const saved = await snapshot(page);
  expect(saved?.fen ?? 30000).toBe(30000);
  expect(saved?.wallet ?? []).toEqual([]);
  expect(
    saved?.lines.find(
      ({ owner, item }) => owner === "player" && item === "apple",
    ),
  ).toBeUndefined();
  const apples = saved?.lines.find(
    ({ owner, item }) => owner === "npc:market:sun" && item === "apple",
  );
  if (apples) expect(apples).toMatchObject({ count: 8 });
}

async function boot(page: Page) {
  const profile = fresh("market");
  profile.settings.reducedMotion = true;
  await page.addInitScript(
    ({ profile, positionKey }) => {
      const key = "lingotrip:profile:v1";
      if (!localStorage.getItem(key)) {
        localStorage.setItem(key, JSON.stringify(profile));
        localStorage.setItem(
          positionKey,
          JSON.stringify({
            version: 1,
            position: { x: 7.55, y: 9.1 },
          }),
        );
      }
    },
    { profile, positionKey },
  );
  await page.goto("/" + query);
  await ready(page);
}

async function ready(page: Page) {
  await expect(canvas(page)).toHaveAttribute("data-market-cartoon", "v1");
  await expect(canvas(page)).toHaveAttribute("data-camera-zoom", /\d/);
}

async function tapProjected(
  page: Page,
  mobile: boolean,
  world: Point,
  lift = 0,
) {
  const element = canvas(page);
  await element.scrollIntoViewIfNeeded();
  const box = (await element.boundingBox())!;
  const cam = await element.evaluate((el) => ({
    x: Number(el.dataset.cameraX),
    y: Number(el.dataset.cameraY),
    zoom: Number(el.dataset.cameraZoom),
  }));
  const screen = layerProject(world);
  const x = box.x + box.width / 2 + (screen.x - cam.x) * cam.zoom;
  const y = box.y + box.height / 2 + (screen.y - lift - cam.y) * cam.zoom;
  expect(
    await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.tagName,
      { x, y },
    ),
  ).toBe("CANVAS");
  if (mobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

async function tapObject(
  page: Page,
  mobile: boolean,
  id: string,
  lift: number,
) {
  const world = floor.entities.find((point) => point.id === id)!;
  await tapProjected(page, mobile, world, lift);
  const dialog = page.getByRole("dialog", { name: world.label!, exact: true });
  await expect(dialog).toBeVisible({ timeout: 10_000 });
  return dialog;
}

async function walk(page: Page, mobile: boolean, ...points: Point[]) {
  for (const at of points) {
    await tapProjected(page, mobile, at);
    await expect
      .poll(
        async () => {
          const location = await page.evaluate((key) => {
            const raw = localStorage.getItem(key);
            return raw && JSON.parse(raw).position;
          }, positionKey);
          return location
            ? Math.hypot(location.x - at.x, location.y - at.y)
            : Infinity;
        },
        { timeout: 12_000 },
      )
      .toBeLessThan(0.24);
  }
}

async function visitVendor(page: Page, mobile: boolean) {
  return tapObject(page, mobile, "sun", 34);
}

async function startOrder(page: Page, mobile: boolean) {
  const vendor = await visitVendor(page, mobile);
  await vendor.getByText("Mở quầy trái cây", { exact: true }).click();
  await vendor.getByRole("combobox", { name: "Số quả táo" }).selectOption("2");
  await vendor
    .getByRole("button", { name: "Bắt đầu đơn táo", exact: true })
    .click();
  return vendor;
}

test("Market full order: reject the wrong weight, resume, pack at the real table and settle once", async ({
  page,
  isMobile,
}, info) => {
  test.setTimeout(100_000);
  await boot(page);
  const start = await startOrder(page, isMobile);
  await expect(
    start.getByRole("button", { name: "Thanh toán và nhận táo", exact: true }),
  ).not.toBeVisible();
  await expectNotPaid(page);
  await close(page);
  await walk(page, isMobile, { x: 9.25, y: 9.85 }, { x: 11.85, y: 10.65 });
  let dialog = await tapObject(page, isMobile, "market-scale", 19);
  await expect(canvas(page)).toHaveAttribute("data-practice-scale", "420g");
  let weight = dialog.getByRole("region", { name: "Cân táo cho đơn hàng" });
  await weight.getByRole("button", { name: "400 g", exact: true }).click();
  await expect(weight).toContainText("Chưa đúng số trên cân.");
  await expect(
    weight.getByRole("button", { name: "420 g", exact: true }),
  ).toBeVisible();
  await expectNotPaid(page);
  await close(page);

  await page.reload();
  await ready(page);
  dialog = await tapObject(page, isMobile, "market-scale", 19);
  weight = dialog.getByRole("region", { name: "Cân táo cho đơn hàng" });
  await weight.getByRole("button", { name: "420 g", exact: true }).click();
  await expect(
    weight.getByRole("button", { name: "420 g", exact: true }),
  ).not.toBeVisible();
  await expectNotPaid(page);
  await close(page);
  await walk(page, isMobile, { x: 14.85, y: 10.0 });
  dialog = await tapObject(page, isMobile, "packing-station", 19);
  const packing = dialog.getByRole("region", { name: "Đóng gói đơn táo" });
  const pack = packing.getByRole("button", {
    name: "Đóng gói táo",
    exact: true,
  });
  await pack.click();
  await expect(canvas(page)).toHaveAttribute("data-market-apple-bag", "packed");
  await expect(pack).not.toBeVisible();
  await expectNotPaid(page);
  await close(page);

  await walk(
    page,
    isMobile,
    { x: 15.1, y: 9.85 },
    { x: 12.35, y: 10.35 },
    { x: 10.35, y: 9.65 },
    { x: 8.85, y: 8.95 },
  );
  const vendor = await visitVendor(page, isMobile);
  await vendor.getByText("Mở quầy trái cây", { exact: true }).click();
  const order = vendor.getByRole("region", { name: "Đơn mua táo" });
  const pay = order.getByRole("button", {
    name: "Thanh toán và nhận táo",
    exact: true,
  });
  await pay.click();
  await expect(canvas(page)).not.toHaveAttribute(
    "data-market-apple-bag",
    "packed",
  );
  await expect(pay).not.toBeVisible();
  await expect(order).toContainText("Bạn đã thanh toán");
  const paid = await snapshot(page);
  expect(paid).toMatchObject({
    openingFen: 30000,
    fen: 29600,
    wallet: [{ deltaFen: -400, afterFen: 29600 }],
    lines: expect.arrayContaining([
      { kind: "stack", item: "apple", owner: "player", count: 2 },
      { kind: "stack", item: "apple", owner: "npc:market:sun", count: 6 },
    ]),
  });

  await page.reload();
  await ready(page);
  await visitVendor(page, isMobile);
  await vendor.getByText("Mở quầy trái cây", { exact: true }).click();
  await expect(pay).not.toBeVisible();
  await expect(order).toContainText("Bạn đã thanh toán");
  expect(await snapshot(page)).toEqual(paid);
  await close(page);
  await page.getByRole("button", { name: "Túi đồ và hộ chiếu" }).click();
  await expect(
    page
      .getByRole("list", { name: "Vật phẩm mang theo" })
      .filter({ hasText: "Quả táo" }),
  ).toContainText("2");
  await expect(page.getByRole("dialog")).toContainText("296 CNY");
  const evidence = process.env.LINGO_FULL_APPLE_ORDER_EVIDENCE;
  if (evidence)
    await page.screenshot({
      path: `${evidence}/full-apple-order-${info.project.name}.jpg`,
      type: "jpeg",
      quality: 86,
    });
});

test("Market full order: cancellation and reload never change stock, wallet or inventory", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(45_000);
  await boot(page);
  const vendor = await startOrder(page, isMobile);
  const order = vendor.getByRole("region", { name: "Đơn mua táo" });
  const cancel = order.getByRole("button", {
    name: "Hủy đơn táo",
    exact: true,
  });
  await cancel.click();
  await expect(cancel).not.toBeVisible();
  await expectNotPaid(page);

  await page.reload();
  await ready(page);
  await visitVendor(page, isMobile);
  await vendor.getByText("Mở quầy trái cây", { exact: true }).click();
  await expect(cancel).not.toBeVisible();
  await expect(
    order.getByRole("button", { name: "Thanh toán và nhận táo", exact: true }),
  ).not.toBeVisible();
  await expectNotPaid(page);
  await expect(vendor).toContainText("Còn 8 quả táo");
  await vendor
    .getByRole("button", { name: "Bắt đầu đơn táo", exact: true })
    .click();
  await expect(cancel).toBeVisible();
  await expectNotPaid(page);
});
