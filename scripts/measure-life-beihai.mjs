/* global document, localStorage, location, performance, requestAnimationFrame */
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createReadStream } from "node:fs";
import { readdir, readFile, stat, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { extname, resolve, join, sep } from "node:path";
import os from "node:os";
import process from "node:process";
import { URL } from "node:url";
import { Console } from "node:console";

const console = new Console(process.stdout, process.stderr);

const dist = resolve("dist");
const mime = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".png": "image/png",
  ".mp3": "audio/mpeg",
  ".woff2": "font/woff2",
  ".webmanifest": "application/manifest+json",
};
const server = createServer(async (req, res) => {
  const path = resolve(
    dist,
    "." + new URL(req.url, "http://127.0.0.1").pathname,
  );
  const file = path === dist ? join(dist, "index.html") : path;
  try {
    assert(file.startsWith(dist + sep));
    const meta = await stat(file);
    assert(meta.isFile());
    res.writeHead(200, {
      "Content-Type": mime[extname(file)] ?? "application/octet-stream",
      "Content-Length": meta.size,
      "Cache-Control": "no-cache",
    });
    createReadStream(file).pipe(res);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((ok, no) =>
  server.listen(0, "127.0.0.1", ok).once("error", no),
);
const url = "http://127.0.0.1:" + server.address().port;
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_BIN || undefined,
  args: ["--no-sandbox"],
});
const sampleMs = Number(process.env.LINGO_SAMPLE_MS ?? "4000");
assert(Number.isSafeInteger(sampleMs) && sampleMs >= 1000);
const report = {
  startedUtc: new Date().toISOString(),
  sampleMs,
  commit: process.env.LINGO_SHA ?? null,
  environment: {
    engine: browser.version(),
    platform: os.platform() + " " + os.arch(),
    cpuModel: os.cpus()[0]?.model,
    logicalCPUs: os.availableParallelism(),
    loadAtStart: os.loadavg(),
    physicalDevice: false,
    headless: true,
  },
  package: {},
  runs: [],
};
try {
  const cdp = await browser.newBrowserCDPSession();
  const info = await cdp.send("SystemInfo.getInfo");
  report.environment.gpuRenderer =
    info.gpu.auxAttributes?.glRenderer ?? info.gpu.devices;
  const files = await readdir(dist, { recursive: true });
  const entries = [];
  for (const path of files) {
    const info = await stat(join(dist, path));
    if (info.isFile()) entries.push([path, info.size]);
  }
  report.package = {
    files: entries.length,
    bytes: entries.reduce((n, [, bytes]) => n + bytes, 0),
    largest: entries.toSorted((a, b) => b[1] - a[1]).slice(0, 8),
    appScripts: await Promise.all(
      entries
        .filter(([path]) => /^assets\/index-.*\.js$/.test(path))
        .map(async ([path, bytes]) => ({
          path,
          bytes,
          sha256: createHash("sha256")
            .update(await readFile(join(dist, path)))
            .digest("hex"),
        })),
    ),
  };

  for (const [name, width, height, dpr, mobile] of [
    ["desktop", 1440, 900, 1, false],
    ["touch portrait", 320, 740, 3, true],
    ["touch landscape", 740, 320, 3, true],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height },
      screen: { width, height },
      deviceScaleFactor: dpr,
      isMobile: mobile,
      hasTouch: mobile,
      reducedMotion: "no-preference",
    });
    const page = await context.newPage();
    page.setDefaultTimeout(15_000);
    const localCDP = await context.newCDPSession(page);
    await localCDP.send("Performance.enable");
    const heap = async () =>
      (await localCDP.send("Performance.getMetrics")).metrics.filter(
        ({ name }) =>
          /^(JSHeapUsedSize|JSHeapTotalSize|Nodes|Documents)$/.test(name),
      );
    await page.addInitScript(() => {
      for (const [key, value] of Object.entries({
        "lingotrip:life:character:v1:china": {
          version: 1,
          revision: 1,
          character: {
            destination: "china",
            name: "An",
            role: "office",
            goal: "career",
            beginning: "settling",
            look: "traveler-male",
          },
        },
        "lingotrip:life:walk:v1:china": {
          version: 1,
          walk: { world: "beihai", position: { x: 7.7, y: 9.05 } },
        },
        "lingotrip:life:clock:v1:china": {
          version: 1,
          destination: "china",
          clock: { version: 1, elapsedMinutes: 5 * 1440 + 11 * 60 },
        },
      })) {
        if (localStorage.getItem(key) === null)
          localStorage.setItem(key, JSON.stringify(value));
      }
    });
    const stage = page.getByRole("region", { name: "Khu đi thử Life" });
    const canvas = stage.locator("canvas");
    const measure = (milliseconds) =>
      page.evaluate(
        (ms) =>
          new Promise((resolve) => {
            const frames = [];
            requestAnimationFrame((start) => {
              let previous = start;
              const next = (now) => {
                frames.push(now - previous);
                previous = now;
                if (now - start < ms) requestAnimationFrame(next);
                else {
                  const sorted = [...frames].sort((a, b) => a - b);
                  const at = (q) =>
                    +sorted[
                      Math.min(
                        sorted.length - 1,
                        Math.ceil(q * sorted.length) - 1,
                      )
                    ].toFixed(2);
                  resolve({
                    elapsedMs: +(now - start).toFixed(2),
                    frames: frames.length,
                    p50Ms: at(0.5),
                    p95Ms: at(0.95),
                    p99Ms: at(0.99),
                    maxMs: at(1),
                    over33_3ms: frames.filter((f) => f > 33.3).length,
                  });
                }
              };
              requestAnimationFrame(next);
            });
          }),
        milliseconds,
      );
    const screenshot = (suffix) =>
      canvas.screenshot({
        path: name.replaceAll(" ", "-") + "-" + suffix + ".png",
        scale: "css",
      });
    const sample = {
      name,
      viewport: [width, height],
      dpr,
      mobile,
      scenario: "Beihai Saturday 11:00 Life preview, Marta route",
    };
    report.runs.push(sample);
    try {
      await page.goto(url + "/?life=walk&destination=china&life-clock=preview");
      await canvas.waitFor();
      await page.waitForFunction(() =>
        document
          .querySelector("canvas")
          ?.getAttribute("data-life-beihai-marta-badge")
          ?.includes(","),
      );
      assert.equal(await canvas.getAttribute("data-scene"), "beihai");
      assert.equal(await canvas.getAttribute("data-renderer"), "layered");
      await canvas.scrollIntoViewIfNeeded();
      await page.waitForTimeout(1500);
      sample.canvas = await canvas.evaluate((el) => ({
        width: el.width,
        height: el.height,
        cssWidth: el.getBoundingClientRect().width,
        cssHeight: el.getBoundingClientRect().height,
        tabVisible: !document.hidden,
        pageWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      sample.heapStart = await heap();
      sample.idle = await measure(sampleMs);
      const panel = page.getByRole("region", {
        name: "Dạo hồ Bắc Hải cuối tuần",
        exact: true,
      });
      const point = async (target) =>
        canvas.evaluate((el, at) => {
          const b = el.getBoundingClientRect();
          const [x, y] =
            typeof at === "string"
              ? el.getAttribute(at).split(",").map(Number)
              : at;
          const z = Number(el.dataset.cameraZoom);
          return {
            x: b.x + b.width / 2 + (x - Number(el.dataset.cameraX)) * z,
            y: b.y + b.height / 2 + (y - Number(el.dataset.cameraY)) * z,
          };
        }, target);
      const tap = async (target) => {
        await canvas.scrollIntoViewIfNeeded();
        const { x, y } = await point(target);
        assert.equal(
          await page.evaluate(
            ({ x, y }) => document.elementFromPoint(x, y)?.tagName,
            { x, y },
          ),
          "CANVAS",
        );
        if (mobile) await page.touchscreen.tap(x, y);
        else await page.mouse.click(x, y);
      };
      await tap("data-life-beihai-marta-badge");
      const accept = panel.getByRole("button", {
        name: "Đi dạo cùng Marta",
        exact: true,
      });
      await accept.waitFor();
      const before = await canvas.getAttribute("data-life-beihai-marta-point");
      await accept.click();
      const close = panel.getByRole("button", {
        name: "Quay lại công viên",
        exact: true,
      });
      if (await close.isVisible()) await close.click();
      const moving = measure(sampleMs);
      const [x, y] = [10.25, 9.25];
      await tap([(x - y) * 31, (x + y) * 22]);
      await page.waitForFunction(() => {
        const [x, y] = (
          document
            .querySelector("[data-position]")
            ?.getAttribute("data-position") ?? ""
        )
          .split(",")
          .map(Number);
        return Math.hypot(x - 10.25, y - 9.25) < 0.35;
      });
      sample.active = await moving;
      const after = await canvas.getAttribute("data-life-beihai-marta-point");
      assert.notEqual(after, before);
      sample.controls = {
        input: mobile ? "touchscreen.tap" : "mouse.click",
        offerAccepted: true,
        playerMoved: true,
        sameMartaMoved: true,
        martaBefore: before,
        martaAfter: after,
      };
      await screenshot("route");
      await page.waitForTimeout(1500);
      sample.heapEnd = await heap();
      sample.resources = await page.evaluate(() => {
        const nav = performance.getEntriesByType("navigation")[0];
        const entries = performance
          .getEntriesByType("resource")
          .filter((e) => new URL(e.name).origin === location.origin);
        const by = {};
        for (const { name, encodedBodySize, transferSize } of entries) {
          const path = new URL(name).pathname;
          const group = path.startsWith("/art/")
            ? "art"
            : path.startsWith("/assets/")
              ? "assets"
              : path.startsWith("/audio/")
                ? "audio"
                : "other";
          by[group] ??= { requests: 0, encodedBodyBytes: 0, transferBytes: 0 };
          by[group].requests++;
          by[group].encodedBodyBytes += encodedBodySize;
          by[group].transferBytes += transferSize;
        }
        return {
          domContentLoadedMs: nav.domContentLoadedEventEnd,
          loadMs: nav.loadEventEnd,
          by,
        };
      });
      if (!mobile) {
        const before = await stage.getAttribute("data-position");
        await page.keyboard.down("a");
        await page.waitForTimeout(350);
        await page.keyboard.up("a");
        sample.controls.keyboardA =
          (await stage.getAttribute("data-position")) !== before;
      }
    } catch (error) {
      sample.error = error.stack;
      await page
        .screenshot({ path: name.replaceAll(" ", "-") + "-failure.png" })
        .catch(() => {});
      process.exitCode = 1;
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
  await new Promise((ok) => server.close(ok));
  report.finishedUtc = new Date().toISOString();
  report.environment.loadAtEnd = os.loadavg();
  await writeFile(
    process.env.LINGO_REPORT ?? "perf-results.json",
    JSON.stringify(report, null, 2) + "\n",
  );
  console.log(JSON.stringify(report, null, 2));
}
