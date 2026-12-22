import { enterBeijingFromHome } from "./helpers/enter-public-world.ts";
import { test, expect } from "@playwright/test";

test("a CPU-rendered world restores the full-quality still after the camera stops", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    // Isolate Canvas2D raster fallback regardless of the test runner's GPU.
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      kind: string,
      ...args: unknown[]
    ) {
      return kind === "webgl2"
        ? null
        : Reflect.apply(get, this, [kind, ...args]);
    } as typeof get;
    localStorage.setItem(
      "lingotrip:life:character:v1:china",
      JSON.stringify({
        version: 1,
        revision: 1,
        character: {
          destination: "china",
          name: "Lữ khách",
          role: "logistics",
          goal: "career",
          beginning: "arrival",
          look: "traveler-male",
        },
      }),
    );
    // Observe actual raster allocations, including the small interaction frame;
    // do not infer image quality from the CSS size of the visible canvas.
    const render = CanvasRenderingContext2D.prototype.putImageData;
    CanvasRenderingContext2D.prototype.putImageData = function (
      this: CanvasRenderingContext2D,
      ...args: unknown[]
    ) {
      const { width, height } = this.canvas;
      if (width * height > 100000) {
        const root = document.documentElement;
        root.dataset.testRaster = String(width * height);
        if (root.hasAttribute("data-test-dragging") && width * height <= 405500)
          root.dataset.testObservedMotion = "true";
      }
      return Reflect.apply(render, this, args);
    };
  });
  await enterBeijingFromHome(page);
  const world = page.locator("canvas[data-world-renderer=software]");
  await expect(world).toBeVisible({ timeout: 45000 });
  const html = page.locator("html");
  const area = () => html.evaluate((e) => Number(e.dataset.testRaster));
  await expect.poll(area).toBeGreaterThan(405500);
  const frame = await world.boundingBox();
  if (!frame) throw new Error("Missing play surface");
  const x = frame.x + frame.width * 0.52,
    y = frame.y + frame.height * 0.52;
  await html.evaluate((e) => (e.dataset.testDragging = "1"));
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 48, y + 7, { steps: 4 });
  await page.mouse.up();
  await expect(html).toHaveAttribute("data-test-observed-motion", "true");
  await expect.poll(area, { timeout: 10000 }).toBeGreaterThan(405500);
  await expect(world).toHaveAttribute("data-world3d", "pek-arrivals");
});
