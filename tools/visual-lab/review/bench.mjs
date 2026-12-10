import { createServer } from "node:http";
import { createReadStream } from "node:fs";
import { stat, readdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { availableParallelism, arch, cpus, release, totalmem } from "node:os";
import { createRequire } from "node:module";
import { resolve, extname, join, sep } from "node:path";
import assert from "node:assert/strict";

const [stageArg, output = "./e1-bench.json"] = process.argv.slice(2);
assert(stageArg, "Usage: node bench.mjs <stage> <result.json>");
const stage = resolve(stageArg);
const dist = resolve(stage, "tools/visual-lab/dist");
const require = createRequire(join(stage, "package.json"));
const { chromium, devices } = require("playwright");
const contentType = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".webp": "image/webp", ".ico": "image/x-icon" };
const server = createServer(async (request, response) => {
  try {
    const requested = new URL(request.url, "http://localhost").pathname;
    const path = resolve(dist, "." + (requested === "/" ? "/index.html" : requested));
    assert(path.startsWith(dist + sep));
    const metadata = await stat(path);
    assert(metadata.isFile());
    response.writeHead(200, { "Content-Type": contentType[extname(path)] ?? "application/octet-stream", "Content-Length": metadata.size, "Cache-Control": "no-store" });
    createReadStream(path).pipe(response);
  } catch {
    response.writeHead(404).end();
  }
});
server.listen(0, "127.0.0.1");
await once(server, "listening");
const origin = `http://127.0.0.1:${server.address().port}`;
const files = (await readdir(dist, { recursive: true })).sort();
const digest = createHash("sha256");
for (const name of files) {
  const p = join(dist, name);
  if ((await stat(p)).isFile()) digest.update(name + "\0").update(await readFile(p));
}
const binary = process.env.CHROMIUM_BIN;
const browser = await chromium.launch({ executablePath: binary || undefined, args: ["--no-sandbox"] });
const result = {
  stage, distSha256: digest.digest("hex"), labBundles: files.filter(v => /assets\/lab-.*\.(js|css)$/.test(v)),
  chromium: browser.version(),
  host: { cpu: cpus()[0]?.model, availableParallelism: availableParallelism(), memTotalBytes: totalmem(), arch: arch(), kernel: release() },
  profiles: { desktop: { viewport: { width: 1024, height: 768 }, deviceScaleFactor: 1 }, mobile375: { ...devices["Pixel 7"], viewport: { width: 375, height: 812 } } },
  trials: [],
};
const pctl = (xs, p) => {
  if (!xs.length) return null;
  const a = [...xs].sort((x, y) => x - y);
  return Math.round(a[Math.ceil(p * a.length) - 1] * 100) / 100;
};
const range = xs => ({ n: xs.length, p50Ms: pctl(xs, .5), p95Ms: pctl(xs, .95) });
const summary = page => page.evaluate(() =>
  [...performance.getEntriesByType("navigation"), ...performance.getEntriesByType("resource")].map(r => ({
    url: new URL(r.name).pathname, key: `${r.startTime}:${r.name}`,
    body: r.encodedBodySize, transfer: r.transferSize, responseEnd: r.responseEnd,
  })));
function added(before, after) {
  const seen = new Set(before.map(r => r.key));
  const newItems = after.filter(r => !seen.has(r.key));
  return { requests: newItems.length, encodedBodyBytes: newItems.reduce((s, r) => s + r.body, 0), transferEstimateBytes: newItems.reduce((s, r) => s + r.transfer, 0), URLs: newItems.map(r => r.url) };
}
try {
  for (const [id, settings] of Object.entries(result.profiles)) for (let iteration = 1; iteration <= 3; iteration++) {
    const { defaultBrowserType: _, ...contextArgs } = settings;
    const context = await browser.newContext(contextArgs);
    try {
      const page = await context.newPage();
      const external = [];
      page.on("request", request => { if (!request.url().startsWith(origin + "/")) external.push(request.url()); });
      const session = await context.newCDPSession(page);
      await session.send("Network.enable");
      await session.send("Network.setCacheDisabled", { cacheDisabled: true });
      await page.goto(origin, { waitUntil: "load" });
      await page.waitForSelector('#world[data-ready="true"]');
      const initial = await summary(page);
      await page.locator("#style").evaluate(el => {
        el.value = "premium"; el.dispatchEvent(new Event("change"));
      });
      await page.waitForSelector('#world[data-ready="true"][data-style="premium"]');
      const premium = await summary(page);
      const benchmark = { id, iteration, coldInitial: added([], initial), premiumActivation: added(initial, premium), rooms: {}, external };
      let before = premium;
      for (const room of ["street", "apartment", "cafe", "workplace", "store"]) {
        await page.locator("#room").evaluate((el, id) => {
          assertRoom(el, id);
          function assertRoom(el, id) { if (![...el.options].some(option => option.value === id)) throw new Error("missing room " + id); }
          el.value = id; el.dispatchEvent(new Event("change"));
        }, room);
        await page.waitForSelector(`#world[data-ready="true"][data-room="${room}"]`);
        const host = page.locator("#world");
        await host.evaluate(el => el.focus({ preventScroll: true }));
        await host.evaluate(el => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
        const start = await host.getAttribute("data-position");
        const tracker = await host.evaluateHandle(el => {
          const all = [], moving = [], positions = new Set();
          let prior, previous, token, active = true;
          function frame(t) {
            if (!active) return;
            const pos = el.getAttribute("data-position");
            if (prior !== undefined) {
              all.push(t - prior);
              if (pos !== previous) moving.push(t - prior);
            }
            positions.add(pos); prior = t; previous = pos;
            token = requestAnimationFrame(frame);
          }
          token = requestAnimationFrame(frame);
          return { all, moving, positions, stop() { active = false; cancelAnimationFrame(token); } };
        });
        for (const key of ["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown", "ArrowRight", "ArrowLeft"]) {
          await page.keyboard.down(key);
          await page.waitForTimeout(300);
          await page.keyboard.up(key);
        }
        const frames = await tracker.evaluate(o => { o.stop(); return { all: o.all, moving: o.moving, uniquePositions: o.positions.size }; });
        await tracker.dispose();
        assert(frames.moving.length >= 20, `Not enough verified moving frames: ${id}/${room} ${frames.moving.length}`);
        const after = await summary(page);
        benchmark.rooms[room] = { networkIncrement: added(before, after), allInputFrames: range(frames.all), movingFrames: range(frames.moving), uniquePositions: frames.uniquePositions, start, end: await host.getAttribute("data-position") };
        before = after;
      }
      result.trials.push(benchmark);
      console.log(`${id} #${iteration}`, Object.entries(benchmark.rooms).map(([room, r]) => `${room}:${r.movingFrames.n}/${r.movingFrames.p95Ms}ms`).join(" "));
      await writeFile(output, JSON.stringify(result, null, 2) + "\n");
    } finally { await context.close(); }
  }
} finally { await browser.close(); server.close(); }
