import {
  readInventory,
  transactInventory,
} from "../../packages/core/inventory.ts";
import { readLifeFoodReceiptV4 } from "../../packages/core/life-food-purchase-v4.ts";
import { readLifeWaterReceipt } from "../../packages/core/life-water-purchase.ts";
import { createRequire } from "node:module";
import { expect, test, type Page } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { designMarketFloor } from "../../apps/web/src/market-floor-plan.ts";
import { worldById } from "../../packages/core/content.ts";
import type { Point } from "../../packages/core/world.ts";
import { clearWordCard } from "./helpers/life-object.ts";

const walletFixture = createRequire(import.meta.url)(
  "../fixtures/j01-mixed-quote.json",
) as typeof import("../fixtures/j01-mixed-quote.json");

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
async function walk(page: Page, mobile: boolean, points: Point[]) {
  for (const p of points) {
    await tap(page, mobile, p);
    await expect
      .poll(
        async () => {
          const [x, y] = (await stage(page).getAttribute("data-position"))!
            .split(",")
            .map(Number);
          return Math.hypot(x - p.x, y - p.y);
        },
        { timeout: 12000 },
      )
      .toBeLessThan(0.24);
  }
}

const baseQuery = "life=walk&destination=china";
const optQuery = baseQuery + "&life-market-food=mixed-preview";
const walletKey = "lingotrip:life:wallet:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const statuses = {
  egg: "Khay trứng",
  meat: "Tủ thịt tươi",
};
const fixture = {
  egg: { id: "market-egg-tray", point: { x: 10.15, y: 2.75 }, lift: 19 },
  meat: { id: "market-meat-case", point: { x: 15.05, y: 2.72 }, lift: 19 },
};
const eggBadge = "data-life-fresh-egg-badge";
const meatBadge = "data-life-fresh-meat-badge";
const board = (page: Page) => stage(page).locator("canvas");
const shop = (page: Page) =>
  page.getByRole("region", { name: "Mua thực phẩm ở chợ", exact: true });
const status = (page: Page, label: string) =>
  page.getByRole("status").filter({ hasText: label });
const protectedKeys = () => [walletKey, travelKey];
async function readProtected(page: Page) {
  return page.evaluate(
    (keys) => keys.map((key) => localStorage.getItem(key)),
    protectedKeys(),
  );
}
async function open(page: Page, query: string, funding = 0) {
  const seed = walletFixture.lifeWalletSeed;
  const inventory = readInventory(seed.inventory, "beijing");
  if (!inventory) throw new Error("Invalid wallet fixture");
  const credited = funding
    ? transactInventory(inventory, {
        type: "credit",
        id: "life-wage-market-test",
        fen: funding,
      })
    : undefined;
  if (credited && !credited.ok) throw new Error("Invalid test wage");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(
    (records) => {
      for (const [key, value] of Object.entries(records)) {
        if (localStorage.getItem(key) === null)
          localStorage.setItem(key, JSON.stringify(value));
      }
    },
    {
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
        walk: { world: "market", position: { x: 2.75, y: 9.75 } },
      },
      "lingotrip:life:clock:v1:china": {
        version: 1,
        destination: "china",
        clock: { version: 1, elapsedMinutes: 480 },
      },
      [walletKey]: { ...seed, inventory: credited?.state ?? inventory },
      [travelKey]: "travel-wallet-untouched",
    },
  );
  await page.goto("/?" + query);
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-scene",
    "market",
  );
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    "layered",
  );
}
async function requirePosition(page: Page, at: Point) {
  await expect
    .poll(
      async () => {
        const [x, y] = (await stage(page).getAttribute("data-position"))!
          .split(",")
          .map(Number);
        return Math.hypot(x - at.x, y - at.y);
      },
      { timeout: 10000 },
    )
    .toBeLessThan(0.2);
}
function requiredTarget(id: string) {
  const map = designMarketFloor(worldById.get("market")!, "?" + optQuery);
  return {
    entity: map.entities.find((e) => e.id === id)!,
    at: map.navigation!.approaches[id],
  };
}
async function reach(page: Page, mobile: boolean, id: string, lift: number) {
  const { entity, at } = requiredTarget(id);
  expect(entity).toBeDefined();
  expect(at).toBeDefined();
  const attr =
    id === fixture.egg.id
      ? eggBadge
      : id === fixture.meat.id
        ? meatBadge
        : undefined;
  if (attr) {
    await expect(board(page)).toHaveAttribute(attr, /^-?[0-9.]+,-?[0-9.]+$/u);
    const [x, y] = (await board(page).getAttribute(attr))!
      .split(",")
      .map(Number);
    const foot = layerProject(entity);
    expect(Math.abs(x - foot.x)).toBeLessThan(45);
    expect(foot.y - y).toBeGreaterThan(0);
    expect(foot.y - y).toBeLessThan(65);
    await tap(page, mobile, { x, y }, 0, true);
  } else await tap(page, mobile, entity, lift);
  await expect(status(page, entity.label!)).toBeVisible({ timeout: 10000 });
  await requirePosition(page, at);
}
const toEgg = [
  // Enter the west aisle without tapping the face of the nearby produce sign.
  { x: 2.8, y: 8.0 },
  { x: 3.0, y: 5.9 },
  { x: 5.0, y: 4.95 },
  { x: 7.75, y: 4.75 },
  { x: 10.15, y: 4.75 },
];
const toMeat = [
  { x: 12.75, y: 4.75 },
  { x: 15.05, y: 4.75 },
];
test("opt-in egg and meat fixtures are separately interactable on the physical path without spending", async ({
  page,
  isMobile,
}, info) => {
  test.setTimeout(90_000);
  await open(page, optQuery);
  const saved = await readProtected(page);
  expect(saved[0]).not.toBeNull();
  await walk(page, isMobile, toEgg);
  await reach(page, isMobile, fixture.egg.id, fixture.egg.lift);
  await expect(status(page, statuses.egg)).toBeVisible();
  await expect(status(page, statuses.meat)).toHaveCount(0);
  await expect(
    shop(page).getByRole("button", { name: "Xác nhận mua", exact: true }),
  ).toHaveCount(0);
  await stage(page).screenshot({
    path: info.outputPath("market-egg-prop.png"),
    scale: "css",
  });
  await shop(page)
    .getByRole("button", { name: "Quay lại chợ", exact: true })
    .click();

  await walk(page, isMobile, toMeat);
  await reach(page, isMobile, fixture.meat.id, fixture.meat.lift);
  await expect(status(page, statuses.meat)).toBeVisible();
  await expect(status(page, statuses.egg)).toHaveCount(0);
  await expect(
    shop(page).getByRole("button", { name: "Xác nhận mua", exact: true }),
  ).toHaveCount(0);
  await stage(page).screenshot({
    path: info.outputPath("market-meat-prop.png"),
    scale: "css",
  });
  await shop(page)
    .getByRole("button", { name: "Quay lại chợ", exact: true })
    .click();

  await walk(page, isMobile, [
    { x: 16.55, y: 5.5 },
    { x: 15.65, y: 8.85 },
    { x: 12.85, y: 10.1 },
  ]);
  await reach(page, isMobile, "market-scale", 19);
  await walk(page, isMobile, [{ x: 15.45, y: 13.85 }]);
  await reach(page, isMobile, "packing-station", 19);
  await walk(page, isMobile, [
    { x: 15.25, y: 12.65 },
    { x: 14.85, y: 10.0 },
    { x: 11.85, y: 10.65 },
    { x: 9.25, y: 9.85 },
  ]);
  await reach(page, isMobile, "sun", 34);
  await expect(
    shop(page).getByRole("button", { name: "Xác nhận mua", exact: true }),
  ).toHaveCount(0);
  expect(await readProtected(page)).toEqual(saved);
});

