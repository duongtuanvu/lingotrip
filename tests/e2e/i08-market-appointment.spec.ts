import {
  applyLogistics,
  claimLogisticsWage,
} from "../../apps/web/src/life-logistics-storage.ts";
import { expect, test, type Page } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { designMarketFloor } from "../../apps/web/src/market-floor-plan.ts";
import { worldById } from "../../packages/core/content.ts";
import type { Point } from "../../packages/core/world.ts";
import { clearWordCard } from "./helpers/life-object.ts";

const stage = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
const panel = (page: Page) =>
  page.getByRole("region", { name: "Thực hành logistics ở chợ" });
const floor = designMarketFloor(worldById.get("market")!);
const vendor = floor.entities.find((e) => e.id === "sun")!;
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
  await page.emulateMedia({ reducedMotion: "reduce" });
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
  await page.goto("/?life=walk&destination=china&life-clock=preview");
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

test("a prior paid shift unlocks an optional appointment which can be moved only once or canceled", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(65_000);
  const earned = await seed(page);
  const keys = [...earned, clockKey, travelKey];
  const before = await read(page, keys);
  await expect(page.getByLabel("Thời gian trong game")).toContainText(
    /Ngày 3.*11:45/,
  );
  await tap(page, isMobile, vendor, 34);
  await expect(action(page, "Nhận hẹn lúc 12:45")).toBeVisible();
  await expect(action(page, "Từ chối cuộc hẹn")).toBeVisible();
  await action(page, "Nhận hẹn lúc 12:15").click();
  await expect(appointment(page)).toContainText("12:15");
  await expect(action(page, "Nhận hẹn lúc 12:15")).toHaveCount(0);
  await expect(action(page, "Đổi sang 12:45")).toBeVisible();
  expect(await read(page, keys)).toEqual(before);

  await page.reload();
  await tap(page, isMobile, vendor, 34);
  await expect(appointment(page)).toContainText("12:15");
  await action(page, "Đổi sang 12:45").click();
  await expect(appointment(page)).toContainText("12:45");
  await expect(action(page, "Đổi sang 12:45")).toHaveCount(0);
  await expect(action(page, "Đổi sang 12:15")).toHaveCount(0);

  await page.reload();
  await tap(page, isMobile, vendor, 34);
  await expect(action(page, "Đổi sang 12:15")).toHaveCount(0);
  await expect(action(page, "Đổi sang 12:45")).toHaveCount(0);
  await action(page, "Hủy cuộc hẹn").click();
  await expect(action(page, "Hủy cuộc hẹn")).toHaveCount(0);
  await expect(action(page, "Nhận hẹn lúc 12:15")).toHaveCount(0);
  await expect(action(page, "Nhận hẹn lúc 12:45")).toHaveCount(0);
  await page.reload();
  await tap(page, isMobile, vendor, 34);
  await expect(action(page, "Nhận hẹn lúc 12:15")).toHaveCount(0);
  await expect(action(page, "Nhận hẹn lúc 12:45")).toHaveCount(0);
  await expect(action(page, "Hủy cuộc hẹn")).toHaveCount(0);
  await expect(panel(page)).toBeVisible();
  expect(await read(page, keys)).toEqual(before);
});
