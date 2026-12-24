import {
  applyLogistics,
  claimLogisticsWage,
} from "../../apps/web/src/life-logistics-storage.ts";
import { expect, test, type Page } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { designMarketFloor } from "../../apps/web/src/market-floor-plan.ts";
import { worldById } from "../../packages/core/content.ts";
import { decodeLifeRestaurantInvitation } from "../../packages/core/life-restaurant-invitation.ts";
import type { Point } from "../../packages/core/world.ts";
import { clearWordCard } from "./helpers/life-object.ts";

const stage = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
const panel = (page: Page) =>
  page.getByRole("region", { name: "Thực hành logistics ở chợ" });
const floor = designMarketFloor(worldById.get("market")!);
const vendor = floor.entities.find((e) => e.id === "sun")!;
const lifeWallet = "lingotrip:life:wallet:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
async function tap(page: Page, mobile: boolean, to: Point, lift = 0) {
  const canvas = stage(page).locator("canvas");
  await expect(canvas).toBeAttached();
  await canvas.scrollIntoViewIfNeeded();
  await expect(canvas).toHaveAttribute("data-camera-zoom", /\d/);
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
async function seed(page: Page) {
  const data = new Map<string, string>();
  const scope = {
    destination: "china",
    world: "market",
    role: "logistics",
  } as const;
  const io = {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  };
  const locks = {
    request: async (_: string, callback: () => unknown) => callback(),
  } as Pick<LockManager, "request">;
  await applyLogistics(scope, { type: "accept", at: "sun" }, 1, io, locks);
  await applyLogistics(
    scope,
    { type: "label", at: "packing-station", choice: "daily-salt" },
    1,
    io,
    locks,
  );
  await applyLogistics(scope, { type: "handoff", at: "sun" }, 1, io, locks);
  expect(await claimLogisticsWage(scope, 1, io, locks)).toBe("paid");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(
    ({ saves, travelKey }) => {
      function restore(k: string, data: unknown) {
        if (!localStorage.getItem(k))
          localStorage.setItem(k, JSON.stringify(data));
      }
      restore("lingotrip:life:character:v1:china", {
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
      });
      restore("lingotrip:life:walk:v1:china", {
        version: 1,
        walk: { world: "market", position: { x: 7.55, y: 9.1 } },
      });
      for (const [key, value] of saves) {
        if (!localStorage.getItem(key)) localStorage.setItem(key, value);
      }
      restore(travelKey, "travel-intact");
      restore("lingotrip:life:clock:v1:china", {
        version: 1,
        destination: "china",
        clock: { version: 1, elapsedMinutes: 2 * 1440 + 11 * 60 + 45 },
      });
    },
    { saves: [...data], travelKey },
  );
  await page.goto(
    "/?life=walk&destination=china&life-clock=preview&life-restaurant-companion=preview",
  );
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-scene",
    "market",
    { timeout: 20_000 },
  );
  return [...data.keys()];
}
const clockKey = "lingotrip:life:clock:v1:china";
const read = (page: Page, keys: string[]) =>
  page.evaluate((keys) => keys.map((key) => localStorage.getItem(key)), keys);

const appointment = (page: Page) =>
  page.getByRole("region", { name: "Hẹn gặp Tôn Mỹ", exact: true });
const action = (page: Page, name: string) =>
  appointment(page).getByRole("button", { name, exact: true });

const canvas = (page: Page) => stage(page).locator("canvas");
// Follow the actual I08 market meeting badge, not a seeded met record.
const livePoint = "data-life-market-meeting-position";
const contactPoint = "data-life-market-meeting-badge";
const destination = { x: 7.7, y: 9 };
const approach = { x: 8.45, y: 9.25 };
const viewing = { x: 9.25, y: 9.85 };
const distance = (raw: string | null, target: Point) => {
  if (raw === null) return Infinity;
  const [x, y] = raw.split(",").map(Number);
  return Math.hypot(x - target.x, y - target.y);
};

async function move(page: Page, mobile: boolean, target: Point) {
  await tap(page, mobile, target);
  await expect
    .poll(async () =>
      distance(await stage(page).getAttribute("data-position"), target),
    )
    .toBeLessThan(0.22);
}

