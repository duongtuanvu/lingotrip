import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";
import { log } from "node:console";
import {
  arch,
  availableParallelism,
  loadavg,
  release,
  totalmem,
} from "node:os";
import { performance } from "node:perf_hooks";
import process from "node:process";
import { URL } from "node:url";
import { fresh } from "../packages/core/profile.ts";

const origin = process.env.LT_TOUR_ORIGIN ?? "http://127.0.0.1:4173";
const cycles = Number(process.env.LT_TOUR_CYCLES ?? 22);
const warmup = Number(process.env.LT_TOUR_WARMUP ?? 3);
const settleMs = 225;
const timeout = 25000;
assert(
  Number.isSafeInteger(cycles) && cycles >= 1 && cycles <= 60,
  "LT_TOUR_CYCLES must be an integer in [1, 60]",
);
assert(
  Number.isSafeInteger(warmup) && warmup >= 1 && warmup <= 10,
  "LT_TOUR_WARMUP must be an integer in [1, 10]",
);

const cases = [
  { device: "desktop", width: 1280, height: 900, mobile: false },
  { device: "375", width: 375, height: 812, mobile: true },
];
const output = (value) => log(JSON.stringify(value));
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_BIN,
  args: ["--no-sandbox"],
});

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
}

function describe(rows, field) {
  const values = rows.map((row) => row[field]);
  const count = values.length;
  const average = values.reduce((total, value) => total + value, 0) / count;
  const xCenter = (count - 1) / 2;
  const cross = values.reduce(
    (total, y, x) => total + (x - xCenter) * (y - average),
    0,
  );
  const squares = values.reduce((total, _, x) => total + (x - xCenter) ** 2, 0);
  const span = Math.min(count, 5);
  const head = median(values.slice(0, span));
  const tail = median(values.slice(-span));
  return {
    first: values[0],
    last: values.at(-1),
    min: Math.min(...values),
    max: Math.max(...values),
    medianWindow: span,
    firstMedian: head,
    lastMedian: tail,
    medianDelta: tail - head,
    slopePerCycle: squares ? Number((cross / squares).toFixed(2)) : null,
  };
}

try {
  output({
    kind: "environment",
    recordedAt: new Date().toISOString(),
    source: process.env.LT_TOUR_SOURCE ?? null,
    origin: new URL(origin).origin,
    node: process.version,
    chromium: browser.version(),
    kernel: release(),
    arch: arch(),
    cpuThreads: availableParallelism(),
    hostMemoryBytes: totalmem(),
    hostLoadAverages: loadavg(),
    cycles,
    warmup,
    settleMs,
    timeout,
    contexts: cases,
    reducedMotion: true,
    serviceWorkers: "block",
    deviceScaleFactor: 1,
    renderer: "layered",
    route: ["market", "hutong", "market"],
  });

  for (const { device, width, height, mobile } of cases) {
    const ctx = await browser.newContext({
      viewport: { width, height },
      isMobile: mobile,
      hasTouch: mobile,
      deviceScaleFactor: 1,
      serviceWorkers: "block",
    });
    let round = 0;
    const started = performance.now();
    try {
      const page = await ctx.newPage();
      page.setDefaultTimeout(timeout);
      const profile = fresh("market");
      profile.settings.reducedMotion = true;
      await page.addInitScript((p) => {
        if (!globalThis.localStorage.getItem("lingotrip:profile:v1"))
          globalThis.localStorage.setItem(
            "lingotrip:profile:v1",
            JSON.stringify(p),
          );
      }, profile);
      const stage = page.getByRole("region", { name: "Thế giới trò chơi" });
      const canvas = stage.locator("canvas");
      const nearby = stage.getByRole("button", {
        name: "Tương tác quanh đây",
        exact: true,
      });
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      const interact = (control) => (mobile ? control.tap() : control.click());
      const ready = async (id) => {
        await expect(stage).toHaveAttribute("data-world", id, { timeout });
        await expect(canvas).toHaveAttribute("data-scene", id, { timeout });
        await expect(canvas).toHaveAttribute("data-renderer", "layered", {
          timeout,
        });
        if (id === "market")
          await expect(canvas).toHaveAttribute("data-market-layout", "polish", {
            timeout,
          });
        await expect(nearby).toBeEnabled({ timeout });
        const count = await page.locator("canvas").count();
        assert.equal(count, 1, id + " must have exactly one canvas");
        return count;
      };
      await page.goto(new URL("/", origin).href);
      await ready("market");
      const cdp = await ctx.newCDPSession(page);
      await cdp.send("Performance.enable");
      const travel = async (label, target) => {
        await interact(nearby);
        await interact(
          page
            .getByRole("dialog", { name: "Tương tác quanh đây" })
            .getByRole("button", { name: label, exact: true }),
        );
        await expect(
          page.getByRole("dialog", { name: "Tương tác quanh đây" }),
        ).toHaveCount(0, { timeout });
        return ready(target);
      };
      const samples = [];
      for (round = 1; round <= warmup + cycles; round++) {
        const t = performance.now();
        const hutongCanvases = await travel("Về ngõ Hutong", "hutong");
        const marketCanvases = await travel("Đi chợ địa phương", "market");
        const tripMs = Math.round(performance.now() - t);
        // Sample at the same lifecycle point each time: stable Market scene,
        // then force V8 GC so transient allocation is not treated as retention.
        await page.waitForTimeout(settleMs);
        await cdp.send("HeapProfiler.collectGarbage");
        const { metrics } = await cdp.send("Performance.getMetrics");
        const read = (name) => {
          const value = metrics.find((m) => m.name === name)?.value;
          assert(Number.isFinite(value), "Missing CDP metric: " + name);
          return value;
        };
        const measured = round > warmup;
        const sample = {
          kind: "retention",
          device,
          round,
          phase: measured ? "measured" : "warmup",
          cycle: measured ? round - warmup : null,
          tripMs,
          heapBytes: read("JSHeapUsedSize"),
          nodes: read("Nodes"),
          documents: read("Documents"),
          liveDomElements: await page.evaluate(
            () => globalThis.document.querySelectorAll("*").length,
          ),
          hutongCanvases,
          marketCanvases,
        };
        output(sample);
        if (measured) samples.push(sample);
      }
      assert.deepEqual(
        errors,
        [],
        "Unhandled page errors during retention soak",
      );
      output({
        kind: "summary",
        device,
        warmupExcluded: warmup,
        measuredCycles: samples.length,
        measuredTransitions: samples.length * 2,
        durationMs: Math.round(performance.now() - started),
        hostLoadAverages: loadavg(),
        heapBytes: describe(samples, "heapBytes"),
        nodes: describe(samples, "nodes"),
        documents: describe(samples, "documents"),
        liveDomElements: describe(samples, "liveDomElements"),
        canvasesPerTransition: 1,
        uncaughtErrors: errors,
      });
    } catch (error) {
      output({ kind: "failure", device, round, error: String(error) });
      throw error;
    } finally {
      await ctx.close();
    }
  }
} finally {
  await browser.close();
}