test("ordinary Life market does not hit or mount the opt-in egg or meat fixtures", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(60_000);
  await page.addInitScript(() => {
    type StatusAudit = Window & { marketStatusAudit: string[] };
    const audit: string[] = [];
    (window as unknown as StatusAudit).marketStatusAudit = audit;
    // Observe transient status updates as well as final absent content.
    const capture = (node: Node) => {
      const e = node instanceof Element ? node : node.parentElement;
      const text = e?.closest('[role="status"]')?.textContent;
      if (text) audit.push(text);
      if (e)
        for (const child of e.querySelectorAll('[role="status"]'))
          if (child.textContent) audit.push(child.textContent);
    };
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        capture(record.target);
        for (const added of record.addedNodes) capture(added);
      }
    });
    document.addEventListener(
      "DOMContentLoaded",
      () =>
        observer.observe(document.body, {
          childList: true,
          characterData: true,
          subtree: true,
        }),
      { once: true },
    );
  });
  await open(page, baseQuery);
  const saved = await readProtected(page);
  expect(saved[0]).not.toBeNull();
  expect(await board(page).getAttribute(eggBadge)).toBeNull();
  expect(await board(page).getAttribute(meatBadge)).toBeNull();
  const plain = designMarketFloor(worldById.get("market")!, "?" + baseQuery);
  expect(plain.entities).not.toEqual(
    expect.arrayContaining([expect.objectContaining({ id: fixture.egg.id })]),
  );
  expect(plain.entities).not.toEqual(
    expect.arrayContaining([expect.objectContaining({ id: fixture.meat.id })]),
  );
  await walk(page, isMobile, toEgg);
  await tap(page, isMobile, fixture.egg.point, fixture.egg.lift);
  // A real floor movement lets Phaser finish processing the preceding pick.
  await walk(page, isMobile, toMeat);
  await tap(page, isMobile, fixture.meat.point, fixture.meat.lift);
  await walk(page, isMobile, [{ x: 16.55, y: 5.5 }]);
  await expect(shop(page)).toHaveCount(0);
  await expect(status(page, statuses.egg)).toHaveCount(0);
  await expect(status(page, statuses.meat)).toHaveCount(0);
  expect(await board(page).getAttribute(eggBadge)).toBeNull();
  expect(await board(page).getAttribute(meatBadge)).toBeNull();
  const seen = await page.evaluate(
    () =>
      (window as unknown as { marketStatusAudit: string[] }).marketStatusAudit,
  );
  for (const label of Object.values(statuses))
    expect(seen.some((text) => text.includes(label))).toBe(false);
  expect(await readProtected(page)).toEqual(saved);
});

