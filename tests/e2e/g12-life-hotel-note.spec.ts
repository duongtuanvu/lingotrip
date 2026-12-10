import { expect, test, type Page } from "@playwright/test";
import {
  hotelFixtureHeight,
  hotelInterior,
} from "../../apps/web/src/hotel-interior.ts";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { worldById } from "../../packages/core/content.ts";
import type { Point } from "../../packages/core/world.ts";

const walletKey = "lingotrip:life:wallet:v1:china";
const clockKey = "lingotrip:life:clock:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const stage = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
async function seed(page: Page, paid: boolean) {
  await page.addInitScript(
    ({ paid, walletKey, travelKey }) => {
      const c = "lingotrip:life:character:v1:china";
      const w = "lingotrip:life:walk:v1:china";
      if (!localStorage.getItem(c))
        localStorage.setItem(
          c,
          JSON.stringify({
            version: 1,
            revision: 1,
            character: {
              name: "Lữ khách An",
              look: "traveler-male",
              destination: "china",
              role: "hospitality",
              beginning: "settling",
              goal: "career",
            },
          }),
        );
      if (!localStorage.getItem(w))
        localStorage.setItem(
          w,
          JSON.stringify({
            version: 1,
            walk: {
              world: "hotel",
              position: { x: 8.85, y: 3.43 },
            },
          }),
        );
      if (paid && !localStorage.getItem(walletKey))
        localStorage.setItem(
          walletKey,
          JSON.stringify({
            version: 1,
            destination: "china",
            inventory: {
              version: 1,
              journey: "beijing",
              openingFen: 0,
              fen: 800,
              applied: ["life-wage-hotel-wang-training-d3-s840"],
              lines: [],
              wallet: [
                {
                  id: "life-wage-hotel-wang-training-d3-s840",
                  deltaFen: 800,
                  afterFen: 800,
                },
              ],
            },
          }),
        );
      if (!localStorage.getItem(travelKey))
        localStorage.setItem(travelKey, "untouched");
    },
    { paid, walletKey, travelKey },
  );
  await page.goto("/?life=walk&destination=china");
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-scene",
    "hotel",
  );
}
async function tapAt(page: Page, mobile: boolean, at: Point, lift = 0) {
  const canvas = stage(page).locator("canvas");
  await canvas.scrollIntoViewIfNeeded();
  const b = (await canvas.boundingBox())!;
  const pt = layerProject(at);
  const src = async (part: string) =>
    Number(await canvas.getAttribute("data-camera-" + part));
  const z = await src("zoom");
  const x = b.x + b.width / 2 + (pt.x - (await src("x"))) * z;
  const y = b.y + b.height / 2 + (pt.y - lift - (await src("y"))) * z;
  expect(x).toBeGreaterThan(b.x);
  expect(x).toBeLessThan(b.x + b.width);
  expect(y).toBeGreaterThan(b.y);
  expect(y).toBeLessThan(b.y + b.height);
  if (mobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}
const stored = (page: Page, key: string) =>
  page.evaluate((k) => localStorage.getItem(k), key);

const noteKey = "lingotrip:life:event:v1:china:wang-help-note";
const board = hotelInterior(worldById.get("hotel")!).entities.find(
  (e) => e.id === "room-assistance",
)!;
async function setDay(page: Page, day: number) {
  await page.evaluate(
    ({ day, clockKey }) => {
      localStorage.setItem(
        clockKey,
        JSON.stringify({
          version: 1,
          destination: "china",
          clock: { version: 1, elapsedMinutes: (day - 1) * 1440 + 14 * 60 },
        }),
      );
    },
    { day, clockKey },
  );
  await page.reload();
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-scene",
    "hotel",
  );
}

test("a real object reveals the next-day note only until acknowledged", async ({
  page,
  isMobile,
}) => {
  await seed(page, true);
  const card = page.getByRole("region", { name: "Lời nhắn của Vương Lệ" });
  const tryBoard = () =>
    tapAt(page, isMobile, board, hotelFixtureHeight(board.id) + 8);
  const hint = page.getByRole("status").filter({ hasText: "Bảng hỗ trợ" });
  await setDay(page, 3);
  await tryBoard();
  await expect(hint).toBeVisible();
  await expect(card).toHaveCount(0);
  await setDay(page, 4);
  const before = await Promise.all(
    [walletKey, clockKey, travelKey].map((key) => stored(page, key)),
  );
  await expect(card).toHaveCount(0);
  await tryBoard();
  await expect(card).toContainText("我房间的浴室没有热水。");
  await expect(card).toContainText(
    "Phòng tắm trong phòng tôi không có nước nóng.",
  );
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await card.getByRole("button", { name: "Đã đọc lời nhắn" }).click();
  await expect(card).toHaveCount(0);
  expect(await stored(page, noteKey)).toBe('{"version":1,"read":true}');
  await page.reload();
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-scene",
    "hotel",
  );
  await tryBoard();
  await expect(hint).toBeVisible();
  await expect(card).toHaveCount(0);
  expect(
    await Promise.all(
      [walletKey, clockKey, travelKey].map((key) => stored(page, key)),
    ),
  ).toEqual(before);
});

test("a later day without paid training does not open a note", async ({
  page,
  isMobile,
}) => {
  await seed(page, false);
  await setDay(page, 5);
  await tapAt(page, isMobile, board, hotelFixtureHeight(board.id) + 8);
  await expect(
    page.getByRole("status").filter({ hasText: "Bảng hỗ trợ" }),
  ).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Lời nhắn của Vương Lệ" }),
  ).toHaveCount(0);
  expect(await stored(page, noteKey)).toBeNull();
});
