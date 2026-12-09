import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { readdir, readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, relative, resolve, sep } from "node:path";
import process from "node:process";
import { URL } from "node:url";

const profiles = {
  desktop: { width: 1280, height: 900, mobile: false },
  375: { width: 375, height: 812, mobile: true },
};
const selected = (process.env.LT_PWA_TRAFFIC_DEVICES ?? "desktop,375").split(
  ",",
);
const pairs = Number(process.env.LT_PWA_TRAFFIC_PAIRS ?? 1);
assert(
  selected.length &&
    new Set(selected).size === selected.length &&
    selected.every((id) => Object.hasOwn(profiles, id)),
  "Choose desktop and/or 375 exactly once",
);
assert(
  Number.isInteger(pairs) && pairs >= 1 && pairs <= 5,
  "Pairs must be 1 through 5",
);
const dist = resolve(process.env.LT_PWA_TRAFFIC_DIST ?? "dist");
const build = process.env.LT_PWA_TRAFFIC_BUILD ?? "unlabeled";
const world = "pek-arrivals";
const instanceName = "lt-pwa-trace-id";
const deadline = 45_000;
const print = (kind, data) =>
  process.stdout.write(JSON.stringify({ kind, ...data }) + "\n");
const files = new Map();
for (const entry of await readdir(dist, {
  recursive: true,
  withFileTypes: true,
})) {
  if (!entry.isFile()) continue;
  const file = resolve(entry.parentPath, entry.name);
  const route = "/" + relative(dist, file).split(sep).join("/");
  const body = await readFile(file);
  files.set(route, {
    body,
    etag: '"' + createHash("sha256").update(body).digest("hex") + '"',
  });
}
const sw = files.get("/sw.js")?.body.toString("utf8");
const manifest =
  /^const CACHE="(lingotrip-(?:v2-)?[a-f0-9]+)", FILES=(\[[^\n]+\]);/u.exec(
    sw ?? "",
  );
assert(manifest, "Use a built dist with the generated PWA precache manifest");
const [, cacheName, rawFiles] = manifest;
const precache = JSON.parse(rawFiles);
assert(
  Array.isArray(precache) &&
    new Set(precache).size === precache.length &&
    precache.includes("/index.html") &&
    precache.every(
      (route) =>
        typeof route === "string" &&
        files.has(route) &&
        route !== "/sw.js" &&
        !route.startsWith("/audio/ambience/") &&
        !route.startsWith("/api/"),
    ),
  "Packaged PWA precache paths do not match local dist",
);
const listed = [...precache].sort();
const packageDigest = createHash("sha256");
for (const route of [...files.keys()].sort())
  packageDigest
    .update(route)
    .update("\0")
    .update(files.get(route).etag)
    .update("\0");
