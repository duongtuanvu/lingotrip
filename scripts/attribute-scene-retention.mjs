import { chromium } from "@playwright/test";
import process from "node:process";
import { performance } from "node:perf_hooks";
import { URL } from "node:url";
import { fresh } from "../packages/core/profile.ts";

const modes = ["idle", "panel", "travel"];
const selectedModes = (process.env.LT_RETENTION_MODES ?? modes.join(",")).split(
  ",",
);
const viewportByDevice = {
  desktop: { width: 1280, height: 900 },
  375: { width: 375, height: 812 },
};
const devices = (process.env.LT_RETENTION_DEVICES ?? "desktop,375").split(",");
function integer(name, fallback, min, max) {
  const value = Number(process.env[name] ?? fallback);
  if (!Number.isSafeInteger(value) || value < min || value > max) {
    throw new Error(name + " must be an integer from " + min + " to " + max);
  }
  return value;
}

const warmup = integer("LT_RETENTION_WARMUP", 25, 0, 240);
const cycles = integer("LT_RETENTION_CYCLES", 30, 4, 240);
const settleMs = integer("LT_RETENTION_SETTLE_MS", 500, 250, 5000);
const stride = integer("LT_RETENTION_STRIDE", 5, 1, cycles);
const origin = new URL(process.env.LT_TOUR_ORIGIN ?? "http://127.0.0.1:4173");
if (
  !["127.0.0.1", "localhost", "[::1]"].includes(origin.hostname) ||
  origin.protocol !== "http:" ||
  origin.pathname !== "/" ||
  origin.username ||
  origin.password ||
  origin.search ||
  origin.hash
) {
  throw new Error("Only a local HTTP preview origin is supported");
}
for (const [actual, allowed] of [
  [selectedModes, modes],
  [devices, Object.keys(viewportByDevice)],
]) {
  if (
    !actual.length ||
    new Set(actual).size !== actual.length ||
    actual.some((item) => !allowed.includes(item))
  ) {
    throw new Error(
      "Unknown or duplicate retention control: " + actual.join(","),
    );
  }
}
const print = (kind, data) =>
  process.stdout.write(JSON.stringify({ kind, ...data }) + "\n");
