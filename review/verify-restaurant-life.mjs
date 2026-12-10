import assert from "node:assert/strict";
import { stat } from "node:fs/promises";
import { resolve, extname } from "node:path";
import { devices, chromium } from "@playwright/test";
import { fresh } from "../packages/core/profile.ts";
import { layerProject } from "../apps/web/src/layered-market.ts";
const root = process.argv[2],
  url = "http://localhost:4478/";
const browser = await chromium.launch({
  executablePath: "/tmp/chromium",
  args: ["--no-sandbox"],
});
const mime = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "application/javascript",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".png": "image/png",
  ".woff2": "font/woff2",
};
try {
  for (const mobile of [false, true]) {
    const c = await browser.newContext(
      mobile
        ? {
            ...devices["Pixel 7"],
            viewport: { width: 375, height: 812 },
            deviceScaleFactor: 1,
            serviceWorkers: "block",
          }
        : { viewport: { width: 1280, height: 900 }, serviceWorkers: "block" },
    );
    const p = await c.newPage();
    p.setDefaultTimeout(8000);
    await p.route(url + "**", async (r) => {
      let n = new URL(r.request().url()).pathname;
      if (n.startsWith("/api"))
        return r.fulfill({
          status: 404,
          contentType: "application/json",
          body: "{}",
        });
      const f = resolve(root, n.slice(1) || "index.html");
      if (!(await stat(f).catch(() => null))?.isFile())
        return r.fulfill({ status: 404 });
      return r.fulfill({ status: 200, path: f, contentType: mime[extname(f)] });
    });
    const profile = fresh("restaurant");
    profile.position = mobile ? { x: 2.42, y: 3.49 } : { x: 5.25, y: 8.75 };
    if (mobile) profile.avatar = "traveler-male";
    const errors = [];
    p.on("pageerror", (e) => errors.push(String(e)));
    await p.addInitScript((v) => {
      if (!localStorage.getItem("lingotrip:profile:v1"))
        localStorage.setItem("lingotrip:profile:v1", JSON.stringify(v));
    }, profile);
    await p.goto(url + "?visual-style=cartoon");
    const cv = p.locator("canvas[data-scene=restaurant]");
    const stage = p.locator(".stage");
    const hit = mobile ? "tap" : "click";
    const btn = (name) => p.getByRole("button", { name, exact: true });
    await cv.waitFor();
    await stage.evaluate((el) =>
      el.scrollIntoView({ block: "center", behavior: "instant" }),
    );
    const layout = () =>
      p.evaluate(() => {
        const stage = document.querySelector(".stage").getBoundingClientRect();
        const footer = document.querySelector(".hud").getBoundingClientRect();
        return [
          scrollY,
          stage.top,
          stage.height,
          footer.top,
          document.documentElement.scrollHeight,
        ];
      });
    const originalLayout = await layout();
    const fixtureCard = p.locator(".restaurant-meal-dock");
    // Match an actual pointer/touch instead of letting Locator scroll an
    // element into view (which could mask or introduce a document jump).
    const press = async (name) => {
      const target = fixtureCard.getByRole("button", {
        name,
        exact: typeof name === "string",
      });
      await target.waitFor();
      const point = await target.evaluate((el) => {
        const r = el.getBoundingClientRect();
        const x = r.x + r.width / 2,
          y = r.y + r.height / 2;
        return el.contains(document.elementFromPoint(x, y)) ? { x, y } : null;
      });
      assert(
        point,
        `Meal action must be accessible without scrolling: ${name}`,
      );
      if (mobile) await p.touchscreen.tap(point.x, point.y);
      else await p.mouse.click(point.x, point.y);
    };

    const equalLayout = async () =>
      assert.deepEqual(await layout(), originalLayout);
    const fitsStage = async () => {
      await fixtureCard.waitFor();
      const a = await stage.boundingBox();
      const b = await fixtureCard.boundingBox();
      assert(b.x >= a.x && b.y >= a.y, "meal card begins inside stage");
      assert(
        b.x + b.width <= a.x + a.width && b.y + b.height <= a.y + a.height,
        "meal card ends inside stage",
      );
    };
    const seat = () => btn("Tìm ghế ngồi")[hit]();
    if (mobile) {
      await p.waitForFunction(
        () => !!document.querySelector("canvas")?.dataset.cameraZoom,
      );
      const box = await cv.boundingBox();
      const [cx, cy, z] = await Promise.all(
        ["x", "y", "zoom"].map((n) =>
          cv.getAttribute("data-camera-" + n).then(Number),
        ),
      );
      const chair = layerProject({ x: 3.2, y: 3.6 });
      const x = box.x + box.width / 2 + (chair.x - cx) * z;
      const y = box.y + box.height / 2 + (chair.y - 21 - cy) * z;
      await p.touchscreen.tap(x, y);
    } else await seat();
    await p.waitForFunction(
      () => !!document.querySelector("canvas")?.dataset.pilotSeat,
    );
    await fitsStage();
    await equalLayout();
    console.log("seat arrived", mobile);
    const anchored = await stage.getAttribute("data-position");
    if (!mobile) {
      await p.keyboard.down("D");
      await p.waitForTimeout(280);
      await p.keyboard.up("D");
    }
    assert.equal(await stage.getAttribute("data-position"), anchored);
    await press("Gọi nhân viên");
    await fitsStage();
    await equalLayout();
    const menu = await fixtureCard.boundingBox();
    await btn("Phóng to")[hit]();
    await p.waitForFunction(({ x, y }) => {
      const rect = document
        .querySelector(".restaurant-meal-dock")
        .getBoundingClientRect();
      return Math.abs(rect.x - x) > 1 || Math.abs(rect.y - y) > 1;
    }, menu);
    await fitsStage();
    await equalLayout();
    await btn("Thu nhỏ")[hit]();
    await p.waitForTimeout(220);
    await equalLayout();
    if (process.env.LINGO_SHOTS)
      await p.screenshot({
        path:
          process.env.LINGO_SHOTS +
          (mobile ? "/menu-mobile.jpg" : "/menu-desktop.jpg"),
        quality: 90,
      });
    assert(
      await fixtureCard.evaluate(
        (el) => el.scrollHeight <= el.clientHeight + 1,
      ),
      "both meal options are visible at default zoom",
    );
    console.log("server called without page shift", mobile);
    const dish = mobile ? "Một bát mì bò" : "Một đĩa sủi cảo";
    await press(new RegExp(dish));
    await press("Nhận món");
    await equalLayout();
    console.log("dish served", mobile);
    await p.waitForFunction(
      () => !!document.querySelector("canvas")?.dataset.pilotPlate,
    );
    if (process.env.LINGO_SHOTS)
      await p.screenshot({
        path:
          process.env.LINGO_SHOTS +
          (mobile ? "/life-mobile.jpg" : "/life-desktop.jpg"),
        fullPage: false,
        quality: 89,
      });
    await press("Ăn món đã gọi");
    await p.waitForFunction(
      () => document.querySelector("canvas")?.dataset.pilotAction === "eat",
    );
    await press("Xin tính tiền");
    await equalLayout();
    await p.reload();
    await seat();
    await fitsStage();
    await stage.evaluate((el) =>
      el.scrollIntoView({ block: "center", behavior: "instant" }),
    );
    const billLayout = await layout();
    console.log("bill resumed", mobile);
    const price = mobile ? 24 : 18;
    await press(`Thanh toán ${price} CNY`);
    await p
      .getByRole("status")
      .filter({ hasText: `Đã thanh toán: ${price} CNY` })
      .waitFor();
    assert.deepEqual(await layout(), billLayout);
    const wallet = async () =>
      p.evaluate(() => {
        const saved = JSON.parse(
          localStorage.getItem("lingotrip:rpg:inventory:beijing:v1"),
        );
        return [
          saved.stock.fen,
          saved.stock.wallet.filter((x) => x.id.startsWith("restaurant-meal-"))
            .length,
        ];
      });
    assert.deepEqual(await wallet(), [30000 - price * 100, 1]);
    await p.reload();
    await seat();
    await p
      .getByRole("status")
      .filter({ hasText: `Đã thanh toán: ${price} CNY` })
      .waitFor();
    assert.deepEqual(await wallet(), [30000 - price * 100, 1]);
    await stage.evaluate((el) =>
      el.scrollIntoView({ block: "center", behavior: "instant" }),
    );
    const seatedLayout = await layout();
    await press("Đứng dậy");
    assert.deepEqual(await layout(), seatedLayout);
    await btn("Chào Cao Giai")[hit]();
    const greet = p.locator(".restaurant-greeting-dock");
    await greet.waitFor({ state: "visible" });
    await btn("Vẫy tay chào")[hit]();
    await p.waitForFunction(
      () => document.querySelector("canvas")?.dataset.pilotGreeting === "wave",
    );
    await btn("Ngỏ lời bắt tay")[hit]();
    assert.equal(await greet.getAttribute("data-greeting-phase"), "accepted");
    await btn("Bắt tay")[hit]();
    await p.waitForFunction(
      () =>
        document.querySelector("canvas")?.dataset.pilotGreeting === "handshake",
    );
    assert.equal(await greet.getAttribute("data-greeting-phase"), "shaken");
    await p.getByRole("link", { name: "Bản hiện tại", exact: true }).click();
    await cv.waitFor();
    assert.equal(await btn("Tìm ghế ngồi").count(), 0);
    assert.equal(await p.locator(".restaurant-meal-dock").count(), 0);
    assert.equal(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
    );
    // Legacy forces a separate renderer even if the tour's global Cartoon
    // selection remains in the address bar.
    await p.goto(url + "?visual-style=cartoon&restaurant=legacy");
    await cv.waitFor();
    await p.waitForFunction(
      () =>
        document.querySelector("canvas[data-scene=restaurant]")?.dataset
          .renderer === "perspective",
    );
    assert.equal(await btn("Tìm ghế ngồi").count(), 0);
    assert.deepEqual(errors, []);
    console.log(
      "PASS seats, meal, wallet, reload, greeting, original",
      mobile ? "mobile 375" : "desktop",
    );
    await c.close();
  }
} finally {
  await browser.close();
}
