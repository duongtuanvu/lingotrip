import {
  applyLogistics,
  claimLogisticsWage,
} from "../../apps/web/src/life-logistics-storage.ts";
import { expect, test, type Page } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import {
  loadLifeWallet,
  writeLifeWallet,
} from "../../apps/web/src/life-wallet-storage.ts";
import { lifeRestaurantSplitKey } from "../../apps/web/src/life-restaurant-split.ts";
import type { Point } from "../../packages/core/world.ts";
import { clearWordCard } from "./helpers/life-object.ts";

const world = "restaurant";
const seat = "restaurant-seat-1";
const chairBadge = "data-life-restaurant-seat-badge";
const pose = "data-life-dinner-companion-pose";
const otherOrder = "data-life-dinner-companion-order";
const visit = "lingotrip:life:restaurant-dining:v1:china";
const flags =
  "/?life=walk&destination=china&life-restaurant-companion=preview&life-restaurant-split=preview&life-clock=preview";
const walletKey = "lingotrip:life:wallet:v1:china";
const clockKey = "lingotrip:life:clock:v1:china";
const meetingKey = "lingotrip:life:event:v1:china:sun-market-appointment";
const invitationKey = "lingotrip:life:event:v1:china:sun-restaurant-invitation";
const room = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
const canvas = (page: Page) => room(page).locator("canvas");
const dock = (page: Page) =>
  page.getByRole("region", { name: "Bữa ăn tại nhà hàng" });
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const londonKey = "lingotrip:rpg:inventory:london:v1";
const legacyMealKey = "lingotrip:restaurant-pilot:meal:v1";
const unrelated = [
  clockKey,
  meetingKey,
  invitationKey,
  travelKey,
  londonKey,
  legacyMealKey,
];
const button = (region: ReturnType<Page["getByRole"]>, name: string) =>
  region.getByRole("button", { name, exact: true });

async function press(button: ReturnType<Page["getByRole"]>, mobile: boolean) {
  if (mobile) await button.tap();
  else await button.click();
}

async function seed(page: Page, time: number, accepted = true) {
  // B02A covers attending I08 and receiving the invitation via real gameplay.
  // B02B starts from the same verified source/time on a fresh profile to test
  // arriving at dinner without replaying the whole market sequence.
  const context = {
    destination: "china",
    world: "market",
    role: "logistics",
  } as const;
  const data = new Map<string, string>();
  const io = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
  const locks = {
    request: async (_: string, action: () => unknown) => action(),
  } as Pick<LockManager, "request">;
  await applyLogistics(context, { type: "accept", at: "sun" }, 1, io, locks);
  await applyLogistics(
    context,
    { type: "label", at: "packing-station", choice: "daily-salt" },
    1,
    io,
    locks,
  );
  await applyLogistics(context, { type: "handoff", at: "sun" }, 1, io, locks);
  expect(await claimLogisticsWage(context, 1, io, locks)).toBe("paid");
  const walletScope = { destination: "china", world: "market" } as const;
  const earned = loadLifeWallet(walletScope, io);
  if (earned.state !== "saved") throw new Error("Missing prior shift payout");
  // Seed an independent prior payout; the single verified I08 logistics shift
  // is only 600 fen and would not cover the 1800-fen dinner on its own.
  expect(
    await writeLifeWallet(
      walletScope,
      {
        kind: "transact",
        expectedRevision: earned.revision,
        entry: {
          kind: "wage",
          shiftId: "prior-preview-shift",
          amountFen: 6500,
        },
      },
      io,
      locks,
    ),
  ).toMatchObject({ state: "saved" });

  const source = {
    sourceDay: 1,
    day: 3,
    slot: 12 * 60 + 15,
    rescheduled: false,
  };
  const records = {
    "lingotrip:life:character:v1:china": {
      version: 1,
      revision: 1,
      character: {
        name: "An",
        destination: "china",
        role: "logistics",
        goal: "career",
        beginning: "settling",
        look: "traveler-male",
      },
    },
    "lingotrip:life:walk:v1:china": {
      version: 1,
      walk: { world, position: { x: 2.41, y: 3.49 } },
    },
    [clockKey]: {
      version: 1,
      destination: "china",
      clock: { version: 1, elapsedMinutes: 2 * 1440 + time },
    },
    [meetingKey]: { version: 1, stage: "met", ...source },
    [travelKey]: "travel-inventory-intact",
    [londonKey]: "london-inventory-intact",
    [legacyMealKey]: "v7-restaurant-intact",
    ...(accepted
      ? {
          [invitationKey]: {
            version: 1,
            source,
            day: 3,
            minuteOfDay: 18 * 60 + 30,
            stage: "planned",
            decidedAt: 2 * 1440 + source.slot,
          },
        }
      : {}),
  };
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(
    (records) => {
      for (const [key, value] of records)
        if (localStorage.getItem(key) === null)
          localStorage.setItem(key, value);
    },
    [
      ...data,
      ...Object.entries(records).map(
        ([key, value]) => [key, JSON.stringify(value)] as const,
      ),
    ],
  );
  await page.goto(flags);
  await expect(canvas(page)).toHaveAttribute("data-scene", world);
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
async function advanceToSharedOffer(page: Page, isMobile: boolean) {
  await badge(page, isMobile, world, chairBadge);
  await expect(canvas(page)).toHaveAttribute("data-pilot-seat", seat);
  await expect(canvas(page)).toHaveAttribute(pose, "seated");
  const control = (label: string) => press(button(dock(page), label), isMobile);
  await control("Gọi nhân viên");
  await press(
    dock(page).getByRole("button", { name: /Một đĩa sủi cảo/iu }),
    isMobile,
  );
  await control("Nhận món");
  await expect(canvas(page)).toHaveAttribute("data-pilot-plate", "dumplings");
  await control("Ăn món đã gọi");
  await control("Xin tính tiền");
  await control("Hỏi Tôn Mỹ về hóa đơn");
  await expect(
    dock(page).getByText("Trả riêng theo món", { exact: true }),
  ).toBeVisible();
  await expect(canvas(page)).toHaveAttribute(otherOrder, "beefNoodles");
}
async function expectBreakdown(page: Page) {
  await expect(dock(page)).toContainText(
    /Tôn Mỹ[^.]{0,100}mì bò[^.]{0,100}24\s*CNY/iu,
  );
  await expect(dock(page)).toContainText(/sủi cảo[^.]{0,70}18\s*CNY/iu);
  await expect(dock(page)).toContainText(/42\s*CNY/u);
}

async function revealMobileTotal(page: Page) {
  const total = dock(page)
    .getByRole("region", { name: "Hóa đơn đã trả riêng", exact: true })
    .getByText("42 CNY", { exact: true });
  await total.scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      total.evaluate((amount) => {
        const card = amount.closest(".restaurant-meal-dock");
        const stage = card?.closest(".life-walk-stage");
        const board = stage?.querySelector("canvas");
        if (!card || !stage || !board) return false;
        const outer = stage.getBoundingClientRect();
        const bill = card.getBoundingClientRect();
        const canvasRect = board.getBoundingClientRect();
        const row = amount.getBoundingClientRect();
        const whollyInside = (inner: DOMRect, boundary: DOMRect) =>
          inner.left >= boundary.left - 1 &&
          inner.right <= boundary.right + 1 &&
          inner.top >= boundary.top - 1 &&
          inner.bottom <= boundary.bottom + 1;
        const painted = document.elementFromPoint(
          row.left + row.width / 2,
          row.top + row.height / 2,
        );
        return (
          whollyInside(row, bill) &&
          whollyInside(bill, outer) &&
          whollyInside(canvasRect, outer) &&
          (painted === amount || amount.contains(painted))
        );
      }),
    )
    .toBe(true);
}

