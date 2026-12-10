import { expect, test } from "@playwright/test";
import { expectWorldDensity } from "./hidpi-world-fixture.ts";
test("explicit 1× fallback bypasses scaling and stays on the layered map", async ({
  page,
}) => {
  const { canvas } = await expectWorldDensity(
    page,
    "market",
    "travel",
    "canvas-density=1",
  );
  await expect(canvas).toHaveAttribute("data-render-density", "1");
  await expect(canvas).toHaveAttribute("data-label-density", "1");
});
test("resizing a layered map that exceeds pixel budget lowers both canvas and labels", async ({
  page,
}) => {
  test.skip(
    (await page.evaluate(() => window.devicePixelRatio)) < 3,
    "Verifies the 3× → 2× → 1× transitions on a DPR 3+ browser project.",
  );
  await page.setViewportSize({ width: 375, height: 812 });
  const { canvas, metrics } = await expectWorldDensity(page, "market");
  await expect(canvas).toHaveAttribute("data-render-density", "3");
  const before = await metrics();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect
    .poll(async () => (await metrics()).width)
    .toBeGreaterThan(before.width);
  const resized = await metrics();
  expect(resized.pixelWidth).toBe(resized.width * 3);
  await page.setViewportSize({ width: 1000, height: 900 });
  const frame = await page.addStyleTag({
    content:
      ':has(> canvas[data-scene="market"]) { width:900px!important; min-width:900px!important; height:540px!important; min-height:540px!important; max-width:none!important; max-height:none!important; }',
  });
  await expect
    .poll(() =>
      canvas.evaluate((el) => [
        el.parentElement?.clientWidth,
        el.parentElement?.clientHeight,
      ]),
    )
    .toEqual([900, 540]);
  await expect(canvas).toHaveAttribute("data-render-density", "2");
  await expect(canvas).toHaveAttribute("data-label-density", "2");
  const larger = await page.addStyleTag({
    content:
      ':has(> canvas[data-scene="market"]) { width:1200px!important; min-width:1200px!important; height:700px!important; min-height:700px!important; max-width:none!important; max-height:none!important; }',
  });
  await expect(canvas).toHaveAttribute("data-render-density", "1");
  await expect(canvas).toHaveAttribute("data-label-density", "1");
  await expect
    .poll(async () => {
      const d = await metrics();
      return [d.width, d.height, d.pixelWidth, d.pixelHeight];
    })
    .toEqual([1200, 700, 1200, 700]);
  await larger.evaluate((el) => {
    el.parentNode?.removeChild(el);
  });
  await frame.evaluate((el) => {
    el.parentNode?.removeChild(el);
  });
  await page.setViewportSize({ width: 375, height: 812 });
  await expect(canvas).toHaveAttribute("data-render-density", "3");
  await expect(canvas).toHaveAttribute("data-label-density", "3");
});
