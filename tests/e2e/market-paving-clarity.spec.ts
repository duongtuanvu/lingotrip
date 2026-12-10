import { writeFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";

test("isolated paving candidate preserves the market frame and reports backing density", async ({
  page,
}, info) => {
  const profile = fresh("market");
  profile.settings.reducedMotion = true;
  await page.addInitScript((value) => {
    localStorage.setItem("lingotrip:profile:v1", JSON.stringify(value));
    localStorage.setItem(
      "lingotrip:preview:beijing:market-floor-position:v1",
      JSON.stringify({ version: 1, position: { x: 7.55, y: 9.1 } }),
    );
  }, profile);
  const canvas = page
    .getByRole("region", { name: "Thế giới trò chơi" })
    .locator("canvas");
  async function capture(candidate: boolean) {
    await page.goto(candidate ? "/?market-clarity=paving" : "/");
    await expect(canvas).toHaveAttribute("data-market-cartoon", "v1", {
      timeout: 20_000,
    });
    await expect(canvas).toHaveAttribute("data-camera-zoom", /\d/);
    if (candidate)
      await expect(canvas).toHaveAttribute("data-market-clarity", "paving");
    else
      await expect(canvas).not.toHaveAttribute("data-market-clarity", "paving");
    const report = await canvas.evaluate(async (view: HTMLCanvasElement) => {
      const art = await Promise.all(
        [
          "/art/market/distant-roofs-v1.webp",
          "/art/market/produce-canopy-v1.webp",
          "/art/market-cartoon/north-service-front.webp",
          "/art/market-cartoon/market-scale.webp",
        ].map(async (url) => {
          const image = new Image();
          image.src = url;
          await image.decode();
          return [url, image.naturalWidth, image.naturalHeight] as const;
        }),
      );
      const ctx = view.getContext("2d")!;
      const rect = view.getBoundingClientRect();
      return {
        backing: [view.width, view.height],
        css: [rect.width, rect.height],
        dpr: window.devicePixelRatio,
        zoom: view.dataset.cameraZoom,
        camera: [view.dataset.cameraX, view.dataset.cameraY],
        fixtureIds: view.dataset.marketCartoonFixtures,
        npc: view.dataset.marketVendorTexture,
        sourcePixels: art,
        smoothing: [ctx.imageSmoothingEnabled, ctx.imageSmoothingQuality],
      };
    });
    await canvas.screenshot({
      path: info.outputPath(
        candidate ? "paving-pilot.png" : "market-baseline.png",
      ),
    });
    return report;
  }

  const original = await capture(false);
  const candidate = await capture(true);
  expect(candidate).toEqual(original);
  expect(Math.abs(original.backing[0] - original.css[0])).toBeLessThan(2);
  expect(Math.abs(original.backing[1] - original.css[1])).toBeLessThan(2);
  expect(original.dpr).toBe(info.project.use.deviceScaleFactor ?? 1);
  const path = info.outputPath("market-clarity-backing.json");
  await writeFile(path, JSON.stringify(original, null, 2));
  await info.attach("market-clarity-backing-data", {
    path,
    contentType: "application/json",
  });
});

test("capped market Canvas preview renders higher density and keeps touch/ground alignment", async ({
  page,
  isMobile,
}, info) => {
  test.skip(!isMobile);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const profile = fresh("market");
  profile.settings.reducedMotion = true;
  await page.addInitScript((value) => {
    localStorage.setItem("lingotrip:profile:v1", JSON.stringify(value));
    localStorage.setItem(
      "lingotrip:preview:beijing:market-floor-position:v1",
      JSON.stringify({ version: 1, position: { x: 7.55, y: 9.1 } }),
    );
  }, profile);
  const canvas = page
    .getByRole("region", { name: "Thế giới trò chơi" })
    .locator("canvas");
  async function ready() {
    await expect(canvas).toHaveAttribute("data-market-cartoon", "v1", {
      timeout: 20_000,
    });
    await expect(canvas).toHaveAttribute("data-camera-zoom", /\d/);
  }
  async function measure() {
    return canvas.evaluate((el: HTMLCanvasElement) => {
      const bounds = el.getBoundingClientRect();
      return {
        css: [bounds.width, bounds.height],
        backing: [el.width, el.height],
        camera: [el.dataset.cameraX, el.dataset.cameraY, el.dataset.cameraZoom],
        fixtures: el.dataset.marketCartoonFixtures,
        dpr: window.devicePixelRatio,
        prompt: el.dataset.marketPrompt,
        glyphs: [
          Number(el.dataset.marketLabelDensity),
          Number(el.dataset.marketLabelPixels),
        ],
      };
    });
  }
  await page.goto("/");
  await ready();
  const original = await measure();
  await canvas.screenshot({ path: info.outputPath("market-baseline.png") });
  await page.goto("/?market-clarity=hidpi");
  await ready();
  await expect(canvas).toHaveAttribute("data-market-density", "2");
  const pilot = await measure();
  expect(pilot.backing).toEqual(original.backing.map((size) => size * 2));
  expect(pilot.css).toEqual(original.css);
  expect(pilot.camera).toEqual(original.camera);
  expect(pilot.fixtures).toEqual(original.fixtures);
  expect(pilot.prompt).toEqual(original.prompt);
  await canvas.screenshot({ path: info.outputPath("market-hidpi.png") });
  await page.goto("/?market-clarity=hidpi3");
  await ready();
  await expect(canvas).toHaveAttribute("data-market-density", "3");
  const three = await measure();
  expect(three.backing).toEqual(original.backing.map((size) => size * 3));
  expect(three.css).toEqual(pilot.css);
  expect(three.camera).toEqual(pilot.camera);
  expect(three.fixtures).toEqual(pilot.fixtures);
  expect(three.prompt).toEqual(pilot.prompt);
  await canvas.screenshot({ path: info.outputPath("market-hidpi3.png") });
  await page.goto("/?market-clarity=hidpi3&market-text=sharp");
  await ready();
  await expect(canvas).toHaveAttribute("data-market-label-density", "3");
  const sharpThree = await measure();
  expect(sharpThree.backing).toEqual(three.backing);
  expect(sharpThree.camera).toEqual(three.camera);
  expect(sharpThree.glyphs).toEqual([3, three.glyphs[1] * 3]);
  await canvas.screenshot({
    path: info.outputPath("market-hidpi3-sharp-text.png"),
  });
  await page.goto("/?market-clarity=hidpi5");
  await ready();
  await expect(canvas).toHaveAttribute("data-market-density", "5");
  await expect(canvas).toHaveAttribute("data-market-label-density", "5");
  const five = await measure();
  expect(five.backing).toEqual(original.backing.map((size) => size * 5));
  expect(five.css).toEqual(three.css);
  expect(five.camera).toEqual(three.camera);
  expect(five.fixtures).toEqual(three.fixtures);
  expect(five.prompt).toEqual(three.prompt);
  expect(five.glyphs).toEqual([5, three.glyphs[1] * 5]);
  await canvas.screenshot({ path: info.outputPath("market-hidpi5.png") });
  await writeFile(
    info.outputPath("hidpi-backing.json"),
    JSON.stringify({ original, pilot, three, sharpThree, five }, null, 2),
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await expect
    .poll(async () => (await measure()).css[0])
    .toBeGreaterThan(pilot.css[0]);
  const resized = await measure();
  const resizedDensity =
    resized.css[0] * resized.css[1] * 25 <= 4_200_000 ? 5 : 3;
  expect(resized.backing).toEqual(
    resized.css.map((size) => size * resizedDensity),
  );

  // Use the actual canvas, not the nearby-list fallback.
  async function tapProjected(x: number, y: number, lift = 0) {
    await canvas.scrollIntoViewIfNeeded();
    const box = (await canvas.boundingBox())!;
    const layout = await measure();
    const [camX, camY, zoom] = layout.camera.map(Number);
    const screen = {
      x: box.x + box.width / 2 + ((x - y) * 31 - camX) * zoom,
      y: box.y + box.height / 2 + ((x + y) * 22 - lift - camY) * zoom,
    };
    expect(
      await page.evaluate(
        ({ x, y }) => document.elementFromPoint(x, y)?.tagName,
        screen,
      ),
    ).toBe("CANVAS");
    await page.touchscreen.tap(screen.x, screen.y);
  }
  await tapProjected(9.25, 9.85);
  await expect
    .poll(
      async () => {
        const position = await page.evaluate(
          () =>
            JSON.parse(
              localStorage.getItem(
                "lingotrip:preview:beijing:market-floor-position:v1",
              )!,
            ).position,
        );
        return Math.hypot(position.x - 9.25, position.y - 9.85);
      },
      { timeout: 12_000 },
    )
    .toBeLessThan(0.24);
  await tapProjected(8.3, 7.15, 34);
  await expect(
    page.getByRole("dialog", { name: "Tôn Mỹ", exact: true }),
  ).toBeVisible({ timeout: 12_000 });

  // At a larger logical surface, preserve the same memory limit even on DPR3.
  await page.setViewportSize({ width: 1000, height: 900 });
  await page.goto("/?market-clarity=hidpi5");
  await ready();
  await expect(canvas).toHaveAttribute("data-market-density", "2");
  const capped = await measure();
  expect(capped.backing).toEqual(capped.css.map((size) => size * 2));
});
