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

test("the restaurant role is selectable in Beijing, not London", async ({
  page,
}) => {
  await page.goto("/?life=create&destination=china");
  const form = page.getByRole("region", { name: "Tạo nhân vật" });
  await expect(
    form.getByLabel("Nghề nghiệp").locator('option[value="restaurant"]'),
  ).toHaveCount(1);
  await form.getByLabel("Nơi sinh sống").selectOption("uk");
  await expect(
    form.getByLabel("Nghề nghiệp").locator('option[value="restaurant"]'),
  ).toHaveCount(0);
});

test("Cao Giai's restaurant employee hands off the correct order without spending or changing personal inventory", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(85000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?life=create&destination=china");
  const studio = page.getByRole("region", { name: "Tạo nhân vật" });
  await studio.getByLabel("Tên hiển thị").fill("An");
  await studio.getByLabel("Nghề nghiệp").selectOption("restaurant");
  await studio.getByLabel("Hoàn cảnh khởi đầu").selectOption("settling");
  await studio.getByRole("button", { name: "Lưu nhân vật mới" }).click();
  await expect(studio.getByRole("status")).toHaveText(
    "Đã lưu nhân vật trên thiết bị này.",
  );
  await page.evaluate(
    (k) => localStorage.setItem(k, "travel-not-touched"),
    travelKey,
  );
  await studio
    .getByRole("link", { name: "Đi thử với nhân vật đã lưu" })
    .click();
  const canvas = stage(page).locator("canvas");
  await expect(canvas).toHaveAttribute("data-scene", "restaurant", {
    timeout: 15000,
  });
  await walk(page, isMobile, [
    { x: 6.4, y: 6.4 },
    { x: 7.05, y: 3.43 },
    { x: 8.1, y: 3.2 },
  ]);
  await tap(page, isMobile, spot(restaurantWorkTargets.manager), 34);
  await panel(page).getByRole("button", { name: "Nhận phiếu gọi món" }).click();
  await expect(panel(page)).toContainText("đọc phiếu của khách");
  await panel(page)
    .getByRole("button", { name: "Đóng bảng ca nhà hàng" })
    .click();
  await walk(page, isMobile, [
    { x: 7.05, y: 3.43 },
    { x: 5.15, y: 2.2 },
  ]);
  await tap(page, isMobile, spot(restaurantWorkTargets.orderCard), 38);
  await expect(panel(page)).toContainText("我要两碗西红柿鸡蛋面，不要放葱。");
  await panel(page).getByRole("button", { name: "Ghi 2 bát mì bò" }).click();
  await expect(panel(page).getByRole("status")).toContainText(
    "Tên món chưa đúng",
  );
  await panel(page)
    .getByRole("button", { name: "Ghi 1 bát mì trứng cà chua" })
    .click();
  await expect(panel(page).getByRole("status")).toContainText(
    "Số bát chưa đúng",
  );
  await panel(page)
    .getByRole("button", { name: "Ghi 2 bát mì trứng cà chua" })
    .click();
  await panel(page).getByRole("button", { name: "Ghi chú: cho ít ớt" }).click();
  await expect(panel(page).getByRole("status")).toContainText(
    "Ghi chú chưa đúng",
  );
  await panel(page)
    .getByRole("button", { name: "Ghi chú: không cho hành lá" })
    .click();
  await expect(panel(page)).toContainText("quầy nhận món để bàn giao");
  await page.reload();
  await expect(canvas).toHaveAttribute("data-scene", "restaurant", {
    timeout: 15000,
  });
  await walk(page, isMobile, [
    { x: 5.15, y: 2.2 },
    { x: 5.5, y: 5.75 },
    { x: 4.3, y: 6.1 },
    { x: 2.9, y: 6.4 },
  ]);
  await tap(page, isMobile, spot(restaurantWorkTargets.pass), 23);
  await expect(panel(page)).toContainText("Phiếu chờ bàn giao");
  await panel(page)
    .getByRole("button", { name: "Bàn giao phiếu cho bếp" })
    .click();
  await expect(panel(page)).toContainText(
    "Bạn đã hoàn thành việc ghi món trong ca này.",
  );
  await expect(
    panel(page).getByRole("button", { name: /Bàn giao/ }),
  ).toHaveCount(0);
  const snap = await page.evaluate(
    ([career, personal, travel]) => [
      JSON.parse(localStorage.getItem(career)!).stage,
      localStorage.getItem(personal),
      localStorage.getItem(travel),
    ],
    [careerKey, personalKey, travelKey],
  );
  expect(snap).toEqual(["handed-over", null, "travel-not-touched"]);
});
