import { advanceLogisticsCareer } from "../../apps/web/src/life-logistics-career.ts";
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
const lifeWallet = "lingotrip:life:wallet:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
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
  expect(
    await advanceLogisticsCareer(scope, "sun", "accept", undefined, io, locks),
  ).toBe("saved");
  expect(
    await advanceLogisticsCareer(
      scope,
      "market-scale",
      "confirm",
      "order",
      io,
      locks,
    ),
  ).toBe("saved");
  expect(
    await advanceLogisticsCareer(scope, "sun", "finish", undefined, io, locks),
  ).toBe("saved");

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
    },
    { saves: [...data], travelKey },
  );
  await page.goto("/?life=walk&destination=china");
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-scene",
    "market",
  );
}
const path = [
  { x: 9.25, y: 9.85 },
  { x: 11.85, y: 10.65 },
  { x: 14.85, y: 10.0 },
];

test("H08 holds an underweight dispatch and needs real scale verification before authorization", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(90_000);
  await seed(page);
  const task = page.getByRole("region", { name: "Xử lý phiếu giao bị lệch" });
  const close = panel(page).getByRole("button", { name: "Đóng", exact: true });
  const exact = (name: string) =>
    task.getByRole("button", { name, exact: true });
  const walletBefore = await page.evaluate(
    (key) => localStorage.getItem(key),
    lifeWallet,
  );
  await tap(page, isMobile, vendor, 34);
  await exact("Nhận phiếu cần kiểm tra").click();
  await expect(task).toContainText("bàn đóng gói");
  await close.click();
  await walk(page, isMobile, path);
  await tap(page, isMobile, packing, 19);
  await task.getByRole("button", { name: /可以发货了/ }).click();
  await expect(task.getByRole("status")).toContainText("Chưa được gửi hàng");
  await task.getByRole("button", { name: /请把白糖换成盐/ }).click();
  await expect(task.getByRole("status")).toContainText(
    "không phải đổi loại hàng",
  );
  await task.getByRole("button", { name: /请把这袋白糖补到五百克/ }).click();
  await expect(task).toContainText("Phiếu giao đang tạm giữ");
  await close.click();
  await walk(page, isMobile, [path[2]]);
  const scale = floor.entities.find((e) => e.id === "market-scale")!;
  await tap(page, isMobile, scale, 19);
  await exact("Ghi 250 g").click();
  await expect(task.getByRole("status")).toContainText(
    "phiếu giao yêu cầu 500 g",
  );
  await exact("Ghi 500 g").click();
  await expect(task).toContainText("Phiếu vẫn chờ Tôn Mỹ duyệt");
  await page.reload();
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-scene",
    "market",
    { timeout: 20_000 },
  );
  await walk(page, isMobile, [path[1], path[0]]);
  await tap(page, isMobile, vendor, 34);
  await exact("Báo Tôn Mỹ: túi đường đã đủ 500 g").click();
  await expect(task).toContainText("Tôn Mỹ đã duyệt phiếu giao số 17");
  await expect(exact("Báo Tôn Mỹ: túi đường đã đủ 500 g")).toHaveCount(0);
  expect(
    await page.evaluate((key) => localStorage.getItem(key), lifeWallet),
  ).toEqual(walletBefore);
});
