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
const packing = floor.entities.find((e) => e.id === "packing-station")!;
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
const clockKey = "lingotrip:life:clock:v1:china";
const read = (page: Page, keys: string[]) =>
  page.evaluate((keys) => keys.map((key) => localStorage.getItem(key)), keys);

const favor = (page: Page) =>
  page.getByRole("region", { name: "Giúp Tôn Mỹ ở chợ", exact: true });
const close = (page: Page) =>
  panel(page).getByRole("button", { name: "Đóng", exact: true }).click();
const offer = (page: Page) =>
  favor(page).getByRole("button", {
    name: "Giúp lấy một cuộn băng dính",
    exact: true,
  });
const take = (page: Page) =>
  favor(page).getByRole("button", {
    name: "Lấy một cuộn băng dính",
    exact: true,
  });
const give = (page: Page) =>
  favor(page).getByRole("button", {
    name: "Đưa cuộn băng dính cho Tôn Mỹ",
    exact: true,
  });
const path = [
  { x: 9.25, y: 9.85 },
  { x: 11.85, y: 10.65 },
  { x: 14.85, y: 10 },
];

async function walk(page: Page, mobile: boolean, points: readonly Point[]) {
  for (const point of points) {
    await tap(page, mobile, point);
    await expect
      .poll(
        async () => {
          const raw = await stage(page).getAttribute("data-position");
          if (!raw) return Infinity;
          const [x, y] = raw.split(",").map(Number);
          return Math.hypot(x - point.x, y - point.y);
        },
        { timeout: 12_000 },
      )
      .toBeLessThan(0.24);
  }
}

async function initialOffer(page: Page, mobile: boolean) {
  const keys = [...(await seed(page, 3, true)), clockKey, travelKey];
  const before = await read(page, keys);
  await tap(page, mobile, vendor, 34);
  await expect(offer(page)).toBeVisible();
  return { keys, before };
}

test("a paid worker takes one tape roll from the real packing bench, carries it across reload and hands it back", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(110_000);
  const { keys, before } = await initialOffer(page, isMobile);
  await offer(page).click();
  await expect(give(page)).toHaveCount(0);
  await close(page);

  await walk(page, isMobile, path);
  await tap(page, isMobile, packing, 19);
  await take(page).click();
  await expect(take(page)).toHaveCount(0);
  expect(await read(page, keys)).toEqual(before);

  await page.reload();
  await tap(page, isMobile, packing, 19);
  await expect(favor(page)).toContainText("Bạn đang mang một cuộn băng dính.");
  await expect(take(page)).toHaveCount(0);
  await close(page);
  await walk(page, isMobile, [...path].reverse());
  await tap(page, isMobile, vendor, 34);
  await give(page).click();
  await expect(favor(page)).toContainText(
    "Cảm ơn bạn đã mang cuộn băng dính cho tôi.",
  );
  await expect(give(page)).toHaveCount(0);
  await page.reload();
  await tap(page, isMobile, vendor, 34);
  await expect(offer(page)).toHaveCount(0);
  await expect(give(page)).toHaveCount(0);
  await expect(panel(page)).toBeVisible();
  expect(await read(page, keys)).toEqual(before);
});

test("declining the optional favor is respected after reload and leaves regular logistics available", async ({
  page,
  isMobile,
}) => {
  const { keys, before } = await initialOffer(page, isMobile);
  const decline = favor(page).getByRole("button", {
    name: "Hôm nay tôi chưa giúp được",
    exact: true,
  });
  await decline.click();
  await expect(favor(page)).toContainText("Không sao, tôi sẽ tự đi lấy.");
  await expect(decline).toHaveCount(0);
  await expect(offer(page)).toHaveCount(0);
  await page.reload();
  await tap(page, isMobile, vendor, 34);
  await expect(decline).toHaveCount(0);
  await expect(offer(page)).toHaveCount(0);
  await expect(panel(page)).toBeVisible();
  expect(await read(page, keys)).toEqual(before);
});
