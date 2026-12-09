import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";
import { log } from "node:console";
import { availableParallelism, arch, release } from "node:os";
import { performance } from "node:perf_hooks";
import process from "node:process";
import { URL } from "node:url";
import { layerProject } from "../apps/web/src/layered-market.ts";
import {
  surfaceCamera,
  surfaceProject,
  worldSurface,
} from "../apps/web/src/world-perspective.ts";
import { worldById } from "../packages/core/content.ts";
import { fresh } from "../packages/core/profile.ts";

const origin = process.env.LT_MARKET_ORIGIN || "http://127.0.0.1:4173";
const repeats = Number(process.env.LT_MARKET_REPEATS ?? 3);
const cycles = Number(process.env.LT_MARKET_CYCLES ?? 5);
assert(Number.isSafeInteger(repeats) && repeats >= 1 && repeats <= 10);
assert(Number.isSafeInteger(cycles) && cycles >= 0 && cycles <= 15);
const floorKey = "lingotrip:preview:beijing:market-floor-position:v1";
const route = {
  layered: [
    { x: 8.6, y: 10.25 },
    { x: 11.3, y: 10.25 },
  ],
  perspective: [
    { x: 3.6, y: 11.25 },
    { x: 6.3, y: 11.25 },
  ],
};
const cases = [
  { device: "desktop", width: 1280, height: 900, mobile: false },
  { device: "375", width: 375, height: 812, mobile: true },
];
const stage = (page) => page.getByRole("region", { name: "Thế giới trò chơi" });
const canvas = (page) => stage(page).locator("canvas");
const nearby = (page) =>
  stage(page).getByRole("button", { name: "Tương tác quanh đây", exact: true });
const write = (value) => log(JSON.stringify(value));
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_BIN,
  args: ["--no-sandbox"],
});

