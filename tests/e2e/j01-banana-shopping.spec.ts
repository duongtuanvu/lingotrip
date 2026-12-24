import { expect, test, type Page } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { designMarketFloor } from "../../apps/web/src/market-floor-plan.ts";
import { worldById } from "../../packages/core/content.ts";
import type { Point } from "../../packages/core/world.ts";
import { clearWordCard } from "./helpers/life-object.ts";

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

const selectors = {
  region: "Mua thực phẩm ở chợ",
  quantity: "Số quả chuối",
  add: "Thêm vào giỏ",
  weigh: "Cân giỏ hàng",
  pack: "Đóng gói giỏ hàng",
  confirm: "Xác nhận mua",
  cancel: "Hủy giỏ hàng",
  leave: "Quay lại chợ",
  receipt: "Biên nhận mua thực phẩm",
} as const;
const normal = "/?life=walk&destination=china";
const shopUrl = `${normal}&life-market-food=preview`;
const walletKey = "lingotrip:life:wallet:v1:china";
const careerKey = "lingotrip:life:career:logistics:v2:china";
const profileKey = "lingotrip:life:character:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const legacyCareerKey = "lingotrip:life:career:logistics:v1:china";
const postageWater = "life-expense-water-qiao-r1";
const stockWater = "life-stock-convenience-qiao-v1";
const stockBanana = "j01-food-v1-stock-sun-banana";
const bananaReceiptId = "j01-food-v1-r3-b2";
const existingWorkPanel = "Thực hành logistics ở chợ";
const existingWorkAction = "Nhận yêu cầu đóng gói"; // Existing real H22 label.
const shop = (p: Page) =>
  p.getByRole("region", { name: selectors.region, exact: true });
const button = (p: Page, name: string) =>
  shop(p).getByRole("button", { name, exact: true });
const receipt = (p: Page) =>
  p.getByRole("region", { name: selectors.receipt, exact: true });
const canvas = (p: Page) => stage(p).locator("canvas");
const money = (fen: number) =>
  new RegExp(
    `(?:${(fen / 100).toFixed(2).replace(".", "[,.]")}|\\b${fen / 100}\\b)\\s*¥|¥\\s*(?:${(fen / 100).toFixed(2).replace(".", "[,.]")}|\\b${fen / 100}\\b)`,
    "u",
  );

type JournalRow = { id: string; deltaFen: number; afterFen: number };
type Stack = { kind: string; owner: string; item: string; count?: number };
type AuditWallet = {
  version: 1;
  destination: "china";
  inventory: {
    version: 1;
    journey: "beijing";
    fen: number;
    openingFen: number;
    wallet: JournalRow[];
    lines: Stack[];
    applied: string[];
  };
};

async function seed(page: Page) {
  const creditId = "life-wage-logistics-day-1";
  const wallet: AuditWallet = {
    version: 1,
    destination: "china",
    inventory: {
      version: 1,
      journey: "beijing",
      fen: 700,
      openingFen: 0,
      wallet: [
        { id: creditId, deltaFen: 1000, afterFen: 1000 },
        { id: postageWater, deltaFen: -300, afterFen: 700 },
      ],
      lines: [
        {
          kind: "stack",
          owner: "npc:convenience:qiao",
          item: "water",
          count: 11,
        },
        { kind: "stack", owner: "player", item: "water", count: 1 },
      ],
      applied: [creditId, stockWater, postageWater],
    },
  };
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(
    (entries) => {
      for (const [key, value] of Object.entries(entries))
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
          role: "logistics",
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
      [travelKey]: "independent-travel-inventory",
      [walletKey]: wallet,
    },
  );
}
const records = (p: Page) =>
  p.evaluate(
    (keys) => keys.map((key) => localStorage.getItem(key)),
    [profileKey, travelKey, careerKey, legacyCareerKey],
  );
const rawWallet = (p: Page) =>
  p.evaluate((key) => localStorage.getItem(key), walletKey);
const wallet = async (p: Page) =>
  JSON.parse((await rawWallet(p)) ?? "null") as AuditWallet;