test("the seated pair agree to the itemized dinner and Life pays only the player's 18 CNY", async ({
  page,
  isMobile,
}, info) => {
  test.setTimeout(75_000);
  await seed(page, 18 * 60 + 30);
  const protectedBefore = await read(page, unrelated);
  const [walletBefore, initialSplit] = await read(page, [
    walletKey,
    lifeRestaurantSplitKey,
  ]);
  expect(initialSplit).toBeNull();
  await advanceToSharedOffer(page, isMobile);
  await expectBreakdown(page);
  expect(await read(page, [walletKey, ...unrelated])).toEqual([
    walletBefore,
    ...protectedBefore,
  ]);

  await press(button(dock(page), "Đồng ý, mỗi người trả phần mình"), isMobile);
  const payShare = button(dock(page), "Trả phần của bạn: 18 CNY");
  await expect(payShare).toBeEnabled();
  const [splitRecord] = await read(page, [lifeRestaurantSplitKey]);
  expect(JSON.parse(splitRecord!).stage).toBe("agreed");
  expect(await read(page, [walletKey, ...unrelated])).toEqual([
    walletBefore,
    ...protectedBefore,
  ]);
  await press(payShare, isMobile);

  await expect(dock(page)).toContainText("Hóa đơn đã trả riêng");
  await expectBreakdown(page);
  await expect(payShare).toHaveCount(0);
  const [paidWallet, paidVisit] = await read(page, [walletKey, visit]);
  const paidId = JSON.parse(paidVisit!).meal.id;
  expect(JSON.parse(paidVisit!).meal.phase).toBe("paid");
  const before = JSON.parse(walletBefore!).inventory;
  const receipt = {
    id: `life-expense-dining-${paidId}`,
    deltaFen: -1800,
    afterFen: before.fen - 1800,
  };
  expect(JSON.parse(paidWallet!).inventory).toEqual({
    ...before,
    fen: receipt.afterFen,
    applied: [...before.applied, receipt.id],
    wallet: [...before.wallet, receipt],
  });
  expect(await read(page, unrelated)).toEqual(protectedBefore);
  if (isMobile) await revealMobileTotal(page);
  await room(page).screenshot({
    path: info.outputPath("life-dinner-split-receipt.png"),
    scale: "css",
  });

  await page.reload();
  await badge(page, isMobile, world, chairBadge);
  await expect(dock(page)).toContainText("Hóa đơn đã trả riêng");
  await expectBreakdown(page);
  await expect(payShare).toHaveCount(0);
  expect(
    await read(page, [walletKey, visit, lifeRestaurantSplitKey, ...unrelated]),
  ).toEqual([paidWallet, paidVisit, splitRecord, ...protectedBefore]);
});

test("declining a split leaves the ordinary player's bill due, without any payment", async ({
  page,
  isMobile,
}) => {
  await seed(page, 18 * 60 + 30);
  const original = await read(page, [walletKey, ...unrelated]);
  await advanceToSharedOffer(page, isMobile);
  await press(button(dock(page), "Không đồng ý"), isMobile);
  await expect(button(dock(page), "Thanh toán 18 CNY")).toBeEnabled();
  await expect(button(dock(page), "Trả phần của bạn: 18 CNY")).toHaveCount(0);
  await expect(dock(page)).not.toContainText("Hóa đơn đã trả riêng");
  const [record, current] = await read(page, [lifeRestaurantSplitKey, visit]);
  expect(JSON.parse(record!).stage).toBe("declined");
  expect(JSON.parse(current!).meal.phase).toBe("bill");
  expect(await read(page, [walletKey, ...unrelated])).toEqual(original);
});