test("actual fresh fixtures sell two eggs and one sealed pack with one debit and reloadable receipt", async ({
  page,
  isMobile,
}, info) => {
  test.setTimeout(120_000);
  await open(page, optQuery, 1300);
  const before = await readProtected(page);
  const click = async (name: string) => {
    const button = shop(page).getByRole("button", { name, exact: true });
    if (isMobile) await button.tap();
    else await button.click();
  };
  await walk(page, isMobile, toEgg);
  await reach(page, isMobile, fixture.egg.id, fixture.egg.lift);
  const eggs = shop(page).getByLabel("Số quả trứng gà", { exact: true });
  if (isMobile) await eggs.tap();
  await eggs.fill("2");
  await click("Thêm vào giỏ");
  await expect(
    shop(page).getByRole("list", { name: "Các món trong giỏ" }),
  ).toContainText("2 quả trứng gà");
  await click("Quay lại chợ");

  await walk(page, isMobile, toMeat);
  await reach(page, isMobile, fixture.meat.id, fixture.meat.lift);
  const chicken = shop(page).getByLabel("Số khay thịt gà", { exact: true });
  if (isMobile) await chicken.tap();
  await expect(chicken).toHaveValue("1");
  await expect(shop(page)).toContainText(
    "Mỗi khay thịt gà đóng sẵn nặng 300 g",
  );
  await click("Thêm vào giỏ");
  await expect(
    shop(page).getByRole("list", { name: "Các món trong giỏ" }),
  ).toContainText("1 khay thịt gà (300 g mỗi khay)");
  await click("Quay lại chợ");

  await walk(page, isMobile, [
    { x: 16.55, y: 5.5 },
    { x: 15.65, y: 8.85 },
    { x: 12.85, y: 10.1 },
  ]);
  await reach(page, isMobile, "market-scale", 19);
  await click("Cân giỏ hàng");
  await expect(shop(page)).toContainText("Cân mô phỏng hiển thị 410 g");
  await click("Quay lại chợ");
  await walk(page, isMobile, [{ x: 15.45, y: 13.85 }]);
  await reach(page, isMobile, "packing-station", 19);
  await click("Đóng gói giỏ hàng");
  await click("Quay lại chợ");
  await walk(page, isMobile, [
    { x: 15.25, y: 12.65 },
    { x: 14.85, y: 10 },
    { x: 11.85, y: 10.65 },
    { x: 9.25, y: 9.85 },
  ]);
  await reach(page, isMobile, "sun", 34);
  await expect(shop(page)).toContainText("¥14.00");
  expect(await readProtected(page)).toEqual(before);
  await click("Xác nhận mua");

  const receipt = shop(page).getByRole("region", {
    name: "Biên nhận mua thực phẩm",
  });
  await expect(receipt).toContainText("2 quả trứng gà");
  await expect(receipt).toContainText("1 khay thịt gà (300 g mỗi khay)");
  await expect(receipt).toContainText("¥6.00");
  await receipt.screenshot({
    path: info.outputPath("fresh-checkout-receipt.png"),
    scale: "css",
  });
  const paid = await readProtected(page);
  const oldWallet = JSON.parse(before[0]!).inventory;
  const newWallet = JSON.parse(paid[0]!).inventory;
  const orderId = `j01-food-v4-r${oldWallet.applied.length}-e2-c1`;
  expect(newWallet.wallet).toEqual([
    ...oldWallet.wallet,
    { id: orderId, deltaFen: -1400, afterFen: 600 },
  ]);
  expect(newWallet.lines).toEqual(
    expect.arrayContaining([
      { kind: "stack", item: "egg", owner: "player", count: 2 },
      { kind: "stack", item: "chicken-pack", owner: "player", count: 1 },
    ]),
  );
  expect(paid[1]).toBe(before[1]);
  const context = { mode: "life", destination: "china", world: "market" };
  expect(readLifeFoodReceiptV4(context, newWallet, orderId)?.afterFen).toBe(
    600,
  );
  const waterContext = { ...context, world: "convenience" };
  const water = readLifeWaterReceipt(
    waterContext,
    oldWallet,
    "life-expense-water-qiao-r1",
  );
  expect(water).toMatchObject({ priceFen: 300, afterFen: 700 });
  expect(
    readLifeWaterReceipt(waterContext, newWallet, "life-expense-water-qiao-r1"),
  ).toEqual(water);

  await page.reload();
  await expect(board(page)).toHaveAttribute("data-scene", "market");
  await reach(page, isMobile, "sun", 34);
  await expect(receipt).toContainText("1 khay thịt gà (300 g mỗi khay)");
  await expect(
    shop(page).getByRole("button", { name: "Xác nhận mua", exact: true }),
  ).toHaveCount(0);
  expect(await readProtected(page)).toEqual(paid);
});
