import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import process from "node:process";
import { log } from "node:console";
import { fresh } from "../packages/core/profile.ts";
import { layerProject } from "../apps/web/src/layered-market.ts";

// Serve a previously built dist on the given origin while measuring.
// A 375px emulated viewport is not a hardware speed measurement.
const origin = process.env.LT_PAVING_BASE_URL || "http://127.0.0.1:4183";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_BIN,
  args: ["--no-sandbox"],
});
const dir = process.env.LT_PAVING_PROBE_OUT ?? "test-results/market-paving";
await mkdir(dir, { recursive: true });
const key = "lingotrip:preview:beijing:market-floor-position:v1";
const start = { x: 9, y: 10.25 },
  end = { x: 7.75, y: 9 };
const profile = fresh("market");
try {
  for (const [device, viewport] of [
    ["desktop", { width: 1280, height: 900 }],
    ["375", { width: 375, height: 812 }],
  ]) {
    const isMobile = device === "375";
    const context = await browser.newContext({
      viewport,
      isMobile,
      hasTouch: isMobile,
      deviceScaleFactor: 1,
      serviceWorkers: "block",
    });
    const page = await context.newPage();
    await page.addInitScript(
      ({ profile, start, key }) => {
        globalThis.localStorage.setItem(
          "lingotrip:profile:v1",
          JSON.stringify(profile),
        );
        globalThis.localStorage.setItem(
          key,
          JSON.stringify({ version: 1, position: start }),
        );
      },
      { profile, start, key },
    );
    for (let n = 1; n <= 3; n++) {
      await page.goto(
        origin + "/?layered=market&marketLayout=polish&walkLab=side",
      );
      const canvas = page
        .getByRole("region", { name: "Thế giới trò chơi" })
        .locator("canvas");
      await page.waitForFunction(() =>
        Boolean(
          globalThis.document.querySelector("canvas")?.dataset.cameraZoom,
        ),
      );
      await page.waitForTimeout(450);
      if (n === 1)
        await page.screenshot({
          path: `${dir}/${device}-market-paving.jpg`,
          type: "jpeg",
          quality: 78,
        });
      const timing = page.evaluate(
        () =>
          new Promise((resolve) => {
            const deltas = [];
            let first, last;
            const frame = (t) => {
              if (first === undefined) first = t;
              if (last !== undefined) deltas.push(t - last);
              last = t;
              if (t - first < 3600)
                return globalThis.requestAnimationFrame(frame);
              deltas.sort((a, b) => a - b);
              resolve({
                n: deltas.length,
                medianMs: deltas[Math.floor(deltas.length * 0.5)],
                p95Ms: deltas[Math.floor(deltas.length * 0.95)],
                over33Ms: deltas.filter((d) => d > 33.4).length,
              });
            };
            globalThis.requestAnimationFrame(frame);
          }),
      );
      for (const target of [end, start]) {
        const pos = layerProject(target),
          box = await canvas.boundingBox();
        const camera = async (k) =>
          Number(await canvas.getAttribute("data-camera-" + k));
        const zoom = await camera("zoom");
        const x = box.x + box.width / 2 + (pos.x - (await camera("x"))) * zoom;
        const y = box.y + box.height / 2 + (pos.y - (await camera("y"))) * zoom;
        if (isMobile) await page.touchscreen.tap(x, y);
        else await page.mouse.click(x, y);
        await page.waitForFunction(
          ({ target, key }) => {
            const p = JSON.parse(
              globalThis.localStorage.getItem(key),
            )?.position;
            return p && Math.hypot(target.x - p.x, target.y - p.y) < 0.1;
          },
          { target, key },
          { timeout: 4500 },
        );
      }
      log(JSON.stringify({ device, n, ...(await timing) }));
    }
    await context.close();
  }
} finally {
  await browser.close();
}
