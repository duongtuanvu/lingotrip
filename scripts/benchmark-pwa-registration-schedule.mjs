import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { readdir, readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, relative, resolve, sep } from "node:path";
import process from "node:process";
import { clearTimeout, setTimeout } from "node:timers";
import { setTimeout as delay } from "node:timers/promises";
import { URL } from "node:url";
import {
  createWorkerScriptHold,
  installRegistrationProbe,
} from "./pwa-registration-schedule-probe.ts";

const profiles = {
  desktop: { width: 1280, height: 900, mobile: false },
  375: { width: 375, height: 812, mobile: true },
};
const selected = (process.env.LT_PWA_SCHEDULE_DEVICES ?? "desktop,375").split(
  ",",
);
const scenarios = (
  process.env.LT_PWA_SCHEDULE_SCENARIOS ?? "startup,interrupted"
).split(",");
const pairs = Number(process.env.LT_PWA_SCHEDULE_PAIRS ?? 3);
const fallbackMs = Number(process.env.LT_PWA_SCHEDULE_FALLBACK_MS ?? 2000);
const build = process.env.LT_PWA_SCHEDULE_BUILD ?? "unlabeled";
const root = resolve(process.env.LT_PWA_SCHEDULE_DIST ?? "dist");
const timeoutMs = 45_000;
const world = "pek-arrivals";
const print = (kind, values) =>
  process.stdout.write(JSON.stringify({ kind, ...values }) + "\n");
assert(
  selected.length &&
    new Set(selected).size === selected.length &&
    selected.every((key) => Object.hasOwn(profiles, key)),
  "Select desktop and/or 375 once",
);
assert(
  scenarios.length &&
    new Set(scenarios).size === scenarios.length &&
    scenarios.every((value) => value === "startup" || value === "interrupted"),
  "Unknown/repeated scenario",
);
assert(
  Number.isInteger(pairs) && pairs >= 1 && pairs <= 5,
  "Run one to five pairs",
);
assert(
  Number.isInteger(fallbackMs) && fallbackMs >= 250 && fallbackMs <= 5000,
  "Use a bounded 250–5000 ms fallback",
);

const assets = new Map();
for (const entry of await readdir(root, {
  recursive: true,
  withFileTypes: true,
})) {
  if (!entry.isFile()) continue;
  const path = resolve(entry.parentPath, entry.name);
  const route = "/" + relative(root, path).split(sep).join("/");
  const payload = await readFile(path);
  assets.set(route, {
    payload,
    hash: createHash("sha256").update(payload).digest("hex"),
  });
}
const manifest =
  /^const CACHE="(lingotrip-(?:v2-)?[a-f0-9]+)", FILES=(\[[^\n]+\]);/u.exec(
    assets.get("/sw.js")?.payload.toString("utf8") ?? "",
  );
assert(manifest, "Generated package Service Worker not present");
const [, cacheName, rawPaths] = manifest;
const paths = JSON.parse(rawPaths);
assert(
  Array.isArray(paths) &&
    new Set(paths).size === paths.length &&
    paths.includes("/index.html") &&
    paths.every((route) => assets.has(route)),
  "Invalid precache manifest",
);
paths.sort();
const artifact = createHash("sha256");
for (const route of [...assets.keys()].sort())
  artifact.update(route + "\0" + assets.get(route).hash + "\0");
print("plan", {
  build,
  cacheName,
  artifactDigest: artifact.digest("hex"),
  workerSha256: assets.get("/sw.js").hash,
  manifestEntries: paths.length,
  selected,
  scenarios,
  pairs,
  fallbackMs,
  order: "alternate baseline-first and after-draw-first by pair",
});
if (process.argv.includes("--plan-only")) process.exit(0);

