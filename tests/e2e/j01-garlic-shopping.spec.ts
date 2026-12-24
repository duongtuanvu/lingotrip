import { createRequire } from "node:module";
import { expect, test, type Page } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { designMarketFloor } from "../../apps/web/src/market-floor-plan.ts";
import { worldById } from "../../packages/core/content.ts";
import type { Point } from "../../packages/core/world.ts";
import { quoteLifeFoodBasket } from "../../packages/core/life-food-basket.ts";
import { quoteLifeFoodBasketV2 } from "../../packages/core/life-food-basket-v2.ts";
import { quoteLifeFoodBasketV3 } from "../../packages/core/life-food-basket-v3.ts";
import {
  confirmLifeFoodPurchase,
  readLifeFoodReceipt,
} from "../../packages/core/life-food-purchase.ts";
import {
  confirmLifeFoodPurchaseV2,
  readLifeFoodReceiptV3,
  readLifeFoodReceiptV2,
} from "../../packages/core/life-food-purchase-v2.ts";
import { readLifeWaterReceipt } from "../../packages/core/life-water-purchase.ts";
import { clearWordCard } from "./helpers/life-object.ts";
const fixture = createRequire(import.meta.url)(
  "../fixtures/j01-mixed-quote.json",
) as typeof import("../fixtures/j01-mixed-quote.json");