const quantile = (values, q) => {
  const sorted = [...values].sort((a, b) => a - b);
  const index = (sorted.length - 1) * q;
  const low = Math.floor(index);
  return sorted[low] + (sorted[Math.ceil(index)] - sorted[low]) * (index - low);
};
const median = (values) => quantile(values, 0.5);
const slope = (observations, key) => {
  const n = observations.length;
  if (n < 2) return null;
  const averageOf = (fn) =>
    observations.reduce((sum, value) => sum + fn(value), 0) / n;
  const meanCycle = averageOf((obs) => obs.cycle);
  const meanValue = averageOf((obs) => obs[key]);
  return (
    averageOf((obs) => (obs.cycle - meanCycle) * (obs[key] - meanValue)) /
    averageOf((obs) => (obs.cycle - meanCycle) ** 2)
  );
};
const context = {
  warmup,
  cycles,
  stride,
  settleMs,
  source: process.env.LT_BUILD_REF ?? "UNSPECIFIED",
  origin: origin.origin,
  modes: selectedModes,
  devices,
};
print("plan", context);
if (process.argv.includes("--plan-only")) process.exit(0);

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_BIN,
  args: ["--no-sandbox"],
});
print("engine", { browser: browser.version(), node: process.version });
try {
  for (const device of devices) {
    // Use the same dwell time for all controls on a device. Calibrate with real
    // round trips in a separate guest context so no measured context is pre-used.
    const mobile = device === "375";
    const open = async () => {
      const guest = await browser.newContext({
        viewport: viewportByDevice[device],
        isMobile: mobile,
        hasTouch: mobile,
        deviceScaleFactor: 1,
        serviceWorkers: "block",
      });
      const page = await guest.newPage();
      const profile = fresh("market");
      profile.settings.reducedMotion = true;
      await page.addInitScript((value) => {
        if (!globalThis.localStorage.getItem("lingotrip:profile:v1"))
          globalThis.localStorage.setItem(
            "lingotrip:profile:v1",
            JSON.stringify(value),
          );
      }, profile);
      await page.goto(origin.origin + "/");
      const ready = (world) =>
        page
          .locator(
            `[data-world="${world}"] canvas[data-scene="${world}"][data-renderer="layered"]`,
          )
          .waitFor();
      await ready("market");
      const nearby = page.getByRole("button", {
        name: "Tương tác quanh đây",
        exact: true,
      });
      const dialog = page.getByRole("dialog", { name: "Tương tác quanh đây" });
      const travel = async (label, target) => {
        await nearby.click();
        await dialog.getByRole("button", { name: label, exact: true }).click();
        await ready(target);
        await dialog.waitFor({ state: "hidden" });
      };
      const roundTrip = async () => {
        await travel("Về ngõ Hutong", "hutong");
        await travel("Đi chợ địa phương", "market");
      };
      const panelOnly = async () => {
        for (let repeat = 0; repeat < 2; repeat++) {
          await nearby.click();
          await dialog.waitFor();
          await dialog
            .getByRole("button", { name: "Đóng", exact: true })
            .click();
          await dialog.waitFor({ state: "hidden" });
        }
      };
      return { guest, page, roundTrip, panelOnly };
    };
    const calibration = await open();
    let dwellMs;
    try {
      const measured = [];
      for (let cycle = 0; cycle < 3; cycle++) {
        const start = performance.now();
        await calibration.roundTrip();
        measured.push(performance.now() - start);
      }
      dwellMs = Math.ceil(quantile(measured, 0.9) / 100) * 100 + settleMs;
      print("calibration", {
        device,
        roundTripMs: measured.map(Math.round),
        dwellMs,
      });
    } finally {
      await calibration.guest.close();
    }

    for (const mode of selectedModes) {
      const { guest, page, roundTrip, panelOnly } = await open();
      const client = await guest.newCDPSession(page);
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.name));
      const action =
        mode === "travel"
          ? roundTrip
          : mode === "panel"
            ? panelOnly
            : async () => {};
      const pause = async () => {
        const start = performance.now();
        await action();
        await page.waitForTimeout(
          Math.max(settleMs, dwellMs - (performance.now() - start)),
        );
      };
      try {
        await client.send("Performance.enable");
        for (let cycle = 0; cycle < warmup; cycle++) await pause();
        await client.send("HeapProfiler.collectGarbage");
        await client.send("HeapProfiler.startSampling", {
          samplingInterval: 4096,
        });
        const observations = [];
        for (let cycle = 0; cycle <= cycles; cycle++) {
          if (cycle > 0) await pause();
          if (cycle % stride !== 0 && cycle !== cycles) continue;
          await client.send("HeapProfiler.collectGarbage");
          const { metrics } = await client.send("Performance.getMetrics");
          const { nodes, documents, jsEventListeners } = await client.send(
            "Memory.getDOMCounters",
          );
          const dom = await page
            .locator("[data-world=market]")
            .evaluate((element) => ({
              canvases: element.querySelectorAll("canvas").length,
              signalSequence: Number(element.dataset.gameSequence ?? 0),
            }));
          if (dom.canvases !== 1)
            throw new Error("Market must still have one live canvas");
          const sample = {
            cycle,
            heapBytes: metrics.find(
              (metric) => metric.name === "JSHeapUsedSize",
            )?.value,
            nodes,
            documents,
            jsEventListeners,
            ...dom,
          };
          if (!Number.isFinite(sample.heapBytes))
            throw new Error("CDP heap metric unavailable");
          observations.push(sample);
          print("checkpoint", { device, mode, ...sample });
        }
        const { profile } = await client.send("HeapProfiler.stopSampling");
        const allocationGroups = new Map();
        function walk(node, ancestors = []) {
          const frame = node.callFrame;
          if (
            /^https?:/.test(frame.url) &&
            new URL(frame.url).origin === origin.origin &&
            node.selfSize
          ) {
            const oneBasedLine = frame.lineNumber + 1;
            const link =
              new URL(frame.url).pathname +
              ":" +
              oneBasedLine +
              ":" +
              (frame.columnNumber + 1);
            const chain = [
              ...ancestors.slice(-3),
              frame.functionName || "(anonymous)",
            ].join(" > ");
            const key = chain + " @ " + link;
            allocationGroups.set(
              key,
              (allocationGroups.get(key) ?? 0) + node.selfSize,
            );
          }
          for (const child of node.children ?? [])
            walk(child, [...ancestors, frame.functionName || "(anonymous)"]);
        }
        walk(profile.head);
        const points = observations.map((sample) => sample.heapBytes);
        const window = Math.min(3, Math.floor(points.length / 2));
        print("summary", {
          device,
          mode,
          observations: observations.length,
          medianDeltaBytes:
            median(points.slice(-window)) - median(points.slice(0, window)),
          bytesPerCycle: slope(observations, "heapBytes"),
          nodeSlope: slope(observations, "nodes"),
          documentSlope: slope(observations, "documents"),
          listenerSlope: slope(observations, "jsEventListeners"),
          outstandingAllocations: [...allocationGroups]
            .sort((a, b) => b[1] - a[1])
            .slice(0, 12)
            .map(([frame, bytes]) => ({ frame, bytes })),
          errors,
        });
        if (errors.length)
          throw new Error("Browser reported an uncaught page error");
      } finally {
        await guest.close();
      }
    }
  }
} finally {
  await browser.close();
}
