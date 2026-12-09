import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { log } from "node:console";
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { readdir, readFile, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { once } from "node:events";
import { arch, availableParallelism, loadavg, release } from "node:os";
import { extname, resolve, sep } from "node:path";
import process from "node:process";
import { URL } from "node:url";

const repetitions = Number(process.env.LT_COLD_PAIRS ?? 3);
assert(
  Number.isSafeInteger(repetitions) && repetitions >= 3 && repetitions <= 12,
  "LT_COLD_PAIRS must be an integer from 3 through 12",
);
const baseline = process.env.LT_COLD_BASELINE ?? "unlabeled";
const dist = resolve(process.env.LT_COLD_DIST ?? "dist");
const sw = await readFile(resolve(dist, "sw.js"), "utf8");
const packageId = /^const CACHE="(lingotrip-(?:v2-)?[a-f0-9]+)"/u.exec(sw)?.[1];
assert.ok(packageId, "Run npm run build before benchmarking");
const world = "pek-arrivals";
const cases = [
  { device: "desktop", width: 1280, height: 900, mobile: false },
  { device: "375", width: 375, height: 812, mobile: true },
];
const output = (value) => log(JSON.stringify(value));
const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".png": "image/png",
  ".mp3": "audio/mpeg",
};

const validators = new Map();
for (const entry of await readdir(dist, {
  recursive: true,
  withFileTypes: true,
})) {
  if (!entry.isFile()) continue;
  const file = resolve(entry.parentPath, entry.name);
  validators.set(
    file,
    '"' +
      createHash("sha256")
        .update(await readFile(file))
        .digest("hex") +
      '"',
  );
}
const server = createServer((request, response) => {
  serve(request, response).catch(() => {
    if (!response.headersSent) response.writeHead(500);
    response.end();
  });
});
async function serve(request, response) {
  const path = decodeURIComponent(
    new URL(request.url, "http://localhost").pathname,
  );
  if (path.startsWith("/api/")) {
    response.writeHead(503, { "Cache-Control": "no-store" }).end();
    return;
  }
  const document = path === "/" || path === "/index.html";
  const file = resolve(dist, "." + (document ? "/index.html" : path));
  const fileStat = file.startsWith(dist + sep)
    ? await stat(file).catch(() => null)
    : null;
  if (!fileStat?.isFile()) {
    response.writeHead(404, { "Cache-Control": "no-store" }).end();
    return;
  }
  const tag = validators.get(file);
  assert.ok(tag, "Local package changed while benchmarking");
  const headers = {
    "Cache-Control": document ? "no-cache" : "public, max-age=3600",
    ETag: tag,
    "Content-Type": mime[extname(file)] ?? "application/octet-stream",
  };
  if (request.headers["if-none-match"] === tag) {
    response.writeHead(304, headers).end();
    return;
  }
  response.writeHead(200, { ...headers, "Content-Length": fileStat.size });
  createReadStream(file)
    .on("error", () => response.destroy())
    .pipe(response);
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
}

const fields = [
  "documentResponseStartMs",
  "shellMs",
  "firstDrawMs",
  "resources",
  "httpCacheResources",
  "transferBytes",
];
function summary(rows) {
  return Object.fromEntries(
    fields.map((field) => [
      field,
      {
        median: median(rows.map((value) => value[field])),
        min: Math.min(...rows.map((value) => value[field])),
        max: Math.max(...rows.map((value) => value[field])),
      },
    ]),
  );
}

