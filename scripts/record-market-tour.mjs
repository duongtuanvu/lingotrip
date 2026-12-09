import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { log } from "node:console";
import process from "node:process";
import { layerProject } from "../apps/web/src/layered-market.ts";
import { marketFloorActors } from "../apps/web/src/market-floor-plan.ts";
import { fresh } from "../packages/core/profile.ts";

// Source must be the built local preview. Set PLAYWRIGHT_BROWSERS_PATH when using an external browser cache.
const origin = process.env.LT_TOUR_ORIGIN || "http://127.0.0.1:4173";
const out = process.env.LT_TOUR_OUT || "test-results/market-tour";
const key = "lingotrip:preview:beijing:market-floor-position:v1";
const center = { x: 9, y: 10.25 };
const route = [
  { x: 11, y: 10.25 },
  center,
  { x: 7.75, y: 9 },
  center,
  { x: 9, y: 11.7 },
  center,
];
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_BIN,
  args: ["--no-sandbox"],
});
try {
  for (const [device, viewport] of [
    ["desktop", { width: 1280, height: 900 }],
    ["375", { width: 375, height: 812 }],
  ]) {
    const mobile = device === "375";
    const context = await browser.newContext({
      viewport,
      isMobile: mobile,
      hasTouch: mobile,
      deviceScaleFactor: 1,
      recordVideo: { dir: out + "/raw" },
      serviceWorkers: "block",
    });
    const page = await context.newPage();
    const video = page.video();
    const profile = fresh("market");
    await page.addInitScript(
      ({ profile, center, key }) => {
        globalThis.localStorage.setItem(
          "lingotrip:profile:v1",
          JSON.stringify(profile),
        );
        globalThis.localStorage.setItem(
          key,
          JSON.stringify({ version: 1, position: center }),
        );
      },
      { profile, center, key },
    );
    await page.goto(
      origin + "/?layered=market&marketLayout=polish&walkLab=side&plantFeet=2",
    );
    const canvas = page
      .getByRole("region", { name: "Thế giới trò chơi" })
      .locator("canvas");
    await page.waitForFunction(() =>
      Boolean(globalThis.document.querySelector("canvas")?.dataset.playerDepth),
    );
    const tap = async (target, bodyLift = 0) => {
      const p = layerProject(target),
        box = await canvas.boundingBox();
      const cam = await canvas.evaluate((node) => [
        Number(node.dataset.cameraX),
        Number(node.dataset.cameraY),
        Number(node.dataset.cameraZoom),
      ]);
      const x = box.x + box.width / 2 + (p.x - cam[0]) * cam[2],
        y = box.y + box.height / 2 + (p.y - bodyLift - cam[1]) * cam[2];
      if (mobile) await page.touchscreen.tap(x, y);
      else await page.mouse.click(x, y);
    };
    const seen = [];
    for (const target of route) {
      await page.waitForTimeout(710);
      await tap(target);
      await page.waitForFunction(
        ({ key, target }) => {
          const raw = globalThis.localStorage.getItem(key);
          const p = raw && JSON.parse(raw).position;
          return p && Math.hypot(p.x - target.x, p.y - target.y) < 0.12;
        },
        { key, target },
        { timeout: 6500 },
      );
      seen.push(target);
    }
    await page.waitForTimeout(1100);
    await tap(marketFloorActors.helper, 42);
    const help = page.getByRole("dialog", { name: "Tiểu Hà", exact: true });
    await help.getByText(/tìm chiếc túi giấy gần lối đi/).waitFor();
    await page.waitForTimeout(2000);
    await help.getByRole("button", { name: "Đóng", exact: true }).click();
    await page
      .getByRole("button", { name: "Tương tác quanh đây", exact: true })
      .click();
    await page
      .getByRole("dialog", { name: "Tương tác quanh đây" })
      .getByRole("button", { name: "Tôn Mỹ", exact: true })
      .click();
    const vendor = page.getByRole("dialog", { name: "Tôn Mỹ", exact: true });
    await vendor.getByRole("button", { name: "Bắt đầu hội thoại" }).waitFor();
    await page.waitForTimeout(3200);
    await vendor.getByRole("button", { name: "Đóng", exact: true }).click();
    await page.waitForTimeout(1400);
    await context.close();
    await video?.saveAs(`${out}/${device}-market-tour.webm`);
    log(
      JSON.stringify({
        device,
        route: seen,
        helper: "Tiểu Hà",
        vendor: "Tôn Mỹ",
      }),
    );
  }
} finally {
  await browser.close();
}
