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

async function boot(page: Page, flags = query) {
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
  await page.goto("/" + flags);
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

test("Cartoon without the action flag keeps direct purchase and its single debit", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(45_000);
  await boot(page, "?visual-style=cartoon");
  const vendor = await visitVendor(page, isMobile);
  await vendor.getByText("Mở quầy trái cây", { exact: true }).click();
  await expect(
    vendor.getByRole("button", { name: "Bắt đầu đơn táo" }),
  ).toHaveCount(0);
  await expect(vendor.getByRole("region", { name: "Đơn mua táo" })).toHaveCount(
    0,
  );
  await vendor.getByRole("combobox", { name: "Số quả táo" }).selectOption("2");
  await vendor.getByRole("button", { name: "Mua táo", exact: true }).click();
  await expect(vendor).toContainText(
    "Bạn đã mua 2 quả táo và cất vào hành lý.",
  );
  await expect(vendor).toContainText("Còn 6 quả táo");
  const paid = await snapshot(page);
  expect(paid).toMatchObject({
    openingFen: 30000,
    fen: 29600,
    wallet: [{ id: "market-apple-buy-0", deltaFen: -400, afterFen: 29600 }],
    lines: expect.arrayContaining([
      { kind: "stack", item: "apple", owner: "player", count: 2 },
      { kind: "stack", item: "apple", owner: "npc:market:sun", count: 6 },
    ]),
  });

  await page.reload({ waitUntil: "domcontentloaded" });
  await ready(page);
  expect(await snapshot(page)).toEqual(paid);
  await page.getByRole("button", { name: "Túi đồ và hộ chiếu" }).click();
  await expect(page.getByRole("dialog")).toContainText("296 CNY");
  await expect(
    page
      .getByRole("list", { name: "Vật phẩm mang theo" })
      .filter({ hasText: "Quả táo" }),
  ).toContainText("2");
});

test("a service-worker offline reload resumes the draft and checkout posts one persistent debit", async ({
  page,
  context,
  isMobile,
}, info) => {
  test.setTimeout(95_000);
  await boot(page);
  await expect
    .poll(
      () =>
        page.evaluate(
          async () =>
            (await navigator.serviceWorker.getRegistration())?.active?.state,
        ),
      { timeout: 30_000 },
    )
    .toBe("activated");
  await page.reload({ waitUntil: "domcontentloaded" });
  await ready(page);
  await expect
    .poll(() => page.evaluate(() => navigator.serviceWorker.controller?.state))
    .toBe("activated");

  await startOrder(page, isMobile);
  await close(page);
  await expectNotPaid(page);
  await context.setOffline(true);
  const offline = await page.reload({ waitUntil: "domcontentloaded" });
  expect(offline?.ok()).toBe(true);
  expect(offline?.fromServiceWorker()).toBe(true);
  expect(await page.evaluate(() => navigator.onLine)).toBe(false);
  await ready(page);
  const restored = await visitVendor(page, isMobile);
  await restored.getByText("Mở quầy trái cây", { exact: true }).click();
  const restoredOrder = restored.getByRole("region", { name: "Đơn mua táo" });
  await expect(restoredOrder).toContainText("2 quả táo đến cân");
  await expect(
    restoredOrder.getByRole("button", { name: "Thanh toán và nhận táo" }),
  ).toHaveCount(0);
  await expectNotPaid(page);
  await close(page);

  await walk(page, isMobile, { x: 9.25, y: 9.85 }, { x: 11.85, y: 10.65 });
  let dialog = await tapObject(page, isMobile, "market-scale", 19);
  await dialog
    .getByRole("region", { name: "Cân táo cho đơn hàng" })
    .getByRole("button", { name: "420 g", exact: true })
    .click();
  await close(page);
  await walk(page, isMobile, { x: 14.85, y: 10.0 });
  dialog = await tapObject(page, isMobile, "packing-station", 19);
  await dialog
    .getByRole("region", { name: "Đóng gói đơn táo" })
    .getByRole("button", { name: "Đóng gói táo", exact: true })
    .click();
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
  await order
    .getByRole("button", { name: "Thanh toán và nhận táo", exact: true })
    .click();
  await expect(order).toContainText("Bạn đã thanh toán 4 CNY");
  const paid = await snapshot(page);
  expect(paid).toMatchObject({
    fen: 29600,
    wallet: [{ deltaFen: -400, afterFen: 29600 }],
    lines: expect.arrayContaining([
      { kind: "stack", item: "apple", owner: "player", count: 2 },
      { kind: "stack", item: "apple", owner: "npc:market:sun", count: 6 },
    ]),
  });
  const evidence = process.env.LINGO_APPLE_OFFLINE_EVIDENCE;
  if (evidence)
    await page.screenshot({
      path: `${evidence}/offline-apple-receipt-${info.project.name}.jpg`,
      type: "jpeg",
      quality: 86,
    });
  const again = await page.reload({ waitUntil: "domcontentloaded" });
  expect(again?.fromServiceWorker()).toBe(true);
  await ready(page);
  await visitVendor(page, isMobile);
  await vendor.getByText("Mở quầy trái cây", { exact: true }).click();
  await expect(order).toContainText("Bạn đã thanh toán 4 CNY");
  await expect(
    order.getByRole("button", { name: "Thanh toán và nhận táo" }),
  ).toHaveCount(0);
  expect(await snapshot(page)).toEqual(paid);
});
