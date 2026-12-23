import { expect, test, type Page } from "@playwright/test";
import { worldById } from "../../packages/core/content.ts";
import { fresh } from "../../packages/core/profile.ts";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { hutongLane } from "../../apps/web/src/hutong-lane.ts";

const view = (p: Page) => p.getByRole("region", { name: "Thế giới trò chơi" });
const map = hutongLane(worldById.get("hutong")!);
const entity = (id: string) => map.entities.find((e) => e.id === id)!;
async function seed(page: Page, position: { x: number; y: number }) {
  const profile = { ...fresh("hutong"), position, name: "An Nhiên" };
  profile.settings.reducedMotion = true;
  await page.addInitScript((p) => {
    if (!localStorage.getItem("lingotrip:profile:v1"))
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(p));
  }, profile);
}
async function tap(
  page: Page,
  mobile: boolean,
  point: { x: number; y: number },
  offset = { x: 0, y: 0 },
) {
  const canvas = view(page).locator("canvas");
  await canvas.scrollIntoViewIfNeeded();
  const b = (await canvas.boundingBox())!,
    p = layerProject(point);
  const [cx, cy, z] = await Promise.all(
    ["x", "y", "zoom"].map(async (a) =>
      Number(await canvas.getAttribute("data-camera-" + a)),
    ),
  );
  const x = b.x + b.width / 2 + (p.x + offset.x - cx) * z,
    y = b.y + b.height / 2 + (p.y + offset.y - cy) * z;
  expect(x).toBeGreaterThan(b.x);
  expect(x).toBeLessThan(b.x + b.width);
  expect(y).toBeGreaterThan(b.y);
  expect(y).toBeLessThan(b.y + b.height);
  if (mobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}
test("Cartoon Hutong resident and doorbell are physical targets; the lane saves both world axes", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(55_000);
  await seed(page, { x: 5.3, y: 5.85 });
  await page.goto("/?mode=travel&view=classic&visual-style=cartoon");
  const canvas = view(page).locator("canvas");
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await expect(canvas).toHaveAttribute("data-hutong-art", "cartoon");
  const out = process.env.LINGOTRIP_HUTONG_CARTOON_EVIDENCE;
  if (out)
    await page.screenshot({
      path: `${out}/${isMobile ? "375" : "desktop"}-hutong-lane.jpg`,
      type: "jpeg",
      quality: 80,
    });
  await tap(page, isMobile, entity("house-number"), { x: 4, y: -22 });
  await expect(
    page.getByRole("dialog", { name: "Bảng số nhà và chuông cửa" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Đóng", exact: true }).click();
  await tap(page, isMobile, entity("chen"), { x: 0, y: -29 });
  await expect(page.getByRole("dialog")).toContainText("Trần Tú");
  await page.getByRole("button", { name: "Tiếp tục chuyến đi" }).click();
  const waypoint = { x: 5.95, y: 6.85 };
  await tap(page, isMobile, waypoint);
  await expect
    .poll(
      async () => {
        const [x, y] = (await view(page).getAttribute("data-position"))!
          .split(",")
          .map(Number);
        return Math.hypot(x - waypoint.x, y - waypoint.y);
      },
      { timeout: 8500 },
    )
    .toBeLessThan(0.19);
  await page.reload();
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await expect(canvas).toHaveAttribute("data-hutong-art", "cartoon");
  await expect
    .poll(async () => {
      const [x, y] = (await view(page).getAttribute("data-position"))!
        .split(",")
        .map(Number);
      return Math.hypot(x - waypoint.x, y - waypoint.y);
    })
    .toBeLessThan(0.19);
  await page.goto(
    "/?mode=travel&view=classic&hutong=legacy&visual-style=cartoon",
  );
  await expect(canvas).toHaveAttribute("data-renderer", "perspective");
});
test("Cartoon Hutong enters and exits the existing restaurant through its physical doors", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(55_000);
  await seed(page, { x: 9.4, y: 5.06 });
  await page.goto("/?mode=travel&view=classic&visual-style=cartoon");
  const canvas = view(page).locator("canvas");
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await expect(canvas).toHaveAttribute("data-hutong-art", "cartoon");
  const out = process.env.LINGOTRIP_HUTONG_CARTOON_EVIDENCE;
  if (out)
    await page.screenshot({
      path: `${out}/${isMobile ? "375" : "desktop"}-hutong-restaurant.jpg`,
      type: "jpeg",
      quality: 80,
    });
  await tap(page, isMobile, entity("dine"), { x: 0, y: -17 });
  await expect(view(page)).toHaveAttribute("data-world", "restaurant");
  const restaurant = worldById.get("restaurant")!;
  const inside = (
    await import("../../apps/web/src/restaurant-interior.ts")
  ).restaurantInterior(restaurant);
  const exit = inside.entities.find((e) => e.id === "leave-food")!;
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await expect(canvas).not.toHaveAttribute("data-hutong-art", "cartoon");
  await tap(page, isMobile, exit, { x: 32, y: -7 });
  await expect(view(page)).toHaveAttribute("data-world", "hutong");
  await expect(view(page)).toHaveAttribute("data-position", "9.57,4.94");
});

test("Cartoon Hutong keeps a layered-only position offline and the legacy switch preserves the guest", async ({
  page,
}) => {
  test.setTimeout(55_000);
  await seed(page, { x: 2.75, y: 3.3 });
  await page.goto("/?mode=travel&view=classic&visual-style=cartoon");
  const stage = view(page),
    canvas = stage.locator("canvas"),
    guest = page.getByRole("button", { name: "Hồ sơ lữ khách" });
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await expect(canvas).toHaveAttribute("data-hutong-art", "cartoon");
  await expect(stage).toHaveAttribute("data-position", "2.75,3.30");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await expect(canvas).toHaveAttribute("data-hutong-art", "cartoon");
  await expect
    .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller))
    .toBe(true);
  await page.context().setOffline(true);
  await page.reload();
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await expect(canvas).toHaveAttribute("data-hutong-art", "cartoon");
  await expect(stage).toHaveAttribute("data-position", "2.75,3.30");
  await expect(guest).toContainText("An Nhiên");
  await page.context().setOffline(false);
  await page.goto(
    "/?mode=travel&view=classic&hutongArt=original&visual-style=cartoon",
  );
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await expect(canvas).not.toHaveAttribute("data-hutong-art", "cartoon");
  await expect(stage).toHaveAttribute("data-position", "2.75,3.30");
  await expect(guest).toContainText("An Nhiên");
  await page.goto(
    "/?mode=travel&view=classic&hutong=legacy&visual-style=cartoon",
  );
  await expect(canvas).toHaveAttribute("data-renderer", "perspective");
  await expect(stage).toHaveAttribute("data-world", "hutong");
  await expect(guest).toContainText("An Nhiên");
});
