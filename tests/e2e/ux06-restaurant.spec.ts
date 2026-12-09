import { expect, test } from "@playwright/test";
import {
  layerCamera,
  layerProject,
} from "../../apps/web/src/layered-market.ts";
import {
  surfaceCamera,
  surfaceProject,
  surfaceScale,
  worldSurface,
} from "../../apps/web/src/world-perspective.ts";
import { worldById } from "../../packages/core/content.ts";
import { fresh } from "../../packages/core/profile.ts";
import {
  restaurantInterior,
  restaurantThreshold,
} from "../../apps/web/src/restaurant-interior.ts";

test("restaurant preview enters and exits through painted door bodies and keeps the landing after reload", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(45_000);
  if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
  const hutong = worldById.get("hutong")!;
  const dining = worldById.get("restaurant")!;
  const initial = fresh("hutong");
  initial.settings.reducedMotion = true;
  initial.position = { x: 8.7, y: 7.95 };
  await page.addInitScript((value) => {
    if (!localStorage.getItem("lingotrip:profile:v1"))
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(value));
  }, initial);
  await page.goto("/?interior=restaurant");
  const scene = page.getByRole("region", { name: "Thế giới trò chơi" });
  const canvas = scene.locator("canvas");
  await expect(canvas).toHaveAttribute("data-renderer", "perspective");
  const box = (await canvas.boundingBox())!;
  const surface = worldSurface("hutong")!;
  const center = surfaceCamera(
    box.width,
    box.height,
    surface,
    surfaceProject(initial.position, hutong, surface).x,
  );
  const entry = surfaceProject(
    hutong.entities.find((e) => e.id === "dine")!,
    hutong,
    surface,
  );
  async function tap(x: number, y: number) {
    if (isMobile) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
  }
  // Drawn door leaf, not the floating portal badge.
  await tap(
    box.x + box.width / 2 + (entry.x - center.x - 13) * center.zoom,
    box.y +
      box.height / 2 +
      (entry.y - center.y - 48 * surfaceScale(entry.y, surface)) * center.zoom,
  );
  await expect(scene).toHaveAttribute("data-world", "restaurant");
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await expect(scene).toHaveAttribute("data-position", "5.25,8.75");
  const out = process.env.LINGOTRIP_INTERIOR_EVIDENCE;
  if (out)
    await page.screenshot({
      path: out + (isMobile ? "/375-interior.jpg" : "/desktop-interior.jpg"),
      type: "jpeg",
      quality: 72,
    });
  await page.reload();
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await expect(scene).toHaveAttribute("data-position", "5.25,8.75");
  const near = page.getByRole("button", { name: "Tương tác quanh đây" });
  await near.click();
  await page.getByRole("button", { name: "Thực đơn", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Thực đơn" })).toBeVisible();
  await page.getByRole("button", { name: "Đóng", exact: true }).click();
  const interiorBox = (await canvas.boundingBox())!;
  const cx = Number(await canvas.getAttribute("data-camera-x"));
  const cy = Number(await canvas.getAttribute("data-camera-y"));
  const zoom = layerCamera(
    dining,
    interiorBox,
    layerProject({ x: 5.25, y: 8.75 }),
  ).zoom;
  const previewDoor = restaurantInterior(dining).entities.find(
    (e) => e.id === "leave-food",
  )!;
  expect(previewDoor.y).toBe(restaurantThreshold.y);
  const exit = layerProject(previewDoor);
  await tap(
    interiorBox.x + interiorBox.width / 2 + (exit.x - cx + 32) * zoom,
    interiorBox.y + interiorBox.height / 2 + (exit.y - cy - 7) * zoom,
  );
  await expect(scene).toHaveAttribute("data-world", "hutong");
  await expect(canvas).toHaveAttribute("data-renderer", "perspective");
  await expect(scene).toHaveAttribute("data-position", "9.00,7.90");
  await page.reload();
  await expect(scene).toHaveAttribute("data-position", "9.00,7.90");
});
