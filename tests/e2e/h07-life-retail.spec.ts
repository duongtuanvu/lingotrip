import { expect, test, type Page } from "@playwright/test";
import { convenienceInterior } from "../../apps/web/src/convenience-interior.ts";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { worldById } from "../../packages/core/content.ts";
import { retailTargets } from "../../packages/core/life-retail.ts";
import type { Point } from "../../packages/core/world.ts";
import { clearWordCard } from "./helpers/life-object.ts";

const shop = convenienceInterior(worldById.get("convenience")!);
const spot = (id: string) => shop.entities.find((e) => e.id === id)!;
const stage = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
const panel = (page: Page) =>
  page.getByRole("region", { name: "Ca làm tại cửa hàng tiện lợi" });
const personalKey = "lingotrip:life:wallet:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const careerKey = "lingotrip:life:career:retail:v1:china";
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

test("retail can be selected in Beijing but not London", async ({ page }) => {
  await page.goto("/?life=create&destination=china");
  const form = page.getByRole("region", { name: "Tạo nhân vật" });
  await expect(
    form.getByLabel("Nghề nghiệp").locator('option[value="retail"]'),
  ).toHaveCount(1);
  await form.getByLabel("Nơi sinh sống").selectOption("uk");
  await expect(
    form.getByLabel("Nghề nghiệp").locator('option[value="retail"]'),
  ).toHaveCount(0);
});

test("a retail employee visits Kiều Tân, the shelf and checkout, without a personal purchase", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(85000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?life=create&destination=china");
  const studio = page.getByRole("region", { name: "Tạo nhân vật" });
  await studio.getByLabel("Tên hiển thị").fill("An");
  await studio.getByLabel("Nghề nghiệp").selectOption("retail");
  await studio.getByLabel("Hoàn cảnh khởi đầu").selectOption("settling");
  await studio.getByRole("button", { name: "Lưu nhân vật mới" }).click();
  await expect(studio.getByRole("status")).toHaveText(
    "Đã lưu nhân vật trên thiết bị này.",
  );
  await page.evaluate(
    (k) => localStorage.setItem(k, "not-a-Life-save"),
    travelKey,
  );
  await studio
    .getByRole("link", { name: "Đi thử với nhân vật đã lưu" })
    .click();
  const canvas = stage(page).locator("canvas");
  await expect(canvas).toHaveAttribute("data-scene", "convenience", {
    timeout: 15000,
  });
  const manager = spot(retailTargets.manager),
    shelf = spot(retailTargets.shelf),
    counter = spot(retailTargets.counter);
  await walk(page, isMobile, [
    { x: 7.8, y: 7.5 },
    { x: 9.9, y: 7.45 },
  ]);
  await tap(page, isMobile, manager, 34);
  await panel(page)
    .getByRole("button", { name: "Nhận yêu cầu của khách" })
    .click();
  await expect(panel(page)).toContainText("Hãy đến kệ đồ uống");
  await panel(page).getByRole("button", { name: "Đóng ca cửa hàng" }).click();
  await walk(page, isMobile, [
    { x: 7.8, y: 7.5 },
    { x: 5.45, y: 6.65 },
    { x: 5.45, y: 4.25 },
    { x: 5.45, y: 2.3 },
  ]);
  await tap(page, isMobile, shelf, 30);
  await expect(panel(page)).toContainText("我想要两瓶水。");
  await panel(page)
    .getByRole("button", { name: "Chuẩn bị 2 chai sữa" })
    .click();
  await expect(panel(page).getByRole("status")).toContainText("nhầm loại");
  await panel(page)
    .getByRole("button", { name: "Chuẩn bị 1 chai nước" })
    .click();
  await expect(panel(page).getByRole("status")).toContainText("nhầm số chai");
  await panel(page)
    .getByRole("button", { name: "Chuẩn bị 2 chai nước" })
    .click();
  await expect(panel(page)).toContainText("đã chuẩn bị 2 chai nước");
  await page.reload();
  await expect(canvas).toHaveAttribute("data-scene", "convenience", {
    timeout: 15000,
  });
  await walk(page, isMobile, [
    { x: 5.45, y: 2.3 },
    { x: 5.45, y: 4.25 },
    { x: 5.45, y: 6.65 },
    { x: 7.8, y: 7.5 },
  ]);
  await tap(page, isMobile, counter, 35);
  await panel(page)
    .getByRole("button", { name: "Bàn giao 2 chai nước tại quầy" })
    .click();
  await expect(panel(page)).toContainText(
    "Bạn đã hoàn thành yêu cầu của khách trong ca này.",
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
  expect(snap).toEqual(["handed-over", null, "not-a-Life-save"]);
});