const observe = async (p: Page, url = shopUrl) => {
  await p.goto(url);
  await expect(canvas(p)).toHaveAttribute("data-scene", "market");
  await expect(canvas(p)).toHaveAttribute("data-renderer", "layered");
};
const lift = {
  "fruit-crate": 19,
  "market-scale": 19,
  "packing-station": 19,
  sun: 34,
};
async function reach(p: Page, mobile: boolean, id: keyof typeof lift) {
  const target = floor.entities.find((e) => e.id === id)!;
  const anchor = floor.navigation!.approaches[id];
  await tap(p, mobile, target, lift[id]);
  await expect
    .poll(
      async () => {
        const [x, y] = (await stage(p).getAttribute("data-position"))!
          .split(",")
          .map(Number);
        return Math.hypot(x - anchor.x, y - anchor.y);
      },
      { timeout: 12000 },
    )
    .toBeLessThan(0.2);
}
async function fruitFromEntry(p: Page, mobile: boolean) {
  await walk(p, mobile, [{ x: 4.25, y: 9.85 }]);
  await reach(p, mobile, "fruit-crate");
}
async function confirmCartAtSun(p: Page, mobile: boolean) {
  const qty = shop(p).getByLabel(selectors.quantity, { exact: true });
  await expect(qty).toBeVisible();
  await qty.fill("2");
  await button(p, selectors.add).click();
  await expect(button(p, selectors.confirm)).toHaveCount(0);

  await walk(p, mobile, [
    { x: 9.25, y: 9.85 },
    { x: 11.85, y: 10.65 },
    { x: 12.85, y: 10.1 },
  ]);
  await reach(p, mobile, "market-scale");
  await expect(button(p, selectors.confirm)).toHaveCount(0);
  await button(p, selectors.weigh).click();
  await expect(button(p, selectors.confirm)).toHaveCount(0);
  await walk(p, mobile, [{ x: 15.45, y: 13.85 }]);
  await reach(p, mobile, "packing-station");
  await expect(button(p, selectors.confirm)).toHaveCount(0);
  await button(p, selectors.pack).click();
  await walk(p, mobile, [
    { x: 15.25, y: 12.65 },
    { x: 14.85, y: 10.0 },
    { x: 11.85, y: 10.65 },
    { x: 9.25, y: 9.85 },
  ]);
  await reach(p, mobile, "sun");
  await expect(button(p, selectors.confirm)).toBeEnabled();
  await expect(shop(p)).toContainText(/2\s+quả chuối/iu);
  await expect(shop(p)).toContainText(money(200));
  await expect(shop(p)).toContainText(money(400));
}
function assertPurchase(before: AuditWallet, after: AuditWallet) {
  expect(after.inventory.fen).toBe(300);
  expect(after.inventory.wallet).toEqual([
    ...before.inventory.wallet,
    {
      id: bananaReceiptId,
      deltaFen: -400,
      afterFen: 300,
    },
  ]);
  expect(after.inventory.applied).toEqual([
    ...before.inventory.applied,
    stockBanana,
    bananaReceiptId,
  ]);
  expect(
    after.inventory.lines.filter((line) => line.item !== "banana"),
  ).toEqual(before.inventory.lines);
  expect(
    after.inventory.lines.filter((line) => line.item === "banana"),
  ).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ owner: "player", count: 2 }),
      expect.objectContaining({ owner: "npc:market:sun", count: 6 }),
    ]),
  );
  expect(
    after.inventory.lines.filter((line) => line.item === "banana"),
  ).toHaveLength(2);
}

test("J01 preview visits shelf, scales, packing and Sun; one explicit purchase preserves G09 and Travel after reload", async ({
  page,
  isMobile,
}, info) => {
  test.setTimeout(95000);
  await seed(page);
  await observe(page);
  const initialWallet = await rawWallet(page);
  const baseline = await wallet(page);
  const protectedBefore = await records(page);
  await fruitFromEntry(page, isMobile);
  await confirmCartAtSun(page, isMobile);
  expect(await rawWallet(page)).toBe(initialWallet);
  expect(await records(page)).toEqual(protectedBefore);

  await button(page, selectors.confirm).click();
  await expect(receipt(page)).toContainText(/2\s+quả chuối/iu);
  await expect(receipt(page)).toContainText(money(400));
  await expect(button(page, selectors.confirm)).toHaveCount(0);
  await expect
    .poll(() => wallet(page))
    .toMatchObject({ inventory: { fen: 300 } });
  const paid = await rawWallet(page);
  assertPurchase(baseline, await wallet(page));
  expect(await records(page)).toEqual(protectedBefore);
  await receipt(page).screenshot({
    path: info.outputPath("market-banana-receipt.png"),
    scale: "css",
  });

  await page.reload();
  await expect(canvas(page)).toHaveAttribute("data-scene", "market");
  await reach(page, isMobile, "sun");
  await expect(receipt(page)).toContainText(/2\s+quả chuối/iu);
  await expect(receipt(page)).toContainText(money(400));
  await expect(button(page, selectors.confirm)).toHaveCount(0);
  expect(await rawWallet(page)).toBe(paid);
  expect(await records(page)).toEqual(protectedBefore);
});

