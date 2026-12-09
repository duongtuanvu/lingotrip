import { chromium } from "@playwright/test";
import process from "node:process";
import { log } from "node:console";
import { fresh } from "../packages/core/profile.ts";

const origin = process.env.LT_TOUR_ORIGIN || "http://127.0.0.1:4173";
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
      serviceWorkers: "block",
    });
    const page = await context.newPage();
    const profile = fresh("market");
    profile.settings.reducedMotion = true;
    await page.addInitScript((profile) => {
      if (!globalThis.localStorage.getItem("lingotrip:profile:v1"))
        globalThis.localStorage.setItem(
          "lingotrip:profile:v1",
          JSON.stringify(profile),
        );
    }, profile);
    await page.goto(origin + "/?layered=market&marketLayout=polish");
    const stage = page.getByRole("region", { name: "Thế giới trò chơi" });
    await stage.locator("canvas[data-market-layout=polish]").waitFor();
    const cdp = await context.newCDPSession(page);
    await cdp.send("Performance.enable");
    const travel = async (label, destination) => {
      await page
        .getByRole("button", { name: "Tương tác quanh đây", exact: true })
        .click();
      await page
        .getByRole("dialog", { name: "Tương tác quanh đây" })
        .getByRole("button", { name: label, exact: true })
        .click();
      await page.locator(`[data-world="${destination}"] canvas`).waitFor();
      await page
        .getByRole("button", { name: "Tương tác quanh đây", exact: true })
        .waitFor();
    };
    for (let round = 0; round <= 6; round++) {
      await travel("Về ngõ Hutong", "hutong");
      await travel("Đi chợ địa phương", "market");
      await stage.locator("canvas[data-market-layout=polish]").waitFor();
      await page.waitForTimeout(225);
      await cdp.send("HeapProfiler.collectGarbage");
      const { metrics } = await cdp.send("Performance.getMetrics");
      const read = (name) => metrics.find((m) => m.name === name)?.value;
      log(
        JSON.stringify({
          device,
          round,
          heapBytes: read("JSHeapUsedSize"),
          nodes: read("Nodes"),
          documentCount: read("Documents"),
          canvases: await stage.locator("canvas").count(),
        }),
      );
    }
    await context.close();
  }
} finally {
  await browser.close();
}
