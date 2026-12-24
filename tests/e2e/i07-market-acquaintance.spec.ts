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
async function seed(page: Page, day: 1 | 3, preview: boolean) {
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
    ({ saves, travelKey, day }) => {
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
        clock: { version: 1, elapsedMinutes: (day - 1) * 1440 + 480 },
      });
    },
    { saves: [...data], travelKey, day },
  );
  await page.goto(
    "/?life=walk&destination=china" + (preview ? "&life-clock=preview" : ""),
  );
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-scene",
    "market",
    { timeout: 20_000 },
  );
  return [...data.keys()];
}
const note = (page: Page) =>
  page.getByRole("region", { name: "Lời nhắn của Tôn Mỹ", exact: true });
const clockKey = "lingotrip:life:clock:v1:china";
const read = (page: Page, keys: string[]) =>
  page.evaluate((keys) => keys.map((key) => localStorage.getItem(key)), keys);

for (const scope of [
  { name: "same-day preview", day: 1, preview: true },
  { name: "later day without opt-in", day: 3, preview: false },
] as const) {
  test(`Tôn Mỹ has no acquaintance note on the ${scope.name}`, async ({
    page,
    isMobile,
  }) => {
    const persisted = await seed(page, scope.day, scope.preview);
    const keys = [...persisted, clockKey, travelKey];
    const before = await read(page, keys);
    await tap(page, isMobile, vendor, 34);
    await expect(panel(page)).toBeVisible();
    await expect(note(page)).toHaveCount(0);
    expect(await read(page, keys)).toEqual(before);
  });
}

test("after a previously paid shift, Tôn Mỹ’s greeting is acknowledged only once without paying or completing work", async ({
  page,
  isMobile,
}) => {
  const earnedKeys = await seed(page, 3, true);
  const keys = [...earnedKeys, clockKey, travelKey];
  const before = await read(page, keys);
  const wallet = JSON.parse((await read(page, [lifeWallet]))[0]!);
  expect(wallet.inventory.fen).toBe(600);
  expect(wallet.inventory.wallet).toHaveLength(1);

  await tap(page, isMobile, vendor, 34);
  const greeting = note(page);
  await expect(greeting).toContainText("Người quen ở chợ");
  expect(await read(page, keys)).toEqual(before);
  await greeting
    .getByRole("button", { name: "Đã đọc lời nhắn", exact: true })
    .click();
  await expect(greeting).toHaveCount(0);
  expect(await read(page, keys)).toEqual(before);

  await page.reload();
  await tap(page, isMobile, vendor, 34);
  await expect(panel(page)).toBeVisible();
  await expect(greeting).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Đã đọc lời nhắn", exact: true }),
  ).toHaveCount(0);
  expect(await read(page, keys)).toEqual(before);
});
