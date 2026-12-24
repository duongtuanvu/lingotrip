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
import { restaurantCompanionMemoryKey } from "../../apps/web/src/life-restaurant-companion-memory.ts";
import type { Point } from "../../packages/core/world.ts";
import { clearWordCard } from "./helpers/life-object.ts";

const world = "restaurant";
const seat = "restaurant-seat-1";
const chairBadge = "data-life-restaurant-seat-badge";
const pose = "data-life-dinner-companion-pose";
const visit = "lingotrip:life:restaurant-dining:v1:china";
const flags =
  "/?life=walk&destination=china&life-restaurant-companion=preview&life-clock=preview";
const walletKey = "lingotrip:life:wallet:v1:china";
const clockKey = "lingotrip:life:clock:v1:china";
const meetingKey = "lingotrip:life:event:v1:china:sun-market-appointment";
const invitationKey = "lingotrip:life:event:v1:china:sun-restaurant-invitation";
const room = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
const canvas = (page: Page) => room(page).locator("canvas");
const dock = (page: Page) =>
  page.getByRole("region", { name: "Bữa ăn tại nhà hàng" });
const dialogue = (page: Page) =>
  page.getByRole("region", { name: "Trò chuyện cùng Tôn Mỹ" });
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
          const [x, y] = (await room(page).getAttribute("data-position"))!
            .split(",")
            .map(Number);
          return Math.hypot(x - point.x, y - point.y);
        },
        { timeout: 12000, message: `${world} route via ${point.x},${point.y}` },
      )
      .toBeLessThan(0.45);
  }
}

test("one shared dinner saves a relationship memory and Tôn Mỹ thanks the player back at her market stall", async ({
  page,
  isMobile,
}, info) => {
  test.setTimeout(95_000);
  const protectedKeys = [clockKey, meetingKey, invitationKey];
  await seed(page, 18 * 60 + 30);
  const initialProtected = await read(page, protectedKeys);
  const [before, emptyMemory] = await read(page, [
    walletKey,
    restaurantCompanionMemoryKey,
  ]);
  expect(emptyMemory).toBeNull();

  await badge(page, isMobile, world, chairBadge);
  await expect(canvas(page)).toHaveAttribute("data-pilot-seat", seat);
  await expect(canvas(page)).toHaveAttribute(pose, "seated");
  const control = (label: string) => press(button(dock(page), label), isMobile);
  const remember = button(dock(page), "Ghi nhớ bữa ăn cùng Tôn Mỹ");
  await expect(remember).toHaveCount(0);
  await control("Gọi nhân viên");
  await press(
    dock(page).getByRole("button", { name: /Một đĩa sủi cảo/iu }),
    isMobile,
  );
  await control("Nhận món");
  await expect(canvas(page)).toHaveAttribute("data-pilot-plate", "dumplings");
  await control("Trò chuyện với Tôn Mỹ");
  await press(button(dialogue(page), "Hỏi món Tôn Mỹ thích"), isMobile);
  await expect(dialogue(page)).toContainText(/sủi cảo/iu);
  await press(button(dialogue(page), "Quay lại bữa ăn"), isMobile);
  await expect(remember).toHaveCount(0);
  await control("Ăn món đã gọi");
  await control("Xin tính tiền");
  await control("Thanh toán 18 CNY");
  await expect(dock(page)).toContainText(/Đã thanh toán: 18 CNY/u);
  const [paid, paidVisit] = await read(page, [walletKey, visit]);
  const paidMeal = JSON.parse(paidVisit!).meal;
  expect(paidMeal.phase).toBe("paid");
  const beforeInventory = JSON.parse(before!).inventory;
  const receipt = {
    id: `life-expense-dining-${paidMeal.id}`,
    deltaFen: -1800,
    afterFen: beforeInventory.fen - 1800,
  };
  expect(JSON.parse(paid!).inventory).toEqual({
    ...beforeInventory,
    fen: receipt.afterFen,
    applied: [...beforeInventory.applied, receipt.id],
    wallet: [...beforeInventory.wallet, receipt],
  });

  await press(remember, isMobile);
  await expect(dock(page)).toContainText("Bạn đã ghi nhớ bữa ăn cùng Tôn Mỹ.");
  await expect(remember).toHaveCount(0);
  const [memory] = await read(page, [restaurantCompanionMemoryKey]);
  expect(memory).not.toBeNull();
  expect(await read(page, [walletKey, visit, ...protectedKeys])).toEqual([
    paid,
    paidVisit,
    ...initialProtected,
  ]);
  await room(page).screenshot({
    path: info.outputPath("life-shared-dinner-memory.png"),
    scale: "css",
  });

  await page.reload();
  await expect(canvas(page)).toHaveAttribute("data-scene", world);
  // Travel via the actual restaurant exit, through the Hutong arcade and
  // the physical market gate. No storage teleport or URL rewrite.
  await badge(page, isMobile, world, "data-life-restaurant-door-hit");
  await expect(canvas(page)).toHaveAttribute("data-scene", "hutong", {
    timeout: 16_000,
  });
  // The gate body's touch area may include its approach tile on portrait.
  // Aim for the gate directly from the clear aisle before that footprint.
  await move(page, isMobile, "hutong", [{ x: 9.4, y: 7.25 }]);
  await clickAt(page, isMobile, "hutong", { x: 10.54, y: 11.78 }, 29);
  await expect(canvas(page)).toHaveAttribute("data-scene", "market", {
    timeout: 16_000,
  });
  await move(page, isMobile, "market", [
    { x: 4.25, y: 9.85 },
    { x: 5.25, y: 9.25 },
    { x: 7.75, y: 9.25 },
  ]);
  await badge(page, isMobile, "market", "data-life-market-urgent-sun-badge");
  const followUp = page.getByRole("region", {
    name: "Hẹn ăn tối với Tôn Mỹ",
    exact: true,
  });
  await expect(followUp).toContainText("Cảm ơn bạn đã cùng tôi ăn tối.", {
    timeout: 16_000,
  });
  await expect(followUp).toContainText("谢谢你和我一起吃晚饭。");
  expect(
    await read(page, [
      walletKey,
      visit,
      restaurantCompanionMemoryKey,
      ...protectedKeys,
    ]),
  ).toEqual([paid, paidVisit, memory, ...initialProtected]);
});
