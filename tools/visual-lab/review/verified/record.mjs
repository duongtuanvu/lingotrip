import { createServer } from "node:http";
import { createReadStream, mkdirSync, writeFileSync, existsSync } from "node:fs";
import { stat, readdir, readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { createRequire } from "node:module";
import { resolve, join, extname, sep, basename } from "node:path";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";

const [buildDir, outDir, requestedProfile] = process.argv.slice(2);
assert(buildDir && outDir, "record.mjs <combined-built-stage> <new-evidence-dir> [desktop|touch-375]");
const stage = resolve(buildDir);
const out = resolve(outDir);
const dist = join(stage, "tools/visual-lab/dist");
assert(existsSync(join(dist, "index.html")) && existsSync(join(dist, "studio.html")), "Wait for the exact combined build");
assert(!existsSync(out), "Use a new evidence dir");
mkdirSync(out, { recursive: true });
const require = createRequire(join(stage, "package.json"));
const { chromium, devices, expect } = require("@playwright/test");

async function distFingerprint() {
  const acc = createHash("sha256");
  for (const file of (await readdir(dist, { recursive: true })).sort()) {
    const p = join(dist, file);
    if ((await stat(p)).isFile()) acc.update(file + "\0").update(await readFile(p));
  }
  return acc.digest("hex");
}
const hash = await distFingerprint();
if (process.env.EXPECT_DIST_SHA256) assert.equal(hash, process.env.EXPECT_DIST_SHA256);

const server = createServer(async (request, response) => {
  try {
    const requested = new URL(request.url, "http://localhost").pathname;
    const name = resolve(dist, "." + (requested === "/" ? "/index.html" : requested));
    assert(name.startsWith(dist + sep));
    const meta = await stat(name);
    assert(meta.isFile());
    const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".png": "image/png", ".mp3": "audio/mpeg" };
    response.writeHead(200, { "Content-Type": mime[extname(name)] ?? "application/octet-stream", "Content-Length": meta.size });
    createReadStream(name).pipe(response);
  } catch { response.writeHead(404).end(); }
});
server.listen(0, "127.0.0.1"); await once(server, "listening");
const origin = `http://127.0.0.1:${server.address().port}`;
const launch = await chromium.launch({ executablePath: process.env.CHROMIUM_BIN || undefined, args: ["--no-sandbox"] });
const profiles = [
  ["desktop", {viewport: {width: 1024, height: 768}}, false],
  ["touch-375", {...devices["Pixel 7"], viewport: {width: 375, height: 812}, deviceScaleFactor: 1}, true],
];

