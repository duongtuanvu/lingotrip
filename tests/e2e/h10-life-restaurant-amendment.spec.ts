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
const amendmentOffer = "Nhận yêu cầu đổi món";
const closePanel = "Đóng bảng ca nhà hàng";

async function seedCompletedOrder(page: Page) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(
    ({ careerKey, travelKey, personalKey, clockKey }) => {
      const seed = (key: string, value: unknown) => {
        if (localStorage.getItem(key) === null)
          localStorage.setItem(key, JSON.stringify(value));
      };
      seed("lingotrip:life:character:v1:china", {
        version: 1,
        revision: 1,
        character: {
          name: "An Nhiên",
          look: "traveler-male",
          destination: "china",
          role: "restaurant",
          beginning: "settling",
          goal: "career",
        },
      });
      seed("lingotrip:life:walk:v1:china", {
        version: 1,
        walk: { world: "restaurant", position: { x: 8.1, y: 3.2 } },
      });
      seed(clockKey, {
        version: 1,
        destination: "china",
        clock: { version: 1, elapsedMinutes: 8 * 60 },
      });
      seed(careerKey, { version: 1, day: 1, stage: "handed-over" });
      seed(personalKey, {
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
      });
      seed(travelKey, "travel-not-touched");
    },
    { careerKey, travelKey, personalKey, clockKey },
  );
  await page.goto("/?life=walk&destination=china");
}
async function ready(page: Page) {
  const canvas = stage(page).locator("canvas");
  await expect(canvas).toBeAttached({ timeout: 15000 });
  await canvas.scrollIntoViewIfNeeded();
  await expect(canvas).toHaveAttribute("data-scene", "restaurant", {
    timeout: 15000,
  });
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
}
const stored = (page: Page, key: string) =>
  page.evaluate((k) => localStorage.getItem(k), key);
const progress = (page: Page) =>
  page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), careerKey);

test("Cao Giai unlocks the next-day amendment, replaces the old order and hands off only once", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(85000);
  await seedCompletedOrder(page);
  await ready(page);
  const work = panel(page);
  const offer = work.getByRole("button", { name: amendmentOffer, exact: true });
  const close = work.getByRole("button", { name: closePanel, exact: true });
  const manager = () =>
    tap(page, isMobile, spot(restaurantWorkTargets.manager), 34);
  const orderCard = () =>
    tap(page, isMobile, spot(restaurantWorkTargets.orderCard), 38);
  const kitchen = () =>
    tap(page, isMobile, spot(restaurantWorkTargets.pass), 23);

  await manager();
  await expect(work).toContainText("Cao Giai");
  await expect(offer).toHaveCount(0);
  expect(await progress(page)).toEqual({
    version: 1,
    day: 1,
    stage: "handed-over",
  });
  await page.evaluate(
    (k) =>
      localStorage.setItem(
        k,
        JSON.stringify({
          version: 1,
          destination: "china",
          clock: { version: 1, elapsedMinutes: 1440 + 8 * 60 },
        }),
      ),
    clockKey,
  );
  await page.reload();
  await ready(page);
  const personalBefore = await stored(page, personalKey);
  const travelBefore = await stored(page, travelKey);
  const clockBefore = await stored(page, clockKey);
  expect(JSON.parse(personalBefore!).inventory.fen).toBe(800);

  await manager();
  await offer.click();
  await expect(work).toContainText("Bàn giới thiệu món đạm");
  expect(await progress(page)).toEqual({
    version: 1,
    day: 2,
    stage: "amendment-received",
  });
  await close.click();
  await walk(page, isMobile, [
    { x: 7.05, y: 3.43 },
    { x: 5.15, y: 2.2 },
  ]);
  await orderCard();

  await expect(work).toContainText(
    "Món ban đầu: 1 bát mì trứng cà chua, cho ít ớt.",
  );
  await expect(work).toContainText("Yêu cầu mới:");
  await expect(work).toContainText("不好意思，我想换成两碗牛肉面，不要放葱。");
  await work
    .getByRole("button", { name: "1 bát mì trứng cà chua", exact: true })
    .click();
  await expect(work.getByRole("status")).toContainText("Tên món chưa đúng");
  expect((await progress(page)).stage).toBe("amendment-received");
  await work.getByRole("button", { name: "1 bát mì bò", exact: true }).click();
  await expect(work.getByRole("status")).toContainText("Số bát chưa đúng");
  await work.getByRole("button", { name: "2 bát mì bò", exact: true }).click();
  await work.getByRole("button", { name: "Cho ít ớt", exact: true }).click();
  await expect(work.getByRole("status")).toContainText("Ghi chú chưa đúng");
  expect((await progress(page)).stage).toBe("amendment-counted");
  await work
    .getByRole("button", { name: "Không cho hành lá", exact: true })
    .click();
  await expect(work).toContainText("Hãy tới Quầy nhận món");
  expect((await progress(page)).stage).toBe("amendment-confirmed");

  await page.reload();
  await ready(page);
  await walk(page, isMobile, [
    { x: 5.15, y: 2.2 },
    { x: 5.5, y: 5.75 },
    { x: 4.3, y: 6.1 },
    { x: 2.9, y: 6.4 },
  ]);
  await kitchen();
  await expect(work).toContainText(
    "Hủy món trên phiếu cũ: 1 bát mì trứng cà chua, cho ít ớt.",
  );
  await expect(work).toContainText(
    "Chuyển cho bếp: 2 bát mì bò, không cho hành lá.",
  );
  const handoff = work.getByRole("button", {
    name: "Bàn giao phiếu đã sửa",
    exact: true,
  });
  await handoff.click();
  await expect(work).toContainText(
    "Bếp đã nhận phiếu đã sửa: 2 bát mì bò, không cho hành lá.",
  );
  await expect(handoff).toHaveCount(0);
  const final = await stored(page, careerKey);
  expect(JSON.parse(final!)).toEqual({
    version: 1,
    day: 2,
    stage: "amendment-handed-over",
  });
  await close.click();
  await kitchen();
  await expect(work).toContainText("Bếp đã nhận phiếu đã sửa");
  await expect(handoff).toHaveCount(0);
  expect(await stored(page, careerKey)).toBe(final);
  expect(await stored(page, personalKey)).toBe(personalBefore);
  expect(await stored(page, travelKey)).toBe(travelBefore);
  expect(await stored(page, clockKey)).toBe(clockBefore);
});