const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".mp3": "audio/mpeg",
  ".woff2": "font/woff2",
};
let arm;
const server = createServer((request, response) => {
  const current = arm;
  if (!current || (request.method !== "GET" && request.method !== "HEAD")) {
    response.writeHead(503, { "Cache-Control": "no-store" }).end();
    return;
  }
  const route = new URL(request.url, "http://127.0.0.1").pathname;
  const path = route === "/" ? "/index.html" : route;
  const asset = assets.get(path);
  const row = {
    route,
    stage: current.stage,
    arrived: Date.now(),
    finished: null,
    status: null,
    bytes: 0,
  };
  current.requests.push(row);
  if (route === "/sw.js") current.workerRequests++;
  const send = () => {
    if (response.destroyed || response.writableEnded) return;
    const tag = asset ? '"' + asset.hash + '"' : "";
    const status = asset
      ? request.headers["if-none-match"] === tag
        ? 304
        : 200
      : 404;
    row.status = status;
    const body =
      status === 200 && request.method === "GET" ? asset.payload : undefined;
    const headers = {
      "Cache-Control":
        path === "/sw.js" || path === "/index.html" || !asset
          ? "no-cache"
          : "public, max-age=3600",
      "Content-Type": mime[extname(path)] ?? "application/octet-stream",
    };
    if (asset) headers.ETag = tag;
    if (status === 200) headers["Content-Length"] = asset.payload.length;
    response.on("finish", () => {
      row.finished = Date.now();
      row.bytes = body?.length ?? 0;
    });
    response.writeHead(status, headers).end(body);
  };
  if (path === "/sw.js" && current.hold) current.hold.dispatch(send);
  else send();
});
server.listen(0, "127.0.0.1");
await once(server, "listening");
const origin = "http://127.0.0.1:" + server.address().port;
try {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_BIN,
    args: [
      "--no-sandbox",
      "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1",
    ],
  });
  try {
    print("engine", { browser: browser.version(), node: process.version });
    for (const device of selected) {
      for (const scenario of scenarios) {
        for (let pair = 1; pair <= pairs; pair++) {
          const order =
            pair % 2 ? ["baseline", "after-draw"] : ["after-draw", "baseline"];
          const values = [];
          for (const mode of order)
            values.push(await runArm(browser, device, scenario, pair, mode));
          const baseline = values.find((value) => value.mode === "baseline");
          const after = values.find((value) => value.mode === "after-draw");
          print("pair", {
            device,
            scenario,
            pair,
            order,
            firstDrawDeltaMs: after.firstDraw.ms - baseline.firstDraw.ms,
            completeCacheDeltaMs:
              scenario === "startup"
                ? after.cacheObserved.ms - baseline.cacheObserved.ms
                : null,
            recoveryFromReopenDeltaMs:
              scenario === "interrupted"
                ? after.cacheObserved.ms - baseline.cacheObserved.ms
                : null,
            recoveryAfterReleaseDeltaMs:
              scenario === "interrupted"
                ? after.cacheObserved.ms -
                  after.releaseAt.ms -
                  (baseline.cacheObserved.ms - baseline.releaseAt.ms)
                : null,
            deferredBeforeDraw:
              after.firstAttempt.started.reason === "first-draw" &&
              after.firstAttempt.requested.ms < after.firstDraw.ms,
            baselineBeforeDraw:
              baseline.firstAttempt.started.ms < baseline.firstDraw.ms,
          });
        }
      }
    }
  } finally {
    await browser.close();
  }
} finally {
  server.closeAllConnections();
  await new Promise((done) => server.close(done));
}

async function within(promise, label) {
  let timer;
  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error(label)), timeoutMs);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