test("J01 closing review or explicitly canceling at Sun cannot charge or seed stock", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(85000);
  await seed(page);
  await observe(page);
  const before = await rawWallet(page);
  const safeRecords = await records(page);
  await fruitFromEntry(page, isMobile);
  await confirmCartAtSun(page, isMobile);
  await button(page, selectors.leave).click();
  await expect(shop(page)).not.toBeVisible();
  expect(await rawWallet(page)).toBe(before);

  await reach(page, isMobile, "sun");
  await expect(button(page, selectors.confirm)).toBeEnabled();
  await button(page, selectors.cancel).click();
  await expect(button(page, selectors.confirm)).toHaveCount(0);
  await expect(receipt(page)).toHaveCount(0);
  expect(await rawWallet(page)).toBe(before);
  await page.reload();
  await expect(canvas(page)).toHaveAttribute("data-scene", "market");
  await reach(page, isMobile, "sun");
  await expect(button(page, selectors.confirm)).toHaveCount(0);
  expect(await rawWallet(page)).toBe(before);
  expect(await records(page)).toEqual(safeRecords);
});

test("the old Life logistics action remains separately reachable with the J01 opt-in in effect", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(44000);
  await seed(page);
  await observe(page);
  const before = await rawWallet(page);
  const safeRecords = await records(page);
  await walk(page, isMobile, [
    { x: 4.25, y: 9.85 },
    { x: 6.75, y: 9.85 },
  ]);
  await reach(page, isMobile, "sun");
  const task = page.getByRole("region", {
    name: existingWorkPanel,
    exact: true,
  });
  await expect(
    task.getByRole("button", { name: existingWorkAction, exact: true }),
  ).toBeVisible();
  await expect(button(page, selectors.confirm)).toHaveCount(0);
  expect(await rawWallet(page)).toBe(before);
  expect(await records(page)).toEqual(safeRecords);

  await observe(page, normal);
  await reach(page, isMobile, "sun");
  await expect(
    task.getByRole("button", { name: existingWorkAction, exact: true }),
  ).toBeVisible();
  await expect(shop(page)).toHaveCount(0);
});

test("editing a weighed basket at the real fruit shelf requires weighing again", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(80000);
  await seed(page);
  await observe(page);
  const before = await rawWallet(page);
  await fruitFromEntry(page, isMobile);
  await shop(page).getByLabel(selectors.quantity, { exact: true }).fill("2");
  await button(page, selectors.add).click();
  await walk(page, isMobile, [
    { x: 9.25, y: 9.85 },
    { x: 11.85, y: 10.65 },
    { x: 12.85, y: 10.1 },
  ]);
  await reach(page, isMobile, "market-scale");
  await button(page, selectors.weigh).click();
  await expect(shop(page)).toContainText("240 g");
  await walk(page, isMobile, [
    { x: 12.85, y: 10.1 },
    { x: 11.85, y: 10.65 },
    { x: 9.25, y: 9.85 },
  ]);
  await reach(page, isMobile, "fruit-crate");
  const quantity = shop(page).getByLabel(selectors.quantity, { exact: true });
  await expect(quantity).toHaveValue("2");
  await quantity.fill("3");
  await button(page, "Cập nhật số lượng").click();
  await expect(shop(page)).toContainText("Giỏ có 3 quả chuối");
  await expect(shop(page)).not.toContainText("240 g");
  await expect(button(page, selectors.confirm)).toHaveCount(0);
  expect(await rawWallet(page)).toBe(before);
});

test("an active shop basket does not hide Tôn Mỹ's separate logistics action", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(45000);
  await seed(page);
  await observe(page);
  const before = await rawWallet(page);
  await fruitFromEntry(page, isMobile);
  await button(page, selectors.add).click();
  await walk(page, isMobile, [{ x: 6.75, y: 9.85 }]);
  await reach(page, isMobile, "sun");
  await expect(shop(page)).toContainText("Giỏ có 1 quả chuối");
  await button(page, "Trao đổi công việc").click();
  await expect(shop(page)).toHaveCount(0);
  const work = page.getByRole("region", {
    name: existingWorkPanel,
    exact: true,
  });
  await expect(
    work.getByRole("button", { name: existingWorkAction, exact: true }),
  ).toBeVisible();
  expect(await rawWallet(page)).toBe(before);
});
