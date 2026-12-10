import { expect, test } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { lifeHome } from "../../packages/core/life-worlds.ts";
import { expectWorldDensity } from "./hidpi-world-fixture.ts";

for (const world of [
  "hotel",
  "hotel-guest-room",
  "restaurant",
  "convenience",
]) {
  test(`Canvas density matches its backing store in Beijing ${world}`, async ({
    page,
  }) => {
    await expectWorldDensity(page, world, "travel");
  });
}

test("Beijing Life apartment keeps density and pointer alignment while walking", async ({
  page,
  isMobile,
}) => {
  await expectWorldDensity(page, lifeHome.world, "life");
  const stage = page.getByRole("region", { name: "Khu đi thử Life" });
  const canvas = stage.locator("canvas");
  await canvas.scrollIntoViewIfNeeded();
  await expect(canvas).toHaveAttribute("data-camera-zoom", /\d/);

  // Same open walkable tile used by the physical Dongcheng apartment test.
  const destination = { x: 4.6, y: 4.95 };
  const projected = layerProject(destination);
  const state = await canvas.evaluate((el: HTMLCanvasElement) => ({
    density: [el.width, el.height],
    x: Number(el.dataset.cameraX),
    y: Number(el.dataset.cameraY),
    zoom: Number(el.dataset.cameraZoom),
  }));
  const box = await canvas.boundingBox();
  expect(box).not.toBeNull();
  const point = {
    x: box!.x + box!.width / 2 + (projected.x - state.x) * state.zoom,
    y: box!.y + box!.height / 2 + (projected.y - state.y) * state.zoom,
  };
  expect(
    await canvas.evaluate(
      (el, p) => document.elementFromPoint(p.x, p.y) === el,
      point,
    ),
  ).toBe(true);
  if (isMobile) await page.touchscreen.tap(point.x, point.y);
  else await page.mouse.click(point.x, point.y);

  await expect
    .poll(async () => {
      const position = await stage.getAttribute("data-position");
      if (!position) return Infinity;
      const [x, y] = position.split(",").map(Number);
      return Math.hypot(x - destination.x, y - destination.y);
    })
    .toBeLessThan(0.2);
  expect(
    await canvas.evaluate((el: HTMLCanvasElement) => [el.width, el.height]),
  ).toEqual(state.density);
});
