import { expect, test, type Page } from "@playwright/test";
import { restaurantInterior } from "../../apps/web/src/restaurant-interior.ts";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { worldById } from "../../packages/core/content.ts";
import { restaurantWorkTargets } from "../../packages/core/life-restaurant-work.ts";
import type { Point } from "../../packages/core/world.ts";
import { clearWordCard } from "./helpers/life-object.ts";

const shop = restaurantInterior(worldById.get("restaurant")!);
const spot = (id: string) => shop.entities.find((e) => e.id === id)!;
const stage = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
const panel = (page: Page) =>
  page.getByRole("region", { name: "Ca làm tại nhà hàng" });
const personalKey = "lingotrip:life:wallet:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const careerKey = "lingotrip:life:career:restaurant:v1:china";
async function tap(page: Page, mobile: boolean, p: Point, raise = 0) {
  const canvas = stage(page).locator("canvas");
  await canvas.scrollIntoViewIfNeeded();
  await expect(canvas).toHaveAttribute("data-camera-zoom", /\d/);
  const b = (await canvas.boundingBox())!;
  const cam = await canvas.evaluate((el) => ({
    x: Number(el.dataset.cameraX),
    y: Number(el.dataset.cameraY),
    z: Number(el.dataset.cameraZoom),
  }));
  const projected = layerProject(p);
  const x = b.x + b.width / 2 + (projected.x - cam.x) * cam.z;
  const y = b.y + b.height / 2 + (projected.y - raise - cam.y) * cam.z;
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
async function walk(page: Page, mobile: boolean, points: readonly Point[]) {
  for (const point of points) {
    await tap(page, mobile, point);
    await expect(
      stage(page),
      `Expected restaurant at waypoint ${point.x},${point.y}`,
    ).toHaveAttribute("data-world", "restaurant");
    await expect
      .poll(
        async () => {
          const [x, y] = (await stage(page).getAttribute("data-position"))!
            .split(",")
            .map(Number);
          return Math.hypot(x - point.x, y - point.y);
        },
        { timeout: 9000 },
      )
      .toBeLessThan(0.24);
  }
}

const clockKey = "lingotrip:life:clock:v1:china";
const profileKey = "lingotrip:life:character:v1:china";
const protectedKeys = [
  personalKey,
  travelKey,
  profileKey,
  "lingotrip:life:career:retail:v1:china",
];
const cardWaypoints = [
  { x: 7.05, y: 3.43 },
  { x: 5.15, y: 2.2 },
];
const kitchenWaypoints = [
  { x: 5.5, y: 5.75 },
  { x: 4.3, y: 6.1 },
  { x: 2.9, y: 6.4 },
];
const managerWaypoints = [
  { x: 4.3, y: 6.1 },
  { x: 5.5, y: 5.75 },
  { x: 6.4, y: 6.4 },
  { x: 7.05, y: 3.43 },
  { x: 8.1, y: 3.2 },
];
const seedMinute = 11 * 60 + 45;
const nextMinute = 1440 + 8 * 60;

test("restaurant worker earns a first handoff and returns next shift for a real amendment", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(180_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  // Role is created via Studio. The only fixture is an active late-morning
  // clock and an unrelated Travel sentinel; no career state is installed.
  await page.addInitScript(
    ({ clockKey, seedMinute, travelKey }) => {
      if (localStorage.getItem(clockKey) === null)
        localStorage.setItem(
          clockKey,
          JSON.stringify({
            version: 1,
            destination: "china",
            clock: { version: 1, elapsedMinutes: seedMinute },
          }),
        );
      if (localStorage.getItem(travelKey) === null)
        localStorage.setItem(travelKey, "h22-restaurant-travel-sentinel");
    },
    { clockKey, seedMinute, travelKey },
  );
  await page.goto("/?life=create&destination=china");
  const studio = page.getByRole("region", { name: "Tạo nhân vật" });
  await studio.getByLabel("Tên hiển thị").fill("An Nhiên");
  await studio.getByLabel("Nghề nghiệp").selectOption("restaurant");
  await studio.getByLabel("Hoàn cảnh khởi đầu").selectOption("settling");
  await studio.getByRole("button", { name: "Lưu nhân vật mới" }).click();
  await studio
    .getByRole("link", { name: "Đi thử với nhân vật đã lưu" })
    .click();
  const canvas = stage(page).locator("canvas");
  const ready = async () => {
    await expect(canvas).toHaveAttribute("data-scene", "restaurant", {
      timeout: 15000,
    });
    await expect(canvas).toHaveAttribute("data-renderer", "layered");
  };
  await ready();
  const preserved = () =>
    page.evaluate(
      (keys) => keys.map((key) => localStorage.getItem(key)),
      protectedKeys,
    );
  const original = await preserved();
  const progress = () =>
    page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key) ?? "null"),
      careerKey,
    );
  const minute = () =>
    page.evaluate(
      (key) =>
        JSON.parse(localStorage.getItem(key) ?? "null")?.clock?.elapsedMinutes,
      clockKey,
    );
  const saved = (day: number, stage: string) =>
    expect.poll(progress).toEqual({ version: 1, day, stage });

  const work = panel(page);
  const button = (name: string) =>
    work.getByRole("button", { name, exact: true });
  const close = () => button("Đóng bảng ca nhà hàng").click();
  const manager = () =>
    tap(page, isMobile, spot(restaurantWorkTargets.manager), 34);
  const card = () =>
    tap(page, isMobile, spot(restaurantWorkTargets.orderCard), 38);
  const kitchen = () =>
    tap(page, isMobile, spot(restaurantWorkTargets.pass), 23);

  expect(await progress()).toBeNull();
  await walk(page, isMobile, managerWaypoints.slice(2));
  await manager();
  await expect(button("Nhận yêu cầu đổi món")).toHaveCount(0);
  await button("Nhận phiếu gọi món").click();
  await saved(1, "received");
  await close();
  await walk(page, isMobile, cardWaypoints);
  await card();
  await expect(work).toContainText("我要两碗西红柿鸡蛋面，不要放葱。");
  await button("Ghi 2 bát mì bò").click();
  await expect(work.getByRole("status")).toContainText("Tên món chưa đúng");
  await saved(1, "received");
  await button("Ghi 2 bát mì trứng cà chua").click();
  await button("Ghi chú: không cho hành lá").click();
  await saved(1, "confirmed");
  await close();
  await walk(page, isMobile, [cardWaypoints[1], ...kitchenWaypoints]);
  await kitchen();
  await button("Bàn giao phiếu cho bếp").click();
  await saved(1, "handed-over");
  await expect(button("Bàn giao phiếu cho bếp")).toHaveCount(0);
  await close();

  await walk(page, isMobile, managerWaypoints);
  await manager();
  await expect(work).toContainText(
    "Bạn đã hoàn thành việc ghi món trong ca này.",
  );
  await expect(button("Nhận yêu cầu đổi món")).toHaveCount(0);
  await close();

  // Quick-wait-to-shift currently applies only to hospitality. Exercise the
  // normal time button throughout instead of fabricating an H09 prerequisite
  // or modifying the game clock underneath the UI.
  const wait = page.getByRole("button", { name: "Chờ 15 phút", exact: true });
  for (let tick = seedMinute + 15; tick <= nextMinute; tick += 15) {
    await wait.click();
    await expect.poll(minute).toBe(tick);
  }
  await expect(page.getByLabel("Thời gian trong game")).toContainText("Ngày 2");
  await saved(1, "handed-over");

  await manager();
  await button("Nhận yêu cầu đổi món").click();
  await saved(2, "amendment-received");
  await close();
  await walk(page, isMobile, cardWaypoints);
  await card();
  await expect(work).toContainText(
    "Món ban đầu: 1 bát mì trứng cà chua, cho ít ớt.",
  );
  await expect(work).toContainText("不好意思，我想换成两碗牛肉面，不要放葱。");
  await button("1 bát mì bò").click();
  await expect(work.getByRole("status")).toContainText("Số bát chưa đúng");
  await saved(2, "amendment-received");
  await button("2 bát mì bò").click();
  await button("Cho ít ớt").click();
  await expect(work.getByRole("status")).toContainText("Ghi chú chưa đúng");
  await saved(2, "amendment-counted");
  await button("Không cho hành lá").click();
  await saved(2, "amendment-confirmed");
  await page.reload();
  await ready();
  await saved(2, "amendment-confirmed");
  await walk(page, isMobile, [cardWaypoints[1], ...kitchenWaypoints]);
  await kitchen();
  await expect(work).toContainText(
    "Hủy món trên phiếu cũ: 1 bát mì trứng cà chua, cho ít ớt.",
  );
  await expect(work).toContainText(
    "Chuyển cho bếp: 2 bát mì bò, không cho hành lá.",
  );
  await button("Bàn giao phiếu đã sửa").click();
  await saved(2, "amendment-handed-over");
  await close();
  await kitchen();
  await expect(work).toContainText(
    "Bếp đã nhận phiếu đã sửa: 2 bát mì bò, không cho hành lá.",
  );
  await expect(button("Bàn giao phiếu đã sửa")).toHaveCount(0);
  await saved(2, "amendment-handed-over");
  expect(await preserved()).toEqual(original);
  expect(await minute()).toBe(nextMinute);
});
