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
const booking = (page: Page) =>
  page.getByRole("dialog", { name: "Đặt phòng tại khách sạn" });
const rest = (page: Page) =>
  page.getByRole("dialog", { name: "Nghỉ tại khách sạn" });
const stage = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
const wallet = (page: Page) => page.getByRole("region", { name: "Ví Life" });
const clock = (page: Page) => page.getByLabel("Thời gian trong game");
async function seed(page: Page, fen: number, room = false) {
  await page.addInitScript(
    ({ fen, room, walletKey, travelKey }) => {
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
              world: room ? "hotel-guest-room" : "hotel",
              position: room ? { x: 4.8, y: 2.8 } : { x: 3.7, y: 4 },
            },
          }),
        );
      if (!localStorage.getItem(walletKey))
        localStorage.setItem(
          walletKey,
          JSON.stringify({
            version: 1,
            destination: "china",
            inventory: {
              version: 1,
              journey: "beijing",
              openingFen: 0,
              fen,
              applied: ["life-wage-test"],
              lines: [],
              wallet: [{ id: "life-wage-test", deltaFen: fen, afterFen: fen }],
            },
          }),
        );
      if (!localStorage.getItem(travelKey))
        localStorage.setItem(travelKey, "untouched");
    },
    { fen, room, walletKey, travelKey },
  );
  await page.goto("/?life=walk&destination=china");
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-scene",
    room ? "hotel-guest-room" : "hotel",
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

test("a paid temporary stay persists and resting at the actual bed does not charge again", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(55000);
  await seed(page, 800);
  const before = await stored(page, walletKey);
  await tapAt(page, isMobile, desk, hotelFixtureHeight("front-desk") + 40);
  await expect(booking(page)).toBeVisible();
  await expect(booking(page)).toContainText("5 CNY trong game");
  expect(await stored(page, walletKey)).toBe(before);
  const confirm = booking(page).getByRole("button", { name: "Đặt 1 đêm" });
  if (isMobile) await confirm.tap();
  else await confirm.click();
  await expect(booking(page)).toContainText("12:00 ngày 2");
  await booking(page).getByRole("button", { name: "Đóng" }).click();
  await expect(
    wallet(page).getByRole("status", { name: "Số dư ví Life" }),
  ).toHaveText("3,00 CNY");
  const paid = await stored(page, walletKey);
  expect(JSON.parse(paid ?? "{}").inventory.wallet).toHaveLength(2);
  await tapAt(page, isMobile, { x: 0.23, y: 0.7 }, 35);
  await expect(stage(page)).toHaveAttribute("data-world", "hotel-guest-room", {
    timeout: 14000,
  });
  await walkTo(page, isMobile, { x: 4.8, y: 4.65 });
  await walkTo(page, isMobile, { x: 4.8, y: 2.8 });
  await tapAt(page, isMobile, { x: 1.7, y: 2.1 }, 24);
  await expect(rest(page)).toBeVisible();
  const sleep = rest(page).getByRole("button", { name: "Nghỉ qua đêm" });
  await sleep.click();
  await expect(rest(page)).toContainText("08:00 ngày 2");
  expect(await stored(page, walletKey)).toBe(paid);
  await rest(page).getByRole("button", { name: "Đóng" }).click();
  await expect(clock(page)).toHaveText(/Ngày 2.*08:00/);
  await page.reload();
  await expect(clock(page)).toHaveText(/Ngày 2.*08:00/);
  expect(await stored(page, walletKey)).toBe(paid);
  expect(await stored(page, travelKey)).toBe("untouched");
});

test("without a booked stay the real bed does not change time or money", async ({
  page,
  isMobile,
}) => {
  await seed(page, 300, true);
  const before = await stored(page, walletKey);
  await tapAt(page, isMobile, { x: 1.7, y: 2.1 }, 24);
  await expect(rest(page)).toContainText("cần có lượt đặt phòng còn hiệu lực");
  await expect(
    rest(page).getByRole("button", { name: "Nghỉ qua đêm" }),
  ).toHaveCount(0);
  expect(await stored(page, clockKey)).toBeNull();
  expect(await stored(page, walletKey)).toBe(before);
});

test("seven nights quote the exact expiry and charge once only after confirmation", async ({
  page,
  isMobile,
}) => {
  await seed(page, 3400);
  const before = await stored(page, walletKey);
  await tapAt(page, isMobile, desk, hotelFixtureHeight("front-desk") + 40);
  await booking(page)
    .getByRole("button", { name: "7 đêm", exact: true })
    .click();
  await expect(booking(page)).toContainText("7 đêm giá 28 CNY");
  await expect(booking(page)).toContainText("12:00 ngày 8");
  expect(await stored(page, walletKey)).toBe(before);
  await booking(page).getByRole("button", { name: "Đặt 7 đêm" }).click();
  await expect(booking(page)).toContainText("12:00 ngày 8");
  await booking(page).getByRole("button", { name: "Đóng" }).click();
  await expect(
    wallet(page).getByRole("status", { name: "Số dư ví Life" }),
  ).toHaveText("6,00 CNY");
  const paid = await stored(page, walletKey);
  expect(JSON.parse(paid ?? "{}").inventory.wallet.at(-1).deltaFen).toBe(-2800);
  await page.reload();
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-scene",
    "hotel",
  );
  await tapAt(page, isMobile, desk, hotelFixtureHeight("front-desk") + 40);
  await expect(booking(page)).toContainText("12:00 ngày 8");
  await expect(
    booking(page).getByRole("button", { name: "Đặt 7 đêm" }),
  ).toHaveCount(0);
  expect(await stored(page, walletKey)).toBe(paid);
  expect(await stored(page, travelKey)).toBe("untouched");
});