async function open(option, mode, forRetention = false) {
  const ctx = await browser.newContext({
    viewport: { width: option.width, height: option.height },
    deviceScaleFactor: 1,
    isMobile: option.mobile,
    hasTouch: option.mobile,
    serviceWorkers: "block",
  });
  try {
    const profile = fresh("market");
    profile.settings.reducedMotion = true; // static camera endpoint, identical setting in both A/B cases
    if (!forRetention) profile.position = route.perspective[0];
    await ctx.addInitScript(
      ({ profile, floorKey, ground }) => {
        if (!globalThis.localStorage.getItem("lingotrip:profile:v1"))
          globalThis.localStorage.setItem(
            "lingotrip:profile:v1",
            JSON.stringify(profile),
          );
        if (ground && !globalThis.localStorage.getItem(floorKey))
          globalThis.localStorage.setItem(
            floorKey,
            JSON.stringify({ version: 1, position: ground }),
          );
      },
      { profile, floorKey, ground: forRetention ? null : route.layered[0] },
    );
    const page = await ctx.newPage();
    const start = performance.now();
    await page.goto(
      new URL(mode === "perspective" ? "/?market=legacy" : "/", origin).href,
      { waitUntil: "commit" },
    );
    await ready(page, "market", mode);
    return { ctx, page, readyMs: Math.round(performance.now() - start) };
  } catch (error) {
    await ctx.close();
    throw error;
  }
}
async function ready(page, id, mode) {
  await expect(stage(page)).toHaveAttribute("data-world", id, {
    timeout: 18000,
  });
  await expect(canvas(page)).toHaveAttribute("data-scene", id, {
    timeout: 18000,
  });
  await expect(canvas(page)).toBeVisible();
  if (mode) await expect(canvas(page)).toHaveAttribute("data-renderer", mode);
  await expect(nearby(page)).toBeEnabled();
  if (id === "market" && mode === "layered")
    await expect(canvas(page)).toHaveAttribute("data-camera-zoom", /\d/);
}
const xy = (raw) => {
  const [x, y] = raw.split(",").map(Number);
  return { x, y };
};
const position = async (page, mode) =>
  mode === "layered"
    ? xy(
        (
          await stage(page)
            .locator("[data-market-player]")
            .getAttribute("transform")
        )
          .replace(/^translate\((.+)\)$/, "$1")
          .replace(" ", ","),
      )
    : xy(await stage(page).getAttribute("data-position"));
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
async function clickGround(page, option, mode, target) {
  const node = canvas(page);
  const box = await node.boundingBox();
  assert(box, "Canvas not laid out");
  let spot, camera;
  if (mode === "layered") {
    spot = layerProject(target);
    camera = await node.evaluate((el) => ({
      x: Number(el.dataset.cameraX),
      y: Number(el.dataset.cameraY),
      zoom: Number(el.dataset.cameraZoom),
    }));
  } else {
    const base = worldById.get("market"),
      surface = worldSurface("market");
    spot = surfaceProject(target, base, surface);
    const from = surfaceProject(await position(page, mode), base, surface);
    camera = surfaceCamera(box.width, box.height, surface, from.x);
  }
  const x = box.x + box.width / 2 + (spot.x - camera.x) * camera.zoom;
  const y = box.y + box.height / 2 + (spot.y - camera.y) * camera.zoom;
  assert(
    x > box.x && x < box.x + box.width && y > box.y && y < box.y + box.height,
    "Route target outside visible canvas",
  );
  if (option.mobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

async function sampleMovement(page, option, mode) {
  const [start, end] = route[mode];
  assert(
    gap(await position(page, mode), start) < 0.17,
    "Benchmark must start at its seeded position",
  );
  const intervals = [];
  const legs = [];
  for (const target of [end, start, end, start]) {
    const before = await position(page, mode);
    // Start recording before real input; count only frames overlapping progress.
    // Trim startup and finish idle instead of collecting a pause-heavy interval.
    await page.evaluate((mode) => {
      const motion = { rows: [], raf: 0 };
      globalThis.__ltMarketMotion = motion;
      const scene = globalThis.document.querySelector(
        mode === "layered"
          ? "[data-market-player]"
          : "[data-world=market][data-position]",
      );
      const positionAttr = mode === "layered" ? "transform" : "data-position";
      const frame = (t) => {
        motion.rows.push({
          t,
          position: scene?.getAttribute(positionAttr) ?? "",
        });
        motion.raf = globalThis.requestAnimationFrame(frame);
      };
      motion.raf = globalThis.requestAnimationFrame(frame);
    }, mode);
    await clickGround(page, option, mode, target);
    await expect
      .poll(async () => gap(await position(page, mode), target), {
        timeout: 9000,
      })
      .toBeLessThan(mode === "perspective" ? 0.6 : 0.18);
    // Allow the position publisher to emit the final step; trim these idle frames below.
    await page.waitForTimeout(240);
    const after = await position(page, mode);
    assert(
      gap(before, after) > 1.5,
      "Benchmark leg must travel more than 1.5 world units: " +
        JSON.stringify({ mode, target, before, after }),
    );
    await expect(page.getByRole("dialog")).toHaveCount(0);
    const rows = await page.evaluate(() => {
      const motion = globalThis.__ltMarketMotion;
      globalThis.cancelAnimationFrame(motion.raf);
      delete globalThis.__ltMarketMotion;
      return motion.rows;
    });
    const first = rows.findIndex(
      (v, i) => i > 0 && v.position !== rows[i - 1].position,
    );
    let last = rows.length - 1;
    while (last > first && rows[last].position === rows[last - 1].position)
      last--;
    assert(
      first > 0 && last > first,
      "Expected time-stamped movement, not an idle preview",
    );
    for (let i = first; i <= last; i++)
      intervals.push(rows[i].t - rows[i - 1].t);
    legs.push({
      from: before,
      to: after,
      travelUnits: Number(gap(before, after).toFixed(3)),
      frames: last - first + 1,
    });
  }
  intervals.sort((a, b) => a - b);
  const pct = (q) => intervals[Math.ceil(intervals.length * q) - 1];
  return {
    n: intervals.length,
    p50Ms: Number(pct(0.5).toFixed(2)),
    p95Ms: Number(pct(0.95).toFixed(2)),
    over33Ms: intervals.filter((v) => v > 33).length,
    over33_4Ms: intervals.filter((v) => v > 33.4).length,
    legs,
  };
}

async function sampleRetention({ ctx, page }, option, mode) {
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Performance.enable");
  const measure = async (round) => {
    await cdp.send("HeapProfiler.collectGarbage");
    const { metrics } = await cdp.send("Performance.getMetrics");
    const read = (name) => metrics.find((m) => m.name === name)?.value ?? null;
    write({
      kind: "retention",
      device: option.device,
      mode,
      round,
      heapBytes: read("JSHeapUsedSize"),
      nodes: read("Nodes"),
      documentCount: read("Documents"),
      canvases: await page.locator("canvas").count(),
    });
  };
  const travel = async (label, id, renderer) => {
    await nearby(page).click();
    await page
      .getByRole("dialog", { name: "Tương tác quanh đây" })
      .getByRole("button", { name: label, exact: true })
      .click();
    await ready(page, id, renderer);
    assert(
      (await page.locator("canvas").count()) === 1,
      "A completed scene must have exactly one canvas",
    );
  };
  await measure(0);
  for (let round = 1; round <= cycles; round++) {
    await travel("Về ngõ Hutong", "hutong");
    await travel("Đi chợ địa phương", "market", mode);
    await page.waitForTimeout(200);
    await measure(round);
  }
}

try {
  write({
    kind: "environment",
    node: process.version,
    chromium: browser.version(),
    kernel: release(),
    arch: arch(),
    availableParallelism: availableParallelism(),
    repeats,
    cycles,
    origin,
    viewport: cases.map(({ device, width, height, mobile }) => ({
      device,
      width,
      height,
      mobile,
    })),
  });
  for (const option of cases) {
    for (let run = 1; run <= repeats; run++) {
      // Alternate order to soften browser cache and run-order effects.
      for (const mode of run % 2
        ? ["layered", "perspective"]
        : ["perspective", "layered"]) {
        const sample = await open(option, mode);
        try {
          const box = await canvas(sample.page).boundingBox();
          await sample.page.waitForTimeout(400);
          write({
            kind: "motion",
            device: option.device,
            mode,
            run,
            readyMs: sample.readyMs,
            canvasPx: [box.width, box.height],
            ...(await sampleMovement(sample.page, option, mode)),
          });
        } finally {
          await sample.ctx.close();
        }
      }
    }
  }
  if (cycles > 0)
    for (const option of cases)
      for (const mode of ["layered", "perspective"]) {
        const sample = await open(option, mode, true);
        try {
          await sampleRetention(sample, option, mode);
        } finally {
          await sample.ctx.close();
        }
      }
} finally {
  await browser.close();
}