async function tapMeetingBadge(page: Page, mobile: boolean) {
  const view = canvas(page);
  await view.scrollIntoViewIfNeeded();
  await expect(view).toHaveAttribute(contactPoint, /,/);
  const bounds = (await view.boundingBox())!;
  const [px, py] = (await view.getAttribute(contactPoint))!
    .split(",")
    .map(Number);
  const camera = await view.evaluate((element) => ({
    x: Number(element.dataset.cameraX),
    y: Number(element.dataset.cameraY),
    zoom: Number(element.dataset.cameraZoom),
  }));
  const x = bounds.x + bounds.width / 2 + (px - camera.x) * camera.zoom;
  const y = bounds.y + bounds.height / 2 + (py - camera.y) * camera.zoom;
  await clearWordCard(page, { x, y });
  expect(
    await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.tagName,
      { x, y },
    ),
  ).toBe("CANVAS");
  if (mobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

const meetingKey = "lingotrip:life:event:v1:china:sun-market-appointment";
const invitationKey = "lingotrip:life:event:v1:china:sun-restaurant-invitation";
const invitation = (page: Page) =>
  page.getByRole("region", { name: "Hẹn ăn tối với Tôn Mỹ", exact: true });
const accept = (page: Page) =>
  invitation(page).getByRole("button", {
    name: "Nhận lời mời ăn tối",
    exact: true,
  });
async function press(button: ReturnType<Page["getByRole"]>, mobile: boolean) {
  if (mobile) await button.tap();
  else await button.click();
}

test("attending the real Tôn Mỹ meeting unlocks a voluntary 18:30 invitation without spending or advancing time", async ({
  page,
  isMobile,
}, info) => {
  test.setTimeout(95_000);
  const earned = await seed(page);
  expect(earned).toContain(lifeWallet);
  const protectedKeys = [...earned, travelKey];
  const before = await read(page, protectedKeys);
  const clock = page.getByLabel("Thời gian trong game");
  const wait = page.getByRole("button", { name: "Chờ 15 phút", exact: true });
  const confirm = page.getByRole("button", {
    name: "Xác nhận chờ",
    exact: true,
  });
  const begin = action(page, "Bắt đầu trò chuyện");

  await expect(clock).toContainText(/Ngày 3.*11:45/u);
  await tap(page, isMobile, vendor, 34);
  await expect(invitation(page)).toHaveCount(0);
  expect(await read(page, [meetingKey, invitationKey])).toEqual([null, null]);
  await press(action(page, "Nhận hẹn lúc 12:15"), isMobile);
  await expect(appointment(page)).toContainText("12:15");
  await expect(invitation(page)).toHaveCount(0);
  await press(
    panel(page).getByRole("button", { name: "Đóng", exact: true }),
    isMobile,
  );
  await move(page, isMobile, viewing);

  await press(wait, isMobile);
  await press(confirm, isMobile);
  await expect(clock).toContainText("12:00");
  await press(wait, isMobile);
  await expect(clock).toContainText("12:15");
  await expect
    .poll(
      async () =>
        distance(await canvas(page).getAttribute(livePoint), destination),
      { timeout: 20_000 },
    )
    .toBeLessThan(0.08);

  await move(page, isMobile, approach);
  await tapMeetingBadge(page, isMobile);
  await expect(begin).toBeVisible();
  await expect(invitation(page)).toHaveCount(0);
  await press(begin, isMobile);
  await expect(appointment(page)).toContainText("Bạn đã gặp Tôn Mỹ.");
  await expect(invitation(page)).toContainText("18:30");
  await expect(accept(page)).toBeEnabled();
  const [meeting, clockAtMeeting, beforeAccept] = await read(page, [
    meetingKey,
    clockKey,
    invitationKey,
  ]);
  expect(beforeAccept).toBeNull();
  const attended = JSON.parse(meeting!);
  expect(attended.stage).toBe("met");
  const { sourceDay, day, slot, rescheduled } = attended;
  const {
    clock: { elapsedMinutes },
  } = JSON.parse(clockAtMeeting!);
  await press(accept(page), isMobile);
  await expect(accept(page)).toHaveCount(0);
  const [planned] = await read(page, [invitationKey]);
  expect(decodeLifeRestaurantInvitation(JSON.parse(planned!))).toEqual({
    version: 1,
    source: { sourceDay, day, slot, rescheduled },
    day: 3,
    minuteOfDay: 18 * 60 + 30,
    stage: "planned",
    decidedAt: elapsedMinutes,
  });
  expect(await read(page, [clockKey, meetingKey])).toEqual([
    clockAtMeeting,
    meeting,
  ]);
  expect(await read(page, protectedKeys)).toEqual(before);

  await page.reload();
  await expect(clock).toContainText("12:15");
  await tapMeetingBadge(page, isMobile);
  await expect(invitation(page)).toContainText("18:30");
  await expect(accept(page)).toHaveCount(0);
  expect(await read(page, [invitationKey, clockKey, meetingKey])).toEqual([
    planned,
    clockAtMeeting,
    meeting,
  ]);
  expect(await read(page, protectedKeys)).toEqual(before);
  await invitation(page).screenshot({
    path: info.outputPath("life-dinner-invitation.png"),
    scale: "css",
  });
});
