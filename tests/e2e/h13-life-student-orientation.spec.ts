import { expect, test, type Page } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { tutorialCourtyard } from "../../apps/web/src/tutorial-courtyard.ts";
import { worldById } from "../../packages/core/content.ts";
import type { Point } from "../../packages/core/world.ts";

const yard = tutorialCourtyard(worldById.get("courtyard")!);
const target = (id: string) => yard.entities.find((e) => e.id === id)!;
const tour = "/?life=walk&destination=china";
const stage = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
const canvas = (page: Page) => stage(page).locator("canvas");
const routeKey = "lingotrip:life:walk:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const orientationKey = "lingotrip:life:career:v1:china:student-orientation";

async function tap(page: Page, mobile: boolean, point: Point, raise = 0) {
  const view = canvas(page);
  await view.scrollIntoViewIfNeeded();
  await expect(view).toHaveAttribute("data-camera-zoom", /\d/);
  const b = (await view.boundingBox())!;
  const camera = await view.evaluate((el) => ({
    x: Number(el.dataset.cameraX),
    y: Number(el.dataset.cameraY),
    z: Number(el.dataset.cameraZoom),
  }));
  const p = layerProject(point);
  const x = b.x + b.width / 2 + (p.x - camera.x) * camera.z;
  const y = b.y + b.height / 2 + (p.y - raise - camera.y) * camera.z;
  expect(
    await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.tagName,
      {
        x,
        y,
      },
    ),
  ).toBe("CANVAS");
  if (mobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

async function walk(page: Page, mobile: boolean, points: readonly Point[]) {
  for (const point of points) {
    await tap(page, mobile, point);
    await expect
      .poll(
        async () => {
          const [x, y] = (await stage(page).getAttribute("data-position"))!
            .split(",")
            .map(Number);
          return Math.hypot(point.x - x, point.y - y);
        },
        { timeout: 10000, message: `Walk to ${point.x},${point.y}` },
      )
      .toBeLessThan(0.24);
  }
}

test("the student follows the courtyard orientation and returns to the isolated regular Life save", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(110000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(
    ({ routeKey, travelKey }) => {
      const seed = (key: string, value: unknown) => {
        if (localStorage.getItem(key) === null)
          localStorage.setItem(key, JSON.stringify(value));
      };
      seed("lingotrip:life:character:v1:china", {
        version: 1,
        revision: 1,
        character: {
          destination: "china",
          name: "An",
          role: "student",
          goal: "friends",
          beginning: "settling",
          look: "traveler-male",
        },
      });
      seed("lingotrip:life:clock:v1:china", {
        version: 1,
        destination: "china",
        clock: { version: 1, elapsedMinutes: 540 },
      });
      seed(routeKey, {
        version: 1,
        walk: { world: "hotel", position: { x: 3.7, y: 4 } },
      });
      seed(travelKey, "Travel orientation sentinel");
    },
    { routeKey, travelKey },
  );
  const savedStores = () =>
    page.evaluate(
      (keys) => keys.map((key) => localStorage.getItem(key)),
      [routeKey, travelKey],
    );
  const ticket = () =>
    page.evaluate((key) => localStorage.getItem(key), orientationKey);
  const zone = page.getByRole("region", { name: "Điểm hẹn tân sinh viên" });
  const button = (name: string) =>
    zone.getByRole("button", { name, exact: true });
  const close = () => button("Đóng hướng dẫn").click();
  const lan = () => tap(page, isMobile, target("lan"), 34);

  await page.goto(tour);
  await expect(canvas(page)).toHaveAttribute("data-scene", "hotel", {
    timeout: 20000,
  });
  const saved = await savedStores();
  await page
    .getByRole("link", { name: "Đến điểm hẹn tân sinh viên", exact: true })
    .click();
  await expect(page).toHaveURL(new RegExp("student-orientation=1"));
  await expect(canvas(page)).toHaveAttribute("data-scene", "courtyard", {
    timeout: 20000,
  });
  await expect(canvas(page)).toHaveAttribute("data-renderer", "layered");
  expect(await ticket()).toBeNull();
  await lan();
  await button("Nhận hướng dẫn điểm danh").click();
  await close();
  await walk(page, isMobile, [
    { x: 5, y: 9.9 },
    { x: 3, y: 10.7 },
  ]);
  await tap(page, isMobile, target("meeting-notice"), 31);
  await button("Đọc biển điểm danh").click();
  await close();
  await walk(page, isMobile, [
    { x: 5.5, y: 11.3 },
    { x: 8, y: 11.3 },
  ]);
  await tap(page, isMobile, target("class-materials"), 21);
  await button("Nhận một bộ tài liệu").click();
  await expect(zone).toContainText("Em đã nhận một bộ tài liệu.");
  const withMaterials = await ticket();
  expect(withMaterials).not.toBeNull();
  expect(await savedStores()).toEqual(saved);
  await page.reload();
  await expect(canvas(page)).toHaveAttribute("data-scene", "courtyard", {
    timeout: 20000,
  });
  expect(await ticket()).toBe(withMaterials);
  await walk(page, isMobile, [
    { x: 8.5, y: 9.65 },
    { x: 6, y: 8.4 },
  ]);
  await lan();
  await button("11:00").click();
  await expect(zone).toContainText("Giờ tập trung là 10:00");
  expect(await ticket()).toBe(withMaterials);
  await button("10:00").click();
  await expect(zone).toContainText("Bạn đã điểm danh");
  const completed = await ticket();
  expect(completed).not.toEqual(withMaterials);
  await close();
  await lan();
  await expect(zone).toContainText("Bạn đã điểm danh");
  await expect(button("Nhận hướng dẫn điểm danh")).toHaveCount(0);
  await expect(button("10:00")).toHaveCount(0);
  expect(await ticket()).toBe(completed);
  expect(await savedStores()).toEqual(saved);
  await close();
  await page
    .getByRole("link", { name: "Về vị trí Life trước đó", exact: true })
    .click();
  await expect(page).toHaveURL(new RegExp("destination=china$"));
  await expect(canvas(page)).toHaveAttribute("data-scene", "hotel", {
    timeout: 20000,
  });
  await expect(stage(page)).toHaveAttribute("data-position", "3.70,4.00");
  expect(await savedStores()).toEqual(saved);
});