async function runArm(browser, device, scenario, pair, mode) {
  const viewport = profiles[device];
  const guest = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    isMobile: viewport.mobile,
    hasTouch: viewport.mobile,
    deviceScaleFactor: 1,
    serviceWorkers: "allow",
  });
  const pageErrors = [];
  const outside = [];
  guest.on("request", (request) => {
    const url = new URL(request.url());
    if (
      (url.protocol === "http:" || url.protocol === "https:") &&
      url.origin !== origin
    )
      outside.push(url.origin);
  });
  await guest.addInitScript(installRegistrationProbe, {
    mode,
    fallbackMs,
    world,
  });
  arm = {
    stage: "fresh",
    requests: [],
    workerRequests: 0,
    hold: scenario === "interrupted" ? createWorkerScriptHold() : undefined,
  };
  const open = async () => {
    const page = await guest.newPage();
    page.setDefaultTimeout(timeoutMs);
    page.on("pageerror", (error) => pageErrors.push(error.name));
    await page.goto(origin + "/", { waitUntil: "domcontentloaded" });
    return page;
  };
  const draw = async (page) => {
    await page.waitForFunction(() => !!globalThis.ltPwaSchedule?.firstDraw);
    return page.evaluate(() => globalThis.ltPwaSchedule.firstDraw);
  };
  const swState = (page) =>
    page.evaluate(async (name) => {
      const { caches, navigator } = globalThis;
      const reg = await navigator.serviceWorker.getRegistration();
      return {
        controller: !!navigator.serviceWorker.controller,
        active: reg?.active?.state ?? null,
        packageCacheExists: (await caches.keys()).includes(name),
      };
    }, cacheName);
  try {
    const first = await open();
    const firstDraw = await draw(first);
    assert.equal(
      firstDraw.controlled,
      false,
      "First draw must be fresh/uncontrolled",
    );
    await first.waitForFunction(
      () => !!globalThis.ltPwaSchedule?.attempts[0]?.started,
    );
    const firstAttempt = await first.evaluate(
      () => globalThis.ltPwaSchedule.attempts[0],
    );
    assert(
      firstAttempt.started && !firstAttempt.rejected,
      "Packaged worker start was not observed",
    );
    assert(
      firstAttempt.started.reason === "baseline"
        ? mode === "baseline"
        : mode === "after-draw",
    );
    let reopened = first;
    let exitState, reopenBeforeRelease, reopenedDraw, releaseAt;
    if (arm.hold) {
      await within(
        arm.hold.firstRequest,
        "First tab did not request held Service Worker script",
      );
      exitState = await swState(first);
      assert.deepEqual(exitState, {
        controller: false,
        active: null,
        packageCacheExists: false,
      });
      await first.close();
      arm.stage = "reopened-before-release";
      reopened = await open();
      reopenBeforeRelease = await swState(reopened);
      assert.deepEqual(
        reopenBeforeRelease,
        exitState,
        "Reopening must occur before cache activation",
      );
      releaseAt = await reopened.evaluate(() => ({
        ms: globalThis.performance.now(),
        epochMs: Date.now(),
      }));
      arm.stage = "released-after-reopen";
      arm.hold.release();
      reopenedDraw = await draw(reopened);
    }

    let cacheObserved;
    const pollDeadline = Date.now() + timeoutMs;
    do {
      cacheObserved = await reopened.evaluate(
        async ({ name, expected }) => {
          const { caches, navigator, performance } = globalThis;
          const registration = await navigator.serviceWorker.getRegistration();
          if (
            registration?.active?.state !== "activated" ||
            !(await caches.keys()).includes(name)
          )
            return false;
          const cached = (await (await caches.open(name)).keys())
            .map((request) => new globalThis.URL(request.url).pathname)
            .sort();
          return cached.length === expected.length &&
            cached.every((key, i) => key === expected[i])
            ? {
                ms: performance.now(),
                epochMs: Date.now(),
                entries: cached.length,
              }
            : false;
        },
        { name: cacheName, expected: paths },
      );
      if (cacheObserved) break;
      await delay(25);
    } while (Date.now() <= pollDeadline);
    assert(
      cacheObserved && cacheObserved.entries === paths.length,
      "Activated cache did not contain the complete manifest",
    );
    await reopened.close();

    arm.stage = "offline-followup";
    const requestCount = arm.requests.length;
    await guest.setOffline(true);
    const offline = await open();
    const offlineDraw = await draw(offline);
    assert(
      offlineDraw.controlled,
      "Offline follow-up did not draw under Service Worker control",
    );
    assert.equal(
      arm.requests.length,
      requestCount,
      "Offline follow-up unexpectedly reached local origin",
    );
    await offline.close();
    assert.deepEqual(outside, [], "Nonlocal HTTP(S) destination");
    assert.deepEqual(pageErrors, [], "Page exception");
    const sample = {
      device,
      scenario,
      pair,
      mode,
      firstDraw,
      firstAttempt,
      cacheObserved,
      exitState,
      reopenBeforeRelease,
      reopenedDraw,
      releaseAt,
      offlineDraw,
      workerRequests: arm.workerRequests,
      httpRequests: arm.requests.length,
    };
    print("arm", sample);
    return sample;
  } catch (error) {
    print("incomplete-arm", {
      device,
      scenario,
      pair,
      mode,
      stage: arm.stage,
      pageErrors,
      outside,
      requests: arm.requests,
    });
    throw error;
  } finally {
    arm.hold?.release();
    await guest.close();
    arm = null;
  }
}
