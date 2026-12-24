import { expect, test } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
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

for (const pilot of [false, true]) {
  test(`restaurant enters and exits through painted door bodies and keeps the landing after reload${pilot ? " [Style B]" : " [original]"}`, async ({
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
    await page.goto(
      pilot
        ? "/?hutong=legacy&visual-pilot=restaurant-b"
        : "/?hutong=legacy&visual-style=classic",
    );
    const scene = page.getByRole("region", { name: "Thế giới trò chơi" });
    const canvas = scene.locator("canvas");
    await expect(canvas).toHaveAttribute("data-renderer", "perspective");
    expect(await canvas.getAttribute("data-visual-pilot")).toBeNull();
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
        (entry.y - center.y - 48 * surfaceScale(entry.y, surface)) *
          center.zoom,
    );
    await expect(scene).toHaveAttribute("data-world", "restaurant");
    await expect(canvas).toHaveAttribute("data-renderer", "layered");
    await expect(scene).toHaveAttribute("data-position", "5.25,8.75");
    if (pilot)
      await expect(canvas).toHaveAttribute("data-visual-pilot", "restaurant-b");
    else expect(await canvas.getAttribute("data-visual-pilot")).toBeNull();
    const out = process.env.LINGOTRIP_INTERIOR_EVIDENCE;
    if (out)
      await page.screenshot({
        path:
          out +
          (isMobile
            ? `/375-interior-${pilot ? "b" : "original"}.jpg`
            : `/desktop-interior-${pilot ? "b" : "original"}.jpg`),
        type: "jpeg",
        quality: 72,
      });
    await page.reload();
    await expect(canvas).toHaveAttribute("data-renderer", "layered");
    await expect(scene).toHaveAttribute("data-position", "5.25,8.75");
    if (pilot)
      await expect(canvas).toHaveAttribute("data-visual-pilot", "restaurant-b");
    else expect(await canvas.getAttribute("data-visual-pilot")).toBeNull();
    const near = page.getByRole("button", { name: "Tương tác quanh đây" });
    await near.click();
    await page.getByRole("button", { name: "Thực đơn", exact: true }).click();
    await expect(page.getByRole("dialog", { name: "Thực đơn" })).toBeVisible();
    await page.getByRole("button", { name: "Đóng", exact: true }).click();
    async function tapIndoor(
      point: { x: number; y: number },
      offset = { x: 0, y: 0 },
    ) {
      const at = layerProject(point),
        area = (await canvas.boundingBox())!;
      const cx = Number(await canvas.getAttribute("data-camera-x"));
      const cy = Number(await canvas.getAttribute("data-camera-y"));
      const z = Number(await canvas.getAttribute("data-camera-zoom"));
      const x = area.x + area.width / 2 + (at.x + offset.x - cx) * z;
      const y = area.y + area.height / 2 + (at.y + offset.y - cy) * z;
      expect(x).toBeGreaterThan(area.x);
      expect(x).toBeLessThan(area.x + area.width);
      expect(y).toBeGreaterThan(area.y);
      expect(y).toBeLessThan(area.y + area.height);
      await tap(x, y);
    }
    for (const p of [
      { x: 8.4, y: 2.6 },
      { x: 6.4, y: 6.4 },
      { x: 5.25, y: 8.75 },
    ]) {
      await tapIndoor(p);
      await expect
        .poll(async () => {
          const [x, y] = (await scene.getAttribute("data-position"))!
            .split(",")
            .map(Number);
          return Math.hypot(x - p.x, y - p.y);
        })
        .toBeLessThan(0.18);
    }
    const previewDoor = restaurantInterior(dining).entities.find(
      (e) => e.id === "leave-food",
    )!;
    expect(previewDoor.y).toBe(restaurantThreshold.y);
    await tapIndoor(previewDoor, { x: 32, y: -7 });
    await expect(scene).toHaveAttribute("data-world", "hutong");
    await expect(canvas).toHaveAttribute("data-renderer", "perspective");
    expect(await canvas.getAttribute("data-visual-pilot")).toBeNull();
    await expect(scene).toHaveAttribute("data-position", "9.00,7.90");
    await page.reload();
    await expect(scene).toHaveAttribute("data-position", "9.00,7.90");
  });

  test(`restaurant layered position and history survive an offline reopen and legacy fallback${pilot ? " [Style B]" : " [original]"}`, async ({
    page,
  }) => {
    const initial = {
      ...fresh("restaurant"),
      name: "An Nhiên",
      position: { x: 3.85, y: 3.85 },
      interactions: ["gao", "pickup-tray"],
    };
    await page.addInitScript((p) => {
      if (!localStorage.getItem("lingotrip:profile:v1"))
        localStorage.setItem("lingotrip:profile:v1", JSON.stringify(p));
    }, initial);
    await page.goto(pilot ? "/?visual-pilot=restaurant-b" : "/?mode=travel");
    const stage = page.getByRole("region", { name: "Thế giới trò chơi" });
    const canvas = stage.locator("canvas");
    const profile = page.getByRole("button", { name: "Hồ sơ lữ khách" });
    await expect(stage).toHaveAttribute("data-position", "3.85,3.85");
    await expect(canvas).toHaveAttribute("data-renderer", "layered");
    await expect(profile).toContainText("An Nhiên");
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.reload();
    await expect(canvas).toHaveAttribute("data-renderer", "layered");
    await expect
      .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller))
      .toBe(true);
    await page.context().setOffline(true);
    await page.reload();
    await expect(stage).toHaveAttribute("data-position", "3.85,3.85");
    await expect(canvas).toHaveAttribute("data-renderer", "layered");
    await page.getByRole("button", { name: "Nhật ký", exact: true }).click();
    await expect(page.getByRole("dialog")).toContainText("2 cuộc gặp");
    await page.getByRole("button", { name: "Đóng", exact: true }).click();
    await page.context().setOffline(false);
    await page.goto(
      pilot
        ? "/?restaurant=legacy&visual-pilot=restaurant-b"
        : "/?restaurant=legacy",
    );
    await expect(stage).toHaveAttribute("data-world", "restaurant");
    await expect(canvas).toHaveAttribute("data-renderer", "perspective");
    expect(await canvas.getAttribute("data-visual-pilot")).toBeNull();
    await expect(profile).toContainText("An Nhiên");
  });
}
