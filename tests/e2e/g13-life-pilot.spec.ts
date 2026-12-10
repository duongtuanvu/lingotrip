import { expect, test, type Page } from "@playwright/test";
import {
  hotelFixtureHeight,
  hotelInterior,
} from "../../apps/web/src/hotel-interior.ts";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { worldById } from "../../packages/core/content.ts";
import type { Point } from "../../packages/core/world.ts";

const walletKey = "lingotrip:life:wallet:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const booking = (page: Page) =>
  page.getByRole("dialog", { name: "Đặt một đêm tại khách sạn" });
const rest = (page: Page) =>
  page.getByRole("dialog", { name: "Nghỉ tại khách sạn" });
const stage = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
const wallet = (page: Page) => page.getByRole("region", { name: "Ví Life" });
const clock = (page: Page) => page.getByLabel("Thời gian trong game");
async function seed(page: Page) {
  await page.addInitScript((travelKey) => {
    const character = "lingotrip:life:character:v1:china";
    const walk = "lingotrip:life:walk:v1:china";
    if (!localStorage.getItem(character))
      localStorage.setItem(
        character,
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
    if (!localStorage.getItem(walk))
      localStorage.setItem(
        walk,
        JSON.stringify({
          version: 1,
          walk: { world: "hotel", position: { x: 3.7, y: 4 } },
        }),
      );
    if (!localStorage.getItem(travelKey))
      localStorage.setItem(travelKey, "untouched");
  }, travelKey);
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
async function walkTo(page: Page, mobile: boolean, at: Point) {
  await tapAt(page, mobile, at);
  await expect
    .poll(
      async () => {
        const [x, y] = (await stage(page).getAttribute("data-position"))!
          .split(",")
          .map(Number);
        return Math.hypot(x - at.x, y - at.y);
      },
      { timeout: 9000 },
    )
    .toBeLessThan(0.2);
}
const stored = (page: Page, key: string) =>
  page.evaluate((k) => localStorage.getItem(k), key);
const desk = hotelInterior(worldById.get("hotel")!).entities.find(
  (e) => e.id === "front-desk",
)!;

const lobby = hotelInterior(worldById.get("hotel")!);
const npc = lobby.entities.find((entity) => entity.id === "wang")!;
const board = lobby.entities.find((entity) => entity.id === "room-assistance")!;

test("an actual Life shift funds a stay and unlocks tomorrow's message", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(100000);
  await seed(page);
  await expect(clock(page)).toHaveText(/Ngày 1.*08:00/);
  await wallet(page).getByRole("button", { name: "Mở ví Life" }).click();
  await expect(
    wallet(page).getByRole("status", { name: "Số dư ví Life" }),
  ).toHaveText("0,00 CNY");
  await page.getByRole("button", { name: "Chờ đến ca làm tiếp theo" }).click();
  await expect(clock(page)).toHaveText(/Ngày 3.*14:00/);

  await tapAt(page, isMobile, npc, hotelFixtureHeight(npc.id) + 8);
  const training = page.getByRole("dialog", { name: "Thực hành với Vương Lệ" });
  await training.getByRole("button", { name: "Nhận ca thực hành" }).click();
  await training.getByRole("button", { name: "Bắt đầu hội thoại" }).click();
  await training.getByRole("button", { name: /tôi đã đặt một phòng/ }).click();
  await training
    .getByRole("button", { name: /tra thông tin đặt phòng theo tên của tôi/ })
    .click();
  await training
    .getByRole("button", { name: "Nhận tiền công", exact: true })
    .click();
  await expect(training).toContainText(/Đã nhận 8,00\sCNY/);
  await training.getByRole("button", { name: "Đóng", exact: true }).click();

  await tapAt(page, isMobile, desk, hotelFixtureHeight("front-desk") + 40);
  await booking(page).getByRole("button", { name: "Đặt 1 đêm" }).click();
  await expect(booking(page)).toContainText("12:00 ngày 4");
  await booking(page).getByRole("button", { name: "Đóng" }).click();
  await expect(
    wallet(page).getByRole("status", { name: "Số dư ví Life" }),
  ).toHaveText("3,00 CNY");
  const paid = await stored(page, walletKey);
  expect(
    JSON.parse(paid ?? "{}").inventory.wallet.map(
      ({ deltaFen }: { deltaFen: number }) => deltaFen,
    ),
  ).toEqual([800, -500]);

  await tapAt(page, isMobile, { x: 0.23, y: 0.7 }, 35);
  await expect(stage(page)).toHaveAttribute("data-world", "hotel-guest-room");
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-scene",
    "hotel-guest-room",
  );
  await walkTo(page, isMobile, { x: 4.8, y: 4.65 });
  await walkTo(page, isMobile, { x: 4.8, y: 2.8 });
  await tapAt(page, isMobile, { x: 1.7, y: 2.1 }, 24);
  await rest(page).getByRole("button", { name: "Nghỉ qua đêm" }).click();
  await expect(rest(page)).toContainText("08:00 ngày 4");
  await rest(page).getByRole("button", { name: "Đóng" }).click();
  await page.reload();
  await expect(clock(page)).toHaveText(/Ngày 4.*08:00/);
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-scene",
    "hotel-guest-room",
  );
  await walkTo(page, isMobile, { x: 4.8, y: 4.65 });
  await walkTo(page, isMobile, { x: 4.8, y: 6.6 });
  await tapAt(page, isMobile, { x: 4.8, y: 8.05 }, 30);
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-scene",
    "hotel",
  );
  await walkTo(page, isMobile, { x: 4.15, y: 2.3 });
  await walkTo(page, isMobile, { x: 7.1, y: 3.43 });
  await walkTo(page, isMobile, { x: 8.85, y: 3.43 });
  await tapAt(page, isMobile, board, hotelFixtureHeight(board.id) + 8);
  const note = page.getByRole("region", { name: "Lời nhắn của Vương Lệ" });
  await expect(note).toContainText("我房间的浴室没有热水。");
  await note.getByRole("button", { name: "Đã đọc lời nhắn" }).click();
  await expect(note).toHaveCount(0);
  await page.reload();
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-scene",
    "hotel",
  );
  await tapAt(page, isMobile, board, hotelFixtureHeight(board.id) + 8);
  await expect(
    page.getByRole("status").filter({ hasText: "Bảng hỗ trợ" }),
  ).toBeVisible();
  await expect(note).toHaveCount(0);
  expect(await stored(page, walletKey)).toBe(paid);
  expect(await stored(page, travelKey)).toBe("untouched");
});
