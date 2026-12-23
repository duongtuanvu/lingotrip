import { expect, type Page, type Locator } from "@playwright/test";
import type { Point, World } from "../../../packages/core/world.ts";
import {
  surfaceCamera,
  surfaceProject,
  surfaceScale,
  worldSurface,
} from "../../../apps/web/src/world-perspective.ts";

export async function clickPerspectivePoint(
  page: Page,
  stage: Locator,
  world: World,
  touch: boolean,
  point: Point,
  marker = 0,
) {
  const canvas = stage.locator("canvas");
  await expect(canvas).toHaveAttribute("data-renderer", "perspective");
  await canvas.scrollIntoViewIfNeeded();
  const box = await canvas.boundingBox();
  const surface = worldSurface(world.id);
  if (!box || !surface) throw new Error("Missing perspective surface");
  const [x, y] = (await stage.getAttribute("data-position"))!
    .split(",")
    .map(Number);
  const camera = surfaceCamera(
    box.width,
    box.height,
    surface,
    surfaceProject({ x, y }, world, surface).x,
  );
  const foot = surfaceProject(point, world, surface);
  const css = {
    x: box.x + box.width / 2 + (foot.x - camera.x) * camera.zoom,
    y:
      box.y +
      box.height / 2 +
      (foot.y -
        marker * surfaceScale(foot.y, surface) -
        (marker ? 6 : 0) -
        camera.y) *
        camera.zoom,
  };
  // If a control covers the actual projected point, a physical tap won't reach the floor.
  expect(
    await canvas.evaluate(
      (el, p) => document.elementFromPoint(p.x, p.y) === el,
      css,
    ),
  ).toBe(true);
  if (touch) await page.touchscreen.tap(css.x, css.y);
  else await page.mouse.click(css.x, css.y);
}
