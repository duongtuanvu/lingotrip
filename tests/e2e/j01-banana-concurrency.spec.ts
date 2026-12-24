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

async function seed(page: Page, wage = 1000) {
  const creditId = "life-wage-logistics-day-1";
  const wallet: AuditWallet = {
    version: 1,
    destination: "china",
    inventory: {
      version: 1,
      journey: "beijing",
      fen: wage - 300,
      openingFen: 0,
      wallet: [
        { id: creditId, deltaFen: wage, afterFen: wage },
        { id: postageWater, deltaFen: -300, afterFen: wage - 300 },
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

// Only this inert SVG is loaded in the third same-origin window. It runs no
// app code, and this lock barrier never writes to localStorage.
async function walletBarrier(barrier: Page) {
  await barrier.goto("/icon.svg");
  await barrier.evaluate((name) => {
    const handles = window as Window & { releaseJ01Barrier?: () => void };
    void navigator.locks.request(
      name,
      () =>
        new Promise<void>((resolve) => {
          handles.releaseJ01Barrier = resolve;
        }),
    );
  }, walletKey);
  await expect
    .poll(() =>
      barrier.evaluate(
        () =>
          typeof (window as Window & { releaseJ01Barrier?: () => void })
            .releaseJ01Barrier,
      ),
    )
    .toBe("function");
  return async () => {
    await barrier.evaluate(() => {
      (
        window as Window & { releaseJ01Barrier?: () => void }
      ).releaseJ01Barrier?.();
    });
  };
}
const pendingWallet = (page: Page) =>
  page.evaluate(async (name) => {
    const status = await navigator.locks.query();
    return (status.pending ?? []).filter((lock) => lock.name === name).length;
  }, walletKey);

test("two same-origin Life tabs acquire the same Sun quote and serialize exactly one confirmed banana ledger debit", async ({
  page: a,
  isMobile,
  context,
}, info) => {
  test.setTimeout(142_000);
  await seed(a);
  await observe(a);
  // B opens before any position changes so each plays its own actual walk from
  // market entrance. All storage and locking are shared by the browser context.
  const b = await context.newPage();
  await b.emulateMedia({ reducedMotion: "reduce" });
  await observe(b);
  const before = await wallet(a);
  const rawBefore = await rawWallet(a);
  const safe = await records(a);
  for (const tab of [a, b]) {
    await tab.bringToFront();
    await expect
      .poll(() => tab.evaluate(() => document.visibilityState))
      .toBe("visible");
    await fruitFromEntry(tab, isMobile);
    await confirmCartAtSun(tab, isMobile);
    expect(await rawWallet(tab)).toBe(rawBefore);
    expect(await records(tab)).toEqual(safe);
  }
  const barrier = await context.newPage();
  const release = await walletBarrier(barrier);
  try {
    await a.bringToFront();
    await expect
      .poll(() => a.evaluate(() => document.visibilityState))
      .toBe("visible");
    await button(a, selectors.confirm).click();
    await expect(shop(a)).toHaveAttribute("aria-busy", "true");
    await expect.poll(() => pendingWallet(barrier)).toBe(1);
    await b.bringToFront();
    await expect
      .poll(() => b.evaluate(() => document.visibilityState))
      .toBe("visible");
    await button(b, selectors.confirm).click();
    await expect(shop(b)).toHaveAttribute("aria-busy", "true");
    await expect.poll(() => pendingWallet(barrier)).toBe(2);
    expect(await rawWallet(a)).toBe(rawBefore);
    expect(await rawWallet(b)).toBe(rawBefore);
    // Presence is evaluated in the actual scene *after* the lock is granted.
    // First tab is foreground when its already queued callback gets the lock.
    await a.bringToFront();
    await expect
      .poll(() => a.evaluate(() => document.visibilityState))
      .toBe("visible");
  } finally {
    await release();
  }

  await expect(receipt(a)).toContainText(/2\s+quả chuối/iu);
  await expect(shop(b)).not.toHaveAttribute("aria-busy", "true");
  // B may surface the same receipt on platforms where both pages remain
  // visible, or reject stale/inactive presence. Both must preserve the ledger.
  const outcomeB = receipt(b).or(
    shop(b)
      .getByRole("status")
      .filter({ hasText: /Chưa xác nhận được/u }),
  );
  await expect(outcomeB).toBeVisible();
  assertPurchase(before, await wallet(a));
  const paid = await rawWallet(a);
  expect(await rawWallet(b)).toBe(paid);
  expect(await records(a)).toEqual(safe);
  expect(await records(b)).toEqual(safe);
  await receipt(a).screenshot({
    path: info.outputPath("same-quote-one-receipt.png"),
    scale: "css",
  });

  for (const tab of [a, b]) {
    await tab.bringToFront();
    await tab.reload();
    await expect(canvas(tab)).toHaveAttribute("data-scene", "market");
    await reach(tab, isMobile, "sun");
    await expect(receipt(tab)).toContainText(/2\s+quả chuối/iu);
    await expect(receipt(tab)).toContainText(money(400));
    await expect(button(tab, selectors.confirm)).toHaveCount(0);
    expect(await rawWallet(tab)).toBe(paid);
  }
});

test("insufficient Life balance at actual Sun cannot seed bananas, debit, transfer or change G09 and Travel", async ({
  page,
  isMobile,
}, info) => {
  test.setTimeout(98000);
  // Real logistics credit value for this fixture: 600 fen less valid prior
  // one-water purchase 300, leaving 300 for the requested 400-fen basket.
  await seed(page, 600);
  await observe(page);
  const before = await rawWallet(page);
  const safe = await records(page);
  expect((await wallet(page)).inventory.fen).toBe(300);
  await fruitFromEntry(page, isMobile);
  await confirmCartAtSun(page, isMobile);
  expect(await rawWallet(page)).toBe(before);
  await button(page, selectors.confirm).click();
  const rejected = shop(page).getByRole("status").filter({
    hasText: "Ví Life không đủ tiền. Bạn chưa bị trừ tiền.",
  });
  await expect(rejected).toBeVisible();
  await expect(receipt(page)).toHaveCount(0);
  expect(await rawWallet(page)).toBe(before);
  expect(await records(page)).toEqual(safe);
  await shop(page).screenshot({
    path: info.outputPath("insufficient-no-charge.png"),
    scale: "css",
  });
  await page.reload();
  await expect(canvas(page)).toHaveAttribute("data-scene", "market");
  await reach(page, isMobile, "sun");
  await expect(receipt(page)).toHaveCount(0);
  await expect(button(page, selectors.confirm)).toHaveCount(0);
  expect(await rawWallet(page)).toBe(before);
  expect(await records(page)).toEqual(safe);
});

test("a network drop during Sun's pending checkout still produces one local receipt", async ({
  page,
  isMobile,
  context,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "Chromium network-offline mode");
  test.setTimeout(110_000);
  await seed(page);
  await observe(page);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect(canvas(page)).toHaveAttribute("data-scene", "market");
  await expect
    .poll(() =>
      page.evaluate(() => Boolean(navigator.serviceWorker.controller)),
    )
    .toBe(true);
  const before = await wallet(page);
  const rawBefore = await rawWallet(page);
  const safe = await records(page);
  await fruitFromEntry(page, isMobile);
  await confirmCartAtSun(page, isMobile);
  const barrier = await context.newPage();
  const release = await walletBarrier(barrier);
  try {
    try {
      await page.bringToFront();
      await expect
        .poll(() => page.evaluate(() => document.visibilityState))
        .toBe("visible");
      await button(page, selectors.confirm).click();
      await expect(shop(page)).toHaveAttribute("aria-busy", "true");
      await expect.poll(() => pendingWallet(barrier)).toBe(1);
      await context.setOffline(true);
      await expect
        .poll(() => page.evaluate(() => navigator.onLine))
        .toBe(false);
      expect(await rawWallet(page)).toBe(rawBefore);
    } finally {
      await release();
    }

    await expect(receipt(page)).toContainText(/2\s+quả chuối/iu);
    await expect(receipt(page)).toContainText(money(400));
    assertPurchase(before, await wallet(page));
    const paid = await rawWallet(page);
    for (const online of [false, true]) {
      await context.setOffline(!online);
      const response = await page.reload();
      if (!online) expect(response?.fromServiceWorker()).toBe(true);
      await expect
        .poll(() => page.evaluate(() => navigator.onLine))
        .toBe(online);
      await expect(canvas(page)).toHaveAttribute("data-scene", "market");
      await reach(page, isMobile, "sun");
      await expect(receipt(page)).toContainText(money(400));
      await expect(button(page, selectors.confirm)).toHaveCount(0);
      expect(await rawWallet(page)).toBe(paid);
      expect(await records(page)).toEqual(safe);
    }
  } finally {
    await context.setOffline(false);
    await barrier.close();
  }
});