print("plan", {
  build,
  cacheName,
  packageSha256: packageDigest.digest("hex"),
  pairs,
  selected,
  fileCount: files.size,
  precacheEntries: listed.length,
  precacheBodyBytes: listed.reduce(
    (sum, route) => sum + files.get(route).body.length,
    0,
  ),
  mode: "actual-service-worker-enabled",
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
let active,
  serial = 0;
const server = createServer((request, response) => {
  const now = Date.now();
  const phase = active;
  if (!phase) {
    response.writeHead(503).end();
    return;
  }
  const pathname = new URL(request.url, "http://127.0.0.1").pathname;
  const id = String(++serial);
  const row = {
    id,
    path: pathname,
    method: request.method,
    startEpochMs: now,
    endEpochMs: null,
    status: null,
    finishedBodyBytes: 0,
  };
  phase.network.set(id, row);
  response.on("close", () => {
    if (row.endEpochMs === null) row.aborted = true;
  });
  const route = pathname === "/" ? "/index.html" : pathname;
  const entry = files.get(route);
  let status = 200;
  if (request.method !== "GET" && request.method !== "HEAD") status = 405;
  else if (pathname.startsWith("/api/")) status = 503;
  else if (!entry) status = 404;
  else if (request.headers["if-none-match"] === entry.etag) status = 304;
  const body =
    status === 200 && request.method === "GET" ? entry.body : undefined;
  const headers = {
    [instanceName]: id,
    "Cache-Control":
      status >= 400
        ? "no-store"
        : route === "/index.html" || route === "/sw.js"
          ? "no-cache"
          : "public, max-age=3600",
    "Content-Type": mime[extname(route)] ?? "application/octet-stream",
  };
  if (entry && status < 400) headers.ETag = entry.etag;
  if (status === 200) headers["Content-Length"] = entry.body.length;
  row.status = status;
  response.on("finish", () => {
    row.endEpochMs = Date.now();
    row.finishedBodyBytes = body?.length ?? 0;
  });
  response.writeHead(status, headers).end(body);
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
    print("engine", {
      browser: browser.version(),
      node: process.version,
      origin,
    });
    for (const device of selected) {
      for (let pair = 1; pair <= pairs; pair++) {
        await measure(browser, device, pair);
      }
    }
  } finally {
    await browser.close();
  }
} finally {
  server.closeAllConnections();
  await new Promise((done) => server.close(done));
}

async function measure(browser, device, pair) {
  const profile = profiles[device];
  const guest = await browser.newContext({
    viewport: { width: profile.width, height: profile.height },
    isMobile: profile.mobile,
    hasTouch: profile.mobile,
    deviceScaleFactor: 1,
    serviceWorkers: "allow",
  });
  const pageErrors = [];
  const outside = [];
  const recordPhase = (label) => ({
    label,
    device,
    pair,
    network: new Map(),
    sources: new Map(),
    workerAttempts: new Map(),
    pageAttempts: new Map(),
    cacheBackedPageResponses: 0,
    knownOlderResponseIds: 0,
  });
  const observeRequest = (request) => {
    if (!active) return;
    const url = new URL(request.url());
    if (url.origin !== origin) {
      if (url.protocol === "http:" || url.protocol === "https:")
        outside.push(url.origin);
      return;
    }
    const activity = request.serviceWorker()
      ? active.workerAttempts
      : active.pageAttempts;
    activity.set(url.pathname, (activity.get(url.pathname) ?? 0) + 1);
  };
  const observeResponse = (response) => {
    if (!active || new URL(response.url()).origin !== origin) return;
    if (response.fromServiceWorker()) {
      active.cacheBackedPageResponses++;
      return; // Cached response may keep an old server ID; never attribute to current wire traffic.
    }
    const id = response.headers()[instanceName];
    if (!id) return;
    const observed = active.network.get(id);
    if (!observed || observed.path !== new URL(response.url()).pathname) {
      active.knownOlderResponseIds++;
      return;
    }
    const bucket = active.sources.get(id) ?? new Set();
    bucket.add(response.request().serviceWorker() ? "sw" : "page");
    active.sources.set(id, bucket);
  };
  guest.on("request", observeRequest);
  guest.on("response", observeResponse);
  const attach = async () => {
    const page = await guest.newPage();
    page.setDefaultTimeout(deadline);
    page.on("pageerror", (error) => pageErrors.push(error.name));
    await page.addInitScript((expectedWorld) => {
      const { performance, document, navigator, CanvasRenderingContext2D } =
        globalThis;
      performance.setResourceTimingBufferSize(1024);
      const state = {};
      globalThis.ltPwaProbe = state;
      const proto = CanvasRenderingContext2D.prototype;
      const methods = ["drawImage", "fill", "fillRect", "stroke", "strokeRect"];
      const originals = methods.map((method) => proto[method]);
      for (const [index, method] of methods.entries()) {
        const original = originals[index];
        proto[method] = function (...args) {
          const result = original.apply(this, args);
          if (
            !state.draw &&
            this.canvas.isConnected &&
            this.canvas.dataset.scene === expectedWorld &&
            this.canvas.dataset.renderer === "layered"
          ) {
            state.draw = {
              epochMs: Date.now(),
              relativeMs: performance.now(),
              method,
              controlled: !!navigator.serviceWorker.controller,
            };
            for (const [i, name] of methods.entries())
              proto[name] = originals[i];
          }
          return result;
        };
      }
      void document; // Keeps browser-context dependencies explicit for ESLint.
    }, world);
    return page;
  };
  const readDraw = async (page) => {
    await page.waitForFunction(() => !!globalThis.ltPwaProbe?.draw);
    return page.evaluate(() => {
      const {
        ltPwaProbe: { draw },
        performance,
        location,
      } = globalThis;
      const resource = performance
        .getEntriesByType("resource")
        .filter(
          (entry) =>
            entry.responseEnd <= draw.relativeMs &&
            new globalThis.URL(entry.name).origin === location.origin,
        );
      const nav = performance.getEntriesByType("navigation")[0];
      return {
        ...draw,
        resourceEntries: resource.length,
        resourceTransferBytes: resource.reduce(
          (sum, entry) => sum + entry.transferSize,
          0,
        ),
        resourceWorkerStart: resource.filter((entry) => entry.workerStart > 0)
          .length,
        documentTransferBytes: nav?.transferSize,
        documentWorkerStart: nav?.workerStart > 0,
      };
    });
  };
  try {
    active = recordPhase("fresh");
    const first = await attach();
    await first.goto(origin + "/", { waitUntil: "domcontentloaded" });
    active.draw = await readDraw(first);
    assert.equal(
      active.draw.controlled,
      false,
      "Fresh guest unexpectedly controlled at first draw",
    );
    await first.waitForFunction(
      async () =>
        (await globalThis.navigator.serviceWorker.getRegistration())?.active
          ?.state === "activated",
    );
    const cached = await first.evaluate(async (cache) => {
      const { caches } = globalThis;
      if (!(await caches.keys()).includes(cache)) return null;
      return (await (await caches.open(cache)).keys())
        .map((request) => new globalThis.URL(request.url).pathname)
        .sort();
    }, cacheName);
    assert.deepEqual(cached, listed, "Installed CacheStorage contents");
    active.activationObservedEpochMs = Date.now();
    active.precacheEntries = cached.length;
    await first.close();
    emitPhase(active);
    active = recordPhase("controlled");
    const repeat = await attach();
    await repeat.goto(origin + "/", { waitUntil: "domcontentloaded" });
    active.draw = await readDraw(repeat);
    assert.equal(
      active.draw.controlled,
      true,
      "Repeat page was not controlled at first draw",
    );
    await repeat.waitForTimeout(250); // Bounded update-probe observation, not a load timing cutoff.
    assert.deepEqual(outside, [], "Unexpected nonlocal HTTP(S) destination");
    assert.deepEqual(pageErrors, [], "Startup page exception");
    await repeat.close();
    emitPhase(active);
  } catch (error) {
    if (active) emitPhase(active, { interrupted: true, pageErrors, outside });
    throw error;
  } finally {
    await guest.close();
    active = null;
  }
}

function emitPhase(phase, extra = {}) {
  const rows = [...phase.network.values()].map((row) => {
    const sources = phase.sources.get(row.id);
    const source =
      row.path === "/sw.js"
        ? "worker-script"
        : sources?.size === 1
          ? [...sources][0]
          : sources?.size
            ? "shared-id"
            : "unattributed";
    return { ...row, source };
  });
  const sum = (items) => {
    const sources = {};
    for (const row of items) {
      const group = (sources[row.source] ??= {
        requests: 0,
        finishedBodyBytes: 0,
      });
      group.requests++;
      group.finishedBodyBytes += row.finishedBodyBytes;
    }
    return {
      requests: items.length,
      finishedBodyBytes: items.reduce(
        (total, row) => total + row.finishedBodyBytes,
        0,
      ),
      uniquePaths: new Set(items.map((row) => row.path)).size,
      sources,
    };
  };
  const draw = phase.draw?.epochMs;
  const preDrawStarts = rows.filter((row) => row.startEpochMs <= draw);
  const preDrawFinishes = rows.filter(
    (row) => row.endEpochMs !== null && row.endEpochMs <= draw,
  );
  print("traffic", {
    device: phase.device,
    pair: phase.pair,
    phase: phase.label,
    draw: phase.draw,
    precacheEntries: phase.precacheEntries,
    activationObservedEpochMs: phase.activationObservedEpochMs,
    originRequestsStartedByDraw: sum(preDrawStarts),
    originResponsesFinishedByDraw: sum(preDrawFinishes),
    originAll: sum(rows),
    observedWorkerRequests: Object.fromEntries(phase.workerAttempts),
    observedPageRequests: Object.fromEntries(phase.pageAttempts),
    controlledPageResponses: phase.cacheBackedPageResponses,
    olderResponseIds: phase.knownOlderResponseIds,
    ...extra,
  });
  for (const row of rows)
    print("origin-request", {
      device: phase.device,
      pair: phase.pair,
      phase: phase.label,
      ...row,
    });
}
