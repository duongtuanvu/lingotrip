import { chromium } from "@playwright/test";
import {
  mkdirSync,
  writeFileSync,
  existsSync,
} from "node:fs";
import { resolve } from "node:path";
import { execFileSync } from "node:child_process";

const site = new URL(process.env.LAB_URL ?? "http://127.0.0.1:4294/");
if (!["localhost", "127.0.0.1"].includes(site.hostname))
  throw Error("record against isolated local staging only");
const out = resolve(process.argv[2] ?? "./capture");
if (existsSync(out)) throw Error("use a fresh evidence directory");
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_BIN || undefined,
  args: ["--no-sandbox"],
});
const shape = { width: 1024, height: 768 };
const page = await browser.newPage({ viewport: shape });
const session = await page.context().newCDPSession(page);
const frames = [];
const anomalies = [];
session.on("Page.screencastFrame", (event) => {
  void session.send("Page.screencastFrameAck", { sessionId: event.sessionId }).catch(() => {});
  if (frames.length >= 1100) return;
  const name = "frame-" + String(frames.length).padStart(5, "0") + ".jpg";
  writeFileSync(resolve(out, name), Buffer.from(event.data, "base64"));
  frames.push({ name, timestamp: event.metadata.timestamp ?? Date.now() / 1000 });
});
page.on("request", (req) => {
  if (req.url().startsWith("http") && new URL(req.url()).origin !== site.origin)
    anomalies.push({ type: "external-request", origin: new URL(req.url()).origin });
});
const route = [];
const ready = async () => page.waitForFunction(() => document.querySelector("#world").dataset.ready === "true");
const host = page.locator("#world");
async function select(id, value) {
  const settings = page.getByRole("button", {name: "Cài đặt", exact: true});
  if (await settings.getAttribute("aria-expanded") !== "true") await settings.click();
  const panel = page.getByRole("region", {name: "Cài đặt cảnh"});
  await panel.locator("#" + id).selectOption(value);
  await panel.getByRole("button",{name:"Đóng cài đặt"}).click();
  await ready();
}
async function actualTap(point, visualHeight = 0) {
  const canvas = await page.locator("canvas").boundingBox();
  const raw = await host.getAttribute("data-camera");
  const [cx, cy] = (raw ?? "").split(",").map(Number);
  const zoom = Number(await host.getAttribute("data-camera-zoom"));
  if (!canvas || !Number.isFinite(cx + cy + zoom) || zoom <= 0)
    throw Error("capture needs the lab camera attributes");
  const sx = (point.x - point.y) * 32;
  const sy = (point.x + point.y) * 16 - visualHeight;
  await page.mouse.click(
    canvas.x + canvas.width / 2 + (sx - cx) * zoom,
    canvas.y + canvas.height / 2 + (sy - cy) * zoom,
  );
}
async function untilRoom(name) {
  await page.waitForFunction(n => document.querySelector("#world").dataset.room === n, name);
  await ready();
  route.push(name);
}
try {
  await page.goto(site.href);
  await ready();
  await select("style", "premium");
  await session.send("Page.startScreencast", {
    format: "jpeg",
    quality: 83,
    maxWidth: shape.width,
    maxHeight: shape.height,
    everyNthFrame: 1,
  });
  await untilRoom("street");
  await page.screenshot({path: resolve(out, "street.png")});
  // Exact world-coordinate door picked from the authored street geometry.
  await actualTap({ x: 8.125, y: 0.9 }, 35);
  await untilRoom("apartment");
  await page.screenshot({path: resolve(out, "apartment.png")});
  await actualTap({ x: 2.5, y: 0.15 }, 28);
  const dock = page.getByRole("region", {name:"Học từ qua vật thể"});
  await dock.getByRole("button",{name:"沙发"}).click({timeout:12000});
  await dock.getByText("Đúng rồi!", {exact:false}).first().waitFor();
  await page.screenshot({path:resolve(out,"apartment-vocabulary.png")});
  await dock.getByRole("button",{name:"Đóng"}).click();
  await actualTap({ x: 4.95, y: 3.15 });
  await page.waitForFunction(() => {
    const [x,y] = document.querySelector("#world").dataset.position.split(",").map(Number);
    return Math.hypot(x - 4.95, y - 3.15) < 0.11;
  });
  await select("lighting", "evening");
  await select("camera-zoom", "1.25");
  await select("camera-follow", "on");
  await page.waitForFunction(() => document.querySelector("#world").dataset.cameraFollow === "on");
  await page.waitForTimeout(450);
  await page.screenshot({path: resolve(out, "apartment-evening.png")});
  await select("camera-follow","off");
  await select("camera-zoom","1");
  await select("lighting","day");
  await select("room","workplace");
  await untilRoom("workplace");
  await actualTap({x:5.7, y:4.18},43);
  await dock.getByText("请进！", {exact:true}).waitFor({timeout:12000});
  await dock.getByRole("button",{name:"谢谢", exact:true}).click();
  await page.screenshot({path:resolve(out,"workplace-dialogue.png")});
  await page.waitForTimeout(450);
  await session.send("Page.stopScreencast");
} finally {
  await browser.close();
}
if (anomalies.length || frames.length < 30)
  throw Error("capture did not meet local runtime isolation/video threshold");
const manifest = frames.flatMap((f, i) => {
  const duration = Math.max(0.01, Math.min(1.5, (frames[i + 1]?.timestamp ?? f.timestamp + 0.08) - f.timestamp));
  return ["file " + f.name, "duration " + duration.toFixed(5)];
}).concat("file " + frames.at(-1).name).join("\n") + "\n";
writeFileSync(resolve(out, "frames.txt"), manifest);
execFileSync("ffmpeg", [
  "-v", "error", "-f", "concat", "-safe", "1", "-i", "frames.txt",
  "-map_metadata", "-1", "-vf", "fps=25,format=yuv420p", "-c:v", "libx264",
  "-preset", "fast", "-crf", "22", "-movflags", "+faststart", "play-through.mp4",
], { cwd: out });
writeFileSync(resolve(out, "evidence.json"), JSON.stringify({
  route,
  viewport: shape,
  framesFromBrowser: frames.length,
  navigation: "pointer door, sofa lesson, floor, lighting and camera settings, then standing NPC dialogue",
  recordedFpsIsNotDevicePerformance: true,
  anomalies,
}, null, 2));