const stage = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
const floor = designMarketFloor(worldById.get("market")!);
async function tap(page: Page, mobile: boolean, to: Point, lift = 0) {
  const canvas = stage(page).locator("canvas");
  await expect(canvas).toHaveAttribute("data-camera-zoom", /\d/);
  await canvas.scrollIntoViewIfNeeded();
  const box = (await canvas.boundingBox())!;
  const cam = await canvas.evaluate((el) => ({
    x: Number(el.dataset.cameraX),
    y: Number(el.dataset.cameraY),
    z: Number(el.dataset.cameraZoom),
  }));
  const p = layerProject(to);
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

const url = "/?life=walk&destination=china&life-market-food=mixed-preview";
const context = {
  mode: "life",
  destination: "china",
  world: "market",
} as const;
const walletKey = "lingotrip:life:wallet:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const profileKey = "lingotrip:life:character:v1:china";
const clockKey = "lingotrip:life:clock:v1:china";
const protectedKeys = [
  travelKey,
  profileKey,
  "lingotrip:life:career:logistics:v1:china",
  "lingotrip:life:career:logistics:v2:china",
];
const waterOrderId = "life-expense-water-qiao-r1";
const prePurchase = structuredClone(fixture.lifeWalletSeed);
prePurchase.inventory.fen = 980;
Object.assign(prePurchase.inventory.wallet[0], {
  deltaFen: 1280,
  afterFen: 1280,
});
prePurchase.inventory.wallet[1].afterFen = 980;
const v1Quote = quoteLifeFoodBasket(context, 3, [
  { item: "banana", quantity: 1 },
])!;
const purchasedV1 = confirmLifeFoodPurchase(
  context,
  prePurchase.inventory,
  v1Quote,
);
if (!purchasedV1.ok) throw new Error("Unable to seed historical v1 receipt");
const v2Quote = quoteLifeFoodBasketV2(
  context,
  purchasedV1.state.applied.length,
  [{ item: "rice", quantity: 1 }],
)!;
const purchasedV2 = confirmLifeFoodPurchaseV2(
  context,
  purchasedV1.state,
  v2Quote,
);
if (!purchasedV2.ok || purchasedV2.state.fen !== 700)
  throw new Error("Unable to seed historical v2 receipt at 700 fen");
const walletSeed = { ...prePurchase, inventory: purchasedV2.state };
const quote = quoteLifeFoodBasketV3(
  context,
  walletSeed.inventory.applied.length,
  [
    { item: "garlic", quantity: 2 },
    { item: "rice", quantity: 5 },
  ],
)!;
if (!quote || quote.totalFen !== 640 || quote.totalWeightGrams !== 590)
  throw new Error("Unexpected v3 fixed price or mass");
const shop = (page: Page) =>
  page.getByRole("region", { name: "Mua thực phẩm ở chợ", exact: true });
const receipt = (page: Page) =>
  page.getByRole("region", { name: "Biên nhận mua thực phẩm", exact: true });
const button = (page: Page, name: string) =>
  shop(page).getByRole("button", { name, exact: true });
const canvas = (page: Page) => stage(page).locator("canvas");
const money = /(?:[¥￥]\s*6[,.]40|6[,.]40\s*[¥￥])/u;
const rice = /500\s*g\s*gạo/iu;
const garlic = /2\s+củ\s+tỏi/iu;
const readProtected = (page: Page) =>
  page.evaluate(
    (keys) => keys.map((key) => localStorage.getItem(key)),
    protectedKeys,
  );
const rawWallet = (page: Page) =>
  page.evaluate((key) => localStorage.getItem(key), walletKey);
const wallet = async (page: Page) =>
  JSON.parse((await rawWallet(page)) ?? "null") as typeof walletSeed;

async function open(page: Page) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(
    (records) => {
      for (const [key, value] of Object.entries(records))
        if (localStorage.getItem(key) === null)
          localStorage.setItem(key, JSON.stringify(value));
    },
    {
      [profileKey]: {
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
      [travelKey]: "travel-wallet-untouched",
      [clockKey]: {
        version: 1,
        destination: "china",
        clock: { version: 1, elapsedMinutes: 480 },
      },
      "lingotrip:life:walk:v1:china": {
        version: 1,
        walk: { world: "market", position: { x: 2.75, y: 9.75 } },
      },
      [walletKey]: walletSeed,
    },
  );
  await page.goto(url);
  await expect(canvas(page)).toHaveAttribute("data-scene", "market");
  await expect(canvas(page)).toHaveAttribute("data-renderer", "layered");
}

async function reach(
  page: Page,
  mobile: boolean,
  id: "dry-goods" | "aromatics" | "market-scale" | "packing-station" | "sun",
) {
  const entity = floor.entities.find((e) => e.id === id)!;
  const approach = floor.navigation!.approaches[id];
  await tap(page, mobile, entity, id === "sun" ? 34 : 19);
  await expect
    .poll(
      async () => {
        const [x, y] = (await stage(page).getAttribute("data-position"))!
          .split(",")
          .map(Number);
        return Math.hypot(x - approach.x, y - approach.y);
      },
      { timeout: 10000 },
    )
    .toBeLessThan(0.2);
}

async function reviewAtSun(page: Page, mobile: boolean) {
  const confirm = button(page, "Xác nhận mua");
  await walk(page, mobile, [
    { x: 7.4, y: 9.85 },
    { x: 11.85, y: 9.85 },
  ]);
  await reach(page, mobile, "dry-goods");
  const grams = shop(page).getByLabel("Khối lượng gạo (g)", { exact: true });
  await expect(grams).toBeVisible();
  await grams.fill("500");
  await button(page, "Thêm vào giỏ").click();
  await expect(shop(page)).toContainText(rice);
  await expect(confirm).toHaveCount(0);

  await walk(page, mobile, [
    { x: 11.5, y: 10.5 },
    { x: 11.75, y: 13.05 },
  ]);
  await reach(page, mobile, "aromatics");
  await shop(page).getByLabel("Số củ tỏi", { exact: true }).fill("2");
  await button(page, "Thêm vào giỏ").click();
  await expect(shop(page)).toContainText(rice);
  await expect(shop(page)).toContainText(garlic);
  await expect(confirm).toHaveCount(0);

  await walk(page, mobile, [
    { x: 11.5, y: 14.4 },
    { x: 12.25, y: 13.8 },
    { x: 13.75, y: 14.35 },
  ]);
  await reach(page, mobile, "market-scale");
  await button(page, "Cân giỏ hàng").click();
  await expect(shop(page)).toContainText(/590\s*g/u);
  await expect(confirm).toHaveCount(0);
  await walk(page, mobile, [{ x: 15.45, y: 13.85 }]);
  await reach(page, mobile, "packing-station");
  await button(page, "Đóng gói giỏ hàng").click();
  await expect(confirm).toHaveCount(0);
  await walk(page, mobile, [
    { x: 15.25, y: 12.65 },
    { x: 14.85, y: 10.0 },
    { x: 11.85, y: 10.65 },
    { x: 9.25, y: 9.85 },
  ]);
  await reach(page, mobile, "sun");
  await expect(shop(page)).toContainText(rice);
  await expect(shop(page)).toContainText(garlic);
  await expect(shop(page)).toContainText(money);
  await expect(confirm).toBeEnabled();
}

test("mixed Life checkout buys 500 g rice and two garlic bulbs with exactly one aggregate debit and reloads its receipt", async ({
  page,
  isMobile,
}, info) => {
  test.setTimeout(100_000);
  await open(page);
  const before = await wallet(page);
  const rawBefore = await rawWallet(page);
  const unchanged = await readProtected(page);
  const contextWater = { ...context, world: "convenience" };
  const oldWaterReceipt = readLifeWaterReceipt(
    contextWater,
    before.inventory,
    waterOrderId,
  );
  expect(oldWaterReceipt).toMatchObject({ priceFen: 300, afterFen: 980 });
  expect(
    readLifeFoodReceipt(context, before.inventory, v1Quote.orderId),
  ).toEqual(purchasedV1.receipt);
  expect(
    readLifeFoodReceiptV2(context, before.inventory, v2Quote.orderId),
  ).toEqual(purchasedV2.receipt);
  await reviewAtSun(page, isMobile);
  expect(await rawWallet(page)).toBe(rawBefore);
  expect(await readProtected(page)).toEqual(unchanged);
  await shop(page).screenshot({
    path: info.outputPath("garlic-before-purchase.png"),
    scale: "css",
  });

  await button(page, "Xác nhận mua").click();
  await expect(receipt(page)).toContainText(rice);
  await expect(receipt(page)).toContainText(garlic);
  await expect(receipt(page)).toContainText(money);
  await expect(button(page, "Xác nhận mua")).toHaveCount(0);
  const after = await wallet(page);
  expect(after.inventory.fen).toBe(60);
  expect(after.inventory.wallet).toEqual([
    ...before.inventory.wallet,
    { id: quote.orderId, deltaFen: -640, afterFen: 60 },
  ]);
  expect(after.inventory.applied).toEqual([
    ...before.inventory.applied,
    "j01-food-v3-stock-sun-garlic",
    `${quote.orderId}-move-g`,
    `${quote.orderId}-move-a`,
    quote.orderId,
  ]);
  expect(
    after.inventory.lines.filter(
      ({ item }) => item !== "garlic" && item !== "rice",
    ),
  ).toEqual(
    before.inventory.lines.filter(
      ({ item }) => item !== "garlic" && item !== "rice",
    ),
  );
  const newProduce = after.inventory.lines.filter(
    ({ item }) => item === "garlic" || item === "rice",
  );
  expect(newProduce).toHaveLength(4);
  expect(newProduce).toEqual(
    expect.arrayContaining([
      { kind: "stack", item: "garlic", owner: "player", count: 2 },
      { kind: "stack", item: "rice", owner: "player", count: 6 },
      { kind: "stack", item: "garlic", owner: "npc:market:sun", count: 14 },
      { kind: "stack", item: "rice", owner: "npc:market:sun", count: 34 },
    ]),
  );
  expect(
    readLifeWaterReceipt(contextWater, after.inventory, waterOrderId),
  ).toEqual(oldWaterReceipt);
  expect(
    readLifeFoodReceiptV3(context, after.inventory, quote.orderId),
  ).toEqual({ ...quote, afterFen: 60 });
  expect(await readProtected(page)).toEqual(unchanged);
  expect(
    readLifeFoodReceipt(context, after.inventory, v1Quote.orderId),
  ).toEqual(purchasedV1.receipt);
  expect(
    readLifeFoodReceiptV2(context, after.inventory, v2Quote.orderId),
  ).toEqual(purchasedV2.receipt);
  const rawAfter = await rawWallet(page);
  await receipt(page).screenshot({
    path: info.outputPath("garlic-historical-receipt.png"),
    scale: "css",
  });

  await page.reload();
  await expect(canvas(page)).toHaveAttribute("data-scene", "market");
  await reach(page, isMobile, "sun");
  await expect(receipt(page)).toContainText(rice);
  await expect(receipt(page)).toContainText(garlic);
  await expect(receipt(page)).toContainText(money);
  await expect(button(page, "Xác nhận mua")).toHaveCount(0);
  expect(await rawWallet(page)).toBe(rawAfter);
  expect(await readProtected(page)).toEqual(unchanged);
});
