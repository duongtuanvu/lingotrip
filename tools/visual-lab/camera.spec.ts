import { selectHUDOption } from "./hud-test-controls.ts";
import { expect, test } from "@playwright/test";
import { project } from "../../packages/core/world.ts";

test("zooms, follows both axes and picks the real floor without moving on settings", async ({
  page,
  isMobile,
}) => {
  // On the larger canvas-first stage the actor may travel while the visible
  // map remains centered at its camera bounds. This case uses an explicitly
  // clipped viewport, so movement on both camera axes is observable and the
  // same coordinate-based assertions remain meaningful.
  await page.setViewportSize(
    isMobile ? { width: 375, height: 395 } : { width: 944, height: 600 },
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const host = page.locator("#world");
  await selectHUDOption(page, "#room", "apartment");
  await expect(host).toHaveAttribute("data-position", "5.750,4.750");
  const initial = Number(await host.getAttribute("data-camera-zoom"));
  await selectHUDOption(page, "#camera-zoom", "1.5");
  await expect
    .poll(async () => Number(await host.getAttribute("data-camera-zoom")))
    .toBeCloseTo(initial * 1.5, 2);
  await selectHUDOption(page, "#camera-follow", "on");
  await expect(host).toHaveAttribute("data-camera-follow", "on");
  await expect(host).toHaveAttribute("data-position", "5.750,4.750");
  const before = (await host.getAttribute("data-camera"))!
    .split(",")
    .map(Number);
  const canvas = await page.locator("canvas").boundingBox();
  if (!canvas) throw new Error("canvas is missing");
  const ground = project({ x: 4.95, y: 3.15 });
  const zoom = Number(await host.getAttribute("data-camera-zoom"));
  const x = canvas.x + canvas.width / 2 + zoom * (ground.x - before[0]);
  const y = canvas.y + canvas.height / 2 + zoom * (ground.y - before[1]);
  if (isMobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
  await expect
    .poll(async () => {
      const [a, b] = (await host.getAttribute("data-position"))!
        .split(",")
        .map(Number);
      return Math.hypot(a - 4.95, b - 3.15);
    })
    .toBeLessThan(0.1);
  await expect
    .poll(async () => {
      const after = (await host.getAttribute("data-camera"))!
        .split(",")
        .map(Number);
      return Math.min(
        Math.abs(after[0] - before[0]),
        Math.abs(after[1] - before[1]),
      );
    })
    .toBeGreaterThan(1);
  const standing = await host.getAttribute("data-position");
  await selectHUDOption(page, "#lighting", "evening");
  await expect(host).toHaveAttribute("data-lighting", "evening");
  await selectHUDOption(page, "#camera-follow", "off");
  await expect(host).toHaveAttribute("data-camera-follow", "off");
  await expect(host).toHaveAttribute("data-position", standing!);
  await expect(
    (await page.evaluate(() => document.documentElement.scrollWidth)) -
      (page.viewportSize()?.width ?? 0),
  ).toBeLessThanOrEqual(0);
});
