import { expect, test } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { expectWorldDensity } from "./hidpi-world-fixture.ts";

const maps = [
  "courtyard",
  "station",
  "pek-arrivals",
  "dongzhimen",
  "dongzhimen-train-vestibule",
] as const;

for (const world of maps) {
  test(`${world}: adaptive density renders the actual tutorial or transit map`, async ({
    page,
    isMobile,
  }) => {
    await expectWorldDensity(page, world, "travel");
    if (world !== "dongzhimen-train-vestibule") return;

    // A projection/physical-hit regression on the same canvas after the
    // backing-size assertions. Use CSS pixels, never backing-store pixels.
    const stage = page.getByRole("region", { name: "Thế giới trò chơi" });
    const canvas = stage.locator(`canvas[data-scene="${world}"]`);
    await canvas.scrollIntoViewIfNeeded();
    await expect(canvas).toHaveAttribute("data-camera-zoom", /\d/u);
    const destination = { x: 3.5, y: 3.58 };
    const projected = layerProject(destination);
    const tap = await canvas.evaluate((el, p) => {
      const { width, height, left, top } = el.getBoundingClientRect();
      const z = Number(el.dataset.cameraZoom);
      return {
        x: left + width / 2 + (p.x - Number(el.dataset.cameraX)) * z,
        y: top + height / 2 + (p.y - Number(el.dataset.cameraY)) * z,
      };
    }, projected);
    expect(
      await page.evaluate(
        ({ x, y }) => document.elementFromPoint(x, y)?.tagName,
        tap,
      ),
    ).toBe("CANVAS");
    if (isMobile) await page.touchscreen.tap(tap.x, tap.y);
    else await page.mouse.click(tap.x, tap.y);
    await expect
      .poll(async () => {
        const [x, y] = (await stage.getAttribute("data-position"))!
          .split(",")
          .map(Number);
        return Math.hypot(x - destination.x, y - destination.y);
      })
      .toBeLessThan(0.2);
    await expect(canvas).toHaveAttribute("data-scene", world);
  });
}