async function measure(context, origin, device, pair, visit) {
  const page = await context.newPage();
  const errors = [];
  const external = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("request", (request) => {
    if (
      /^https?:/u.test(request.url()) &&
      new URL(request.url()).origin !== origin
    )
      external.push(request.url());
  });
  try {
    const response = await page.goto(origin, {
      waitUntil: "commit",
      timeout: 25000,
    });
    assert.ok(response?.ok(), "Local static shell unavailable");
    await page.waitForFunction(
      () => globalThis.ltColdStartup?.firstDrawMs !== undefined,
      null,
      { timeout: 25000 },
    );
    const values = await page.evaluate(() => {
      const { performance, navigator, location, document } = globalThis;
      const marker = globalThis.ltColdStartup;
      const documentTiming = performance.getEntriesByType("navigation")[0];
      const resources = performance
        .getEntriesByType("resource")
        .filter(
          (entry) =>
            entry.responseEnd <= marker.firstDrawMs &&
            new URL(entry.name).origin === location.origin,
        );
      const canvas = document.querySelector(".stage canvas");
      return {
        shellMs: Math.round(marker.shellMs),
        firstDrawMs: Math.round(marker.firstDrawMs),
        drawOperation: marker.drawOperation,
        renderer: canvas.dataset.renderer,
        scene: canvas.dataset.scene,
        canvasCss: [canvas.clientWidth, canvas.clientHeight],
        controlledByWorker: Boolean(navigator.serviceWorker.controller),
        documentResponseStartMs: Math.round(documentTiming.responseStart),
        documentTransferBytes: documentTiming.transferSize,
        resources: resources.length,
        httpCacheResources: resources.filter(
          (r) => r.transferSize === 0 && r.decodedBodySize > 0,
        ).length,
        transferBytes: resources.reduce(
          (total, resource) => total + resource.transferSize,
          documentTiming.transferSize,
        ),
        resourceDetails: resources.map((r) => ({
          path: new URL(r.name).pathname,
          initiator: r.initiatorType,
          status: r.responseStatus,
          transferBytes: r.transferSize,
          encodedBodyBytes: r.encodedBodySize,
          responseEndMs: Math.round(r.responseEnd),
        })),
      };
    });
    assert.equal(values.scene, world);
    assert.equal(values.renderer, "layered");
    assert.ok(values.canvasCss.every((value) => value > 0));
    assert.ok(!values.controlledByWorker);
    assert.ok(values.shellMs > 0 && values.shellMs <= values.firstDrawMs);
    assert.ok(values.resources > 0 && values.transferBytes > 0);
    assert.deepEqual(errors, [], "Browser page exceptions");
    assert.deepEqual(external, [], "Unexpected non-loopback request");
    output({ type: "sample", device, pair, visit, ...values });
    return values;
  } finally {
    await page.close();
  }
}

server.listen(0, "127.0.0.1");
await once(server, "listening");
const origin = "http://127.0.0.1:" + server.address().port;
try {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_BIN,
    args: [
      "--no-sandbox",
      "--disable-background-networking",
      "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1",
    ],
  });
  try {
    output({
      type: "run",
      baseline,
      packageId,
      browser: browser.version(),
      node: process.version,
      kernel: release(),
      arch: arch(),
      cpus: availableParallelism(),
      initialLoad: loadavg(),
      origin,
      cases,
      repetitions,
    });
    for (const option of cases) {
      const results = { cold: [], repeat: [] };
      for (let pair = 1; pair <= repetitions; pair++) {
        const context = await browser.newContext({
          viewport: { width: option.width, height: option.height },
          isMobile: option.mobile,
          hasTouch: option.mobile,
          deviceScaleFactor: 1,
          serviceWorkers: "block",
        });
        try {
          await context.addInitScript((expectedWorld) => {
            const {
              performance,
              document,
              MutationObserver,
              CanvasRenderingContext2D,
            } = globalThis;
            performance.setResourceTimingBufferSize(1024);
            const state = {};
            globalThis.ltColdStartup = state;
            const observer = new MutationObserver(() => {
              if (document.querySelector("section.stage[data-world]")) {
                state.shellMs = performance.now();
                observer.disconnect();
              }
            });
            observer.observe(document, { subtree: true, childList: true });
            // Phaser uses Canvas 2D. Require a real drawing call on its marked
            // gameplay surface (not a detached texture canvas or clearRect).
            const proto = CanvasRenderingContext2D.prototype;
            for (const operation of [
              "drawImage",
              "fill",
              "fillRect",
              "stroke",
              "strokeRect",
            ]) {
              const original = proto[operation];
              proto[operation] = function (...args) {
                const result = original.apply(this, args);
                if (
                  state.firstDrawMs === undefined &&
                  this.canvas.dataset.scene === expectedWorld &&
                  this.canvas.isConnected
                ) {
                  state.firstDrawMs = performance.now();
                  state.drawOperation = operation;
                }
                return result;
              };
            }
          }, world);
          results.cold.push(
            await measure(context, origin, option.device, pair, "cold"),
          );
          results.repeat.push(
            await measure(context, origin, option.device, pair, "repeat"),
          );
        } finally {
          await context.close();
        }
      }
      output({
        type: "summary",
        device: option.device,
        cold: summary(results.cold),
        repeat: summary(results.repeat),
      });
    }
  } finally {
    await browser.close();
  }
} finally {
  server.close();
}