async function record([label, opts, touch]) {
  const { defaultBrowserType: _, ...settings } = opts;
  const dir = join(out, label);
  const framesDir = join(dir, "frames");
  mkdirSync(framesDir, {recursive: true});
  const context = await launch.newContext(settings);
  const page = await context.newPage();
  page.setDefaultTimeout(14_000);
  const cdp = await context.newCDPSession(page);
  const errors = [], external = [], steps = [], frames = [];
  page.on("request", req => {
    if (/^https?:/u.test(req.url()) && new URL(req.url()).origin !== origin) external.push(req.url());
  });
  page.on("pageerror", error => errors.push(error.message));
  cdp.on("Page.screencastFrame", event => {
    void cdp.send("Page.screencastFrameAck", {sessionId: event.sessionId}).catch(() => {});
    const name = "frame-" + String(frames.length).padStart(5, "0") + ".jpg";
    writeFileSync(join(framesDir, name), Buffer.from(event.data, "base64"));
    frames.push({ name, t: event.metadata.timestamp ?? Date.now()/1000 });
  });
  const host = page.locator("#world"), canvas = host.locator("canvas");
  const act = loc => touch ? loc.tap() : loc.click();
  const stable = () => canvas.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  const state = (attr, value, timeout = 14_000) => expect(host).toHaveAttribute("data-" + attr, value, {timeout});
  async function select(id, value) {
    await act(page.getByRole("button", {name: "Cài đặt", exact: true}));
    const panel = page.getByRole("region", {name: "Cài đặt cảnh"});
    await panel.locator("#"+id).selectOption(value);
    await act(panel.getByRole("button", {name: "Đóng cài đặt"}));
    await expect(panel).toBeHidden();
  }
  async function tap(x, y, height = 0) {
    await canvas.scrollIntoViewIfNeeded();
    await stable();
    const box = await canvas.boundingBox();
    const [cx,cy] = (await host.getAttribute("data-camera")).split(",").map(Number);
    const z = Number(await host.getAttribute("data-camera-zoom"));
    const sx = box.x + box.width/2 + ((x-y)*32-cx)*z;
    const sy = box.y + box.height/2 + ((x+y)*16-height-cy)*z;
    if (touch) await page.touchscreen.tap(sx,sy); else await page.mouse.click(sx,sy);
  }
  const room = async value => {await state("room", value); await state("ready", "true"); await stable();};
  const shot = async name => {
    steps.push(name);
    await page.screenshot({path: join(dir, name + ".png")});
    await page.waitForTimeout(480);
  };
  let failure;
  let inScreencast = false;
  try {
    await page.goto(origin + "/?sofa-study=1");
    await room("street");
    await select("style", "premium"); await state("style", "premium"); await room("street");
    await cdp.send("Page.startScreencast", {format: "jpeg", quality: 87, maxWidth: settings.viewport.width, maxHeight: settings.viewport.height, everyNthFrame: 1});
    inScreencast = true;
    await shot("01-street");
    await tap(8.125, 0.9, 35); await room("apartment");
    await state("rendered-assets", /apartment-sofa-calibrated/);
    await shot("02-apartment-standing");
    const nearby = page.getByRole("button", {name: "Quanh đây", exact: true});
    await act(nearby); await act(page.getByRole("button", {name: "Thử ngồi trên ghế sofa"}));
    await state("sofa-action", "seated"); await state("sofa-frame", "sit:4");
    const legal = await host.getAttribute("data-position");
    await shot("03-sofa-seated");
    await act(nearby); await act(page.getByRole("button", {name: "Đứng dậy khỏi ghế sofa"}));
    await state("sofa-frame", "dock:0");
    await state("position", legal);
    await shot("04-sofa-standing");
    await tap(6.75, 6.62, 46); await room("annex");
    await state("rendered-assets", /annex-bed.*annex-induction-kitchen.*annex-vanity.*annex-toilet/u);
    await shot("05-apartment-annex");
    const status=page.getByRole("status");
    await tap(6.95, 0.49, 51*.55);
    await expect(status).toContainText("đứng cạnh bếp từ và bồn rửa chén", {timeout: 13_000});
    await shot("06-kitchen-fixture");
    await tap(2.34, 4.49, 44*.55);
    await expect(status).toContainText("đứng cạnh chậu rửa mặt", {timeout: 13_000});
    await shot("07-bath-fixture");
    await tap(4.62, 7.57, 46); await room("apartment");
    await select("room", "workplace"); await room("workplace");
    await state("rendered-assets", /workplace-coordination-attendant/);
    await tap(5.7, 4.18, 43);
    const dock=page.getByRole("region", {name: "Học từ qua vật thể"});
    await expect(dock).toContainText("请进！");
    if (touch) await state("dialogue-camera", "framed");
    await shot("08-workplace-attendant");
    await act(dock.getByRole("button", {name: "谢谢"}));
    await expect(dock).toContainText("Đúng rồi!");
    await shot("09-workplace-answer");
    await act(dock.getByRole("button", {name: "Đóng"}));
    await expect(dock).toBeHidden();
    await expect(host).not.toHaveAttribute("data-dialogue-camera");
    await shot("10-workplace-restored");
  } catch (error) {
    failure = error.stack;
    await page.screenshot({path: join(dir, "partial-failure.png")}).catch(() => {});
  } finally {
    if (inScreencast) await cdp.send("Page.stopScreencast").catch(() => {});
  }
  try {
    await page.goto(origin + "/studio.html");
    const portrait=page.getByRole("img", {name: "Nhân vật: Nam"});
    await expect(portrait).toBeVisible();
    const outfit=page.getByRole("combobox", {name: "Phối đồ cho nhân vật nam"});
    if (await outfit.count()) await outfit.selectOption("office");
    await expect.poll(() => portrait.evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
    await page.screenshot({path: join(dir, "11-studio.png"), fullPage: true});
    steps.push("11-studio");
  } catch (error) {
    failure ??= error.stack;
  } finally {
    await context.close();
  }
  const log = { expectedBuildDir: basename(stage), distSha256: hash, browser: launch.version(), profile: label, viewport: settings.viewport, frameCount: frames.length, steps, failure, errors, external, captureFPSIsNotBenchmark: true };
  writeFileSync(join(dir, "evidence.json"), JSON.stringify(log, null, 2) + "\n");
  if (frames.length >= 30) {
    const list = frames.flatMap((f, i) => [
      "file frames/" + f.name,
      "duration " + Math.max(.01, Math.min(2, (frames[i+1]?.t ?? f.t+.5) - f.t)).toFixed(4),
    ]).concat("file frames/" + frames.at(-1).name).join("\n")+"\n";
    writeFileSync(join(dir, "frames.txt"), list);
    execFileSync("ffmpeg", ["-v", "error", "-f", "concat", "-safe", "1", "-i", "frames.txt", "-vf", "fps=25,pad=ceil(iw/2)*2:ceil(ih/2)*2:0:0,format=yuv420p", "-c:v", "libx264", "-preset", "fast", "-crf", "21", "-movflags", "+faststart", "walkthrough.mp4"], { cwd: dir });
  }
  console.log(JSON.stringify(log));
  return !failure && !external.length && !errors.length && frames.length >= 30;
}

try {
  let ok = true;
  for (const profile of profiles.filter(([name]) => !requestedProfile || name === requestedProfile))
    ok = await record(profile) && ok;
  assert.equal(await distFingerprint(), hash, "build changed while recording");
  if (!ok) process.exitCode = 1;
} finally {
  await launch.close(); server.close();
}
