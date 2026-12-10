import { strict as assert } from "node:assert";
import { mkdir, writeFile } from "node:fs/promises";
import { devices, chromium } from "@playwright/test";

const origin = process.argv[2] ?? "http://127.0.0.1:4282";
const output = process.argv[3];
if (!output) throw new Error("Supply evidence directory");
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_BIN || undefined,
  args: ["--no-sandbox"],
});
const rows = [];
try {
  for (const mobile of [false, true]) {
    const profile = mobile
      ? { ...devices["Pixel 7"], viewport: { width: 375, height: 812 }, deviceScaleFactor: 1 }
      : { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 };
    for (const style of ["original", "b"]) {
      for (let repetition = 1; repetition <= 3; repetition += 1) {
        const c = await browser.newContext({ ...profile, serviceWorkers: "block" });
        const p = await c.newPage();
        const errors = [];
        p.on("pageerror", (e) => errors.push(String(e)));
        const answer = await p.goto(origin + "/?visual-pilot=restaurant-" + style);
        assert.equal(answer.status(), 200);
        const stage = p.getByRole("region", { name: "Thế giới trò chơi" });
        const canvas = stage.locator('canvas[data-scene="restaurant"][data-renderer="layered"]');
        await canvas.waitFor({ state: "visible" });
        const readyMs = await p.evaluate(() => Math.round(performance.now()));
        assert.equal(await canvas.getAttribute("data-visual-pilot"), style === "b" ? "restaurant-b" : null);
        assert.equal(await stage.getAttribute("data-position"), "5.25,8.75");
        assert.equal(
          await p.locator("main.app").getAttribute("data-visual-hud"),
          style === "b" ? "restaurant-3d" : null,
        );
        assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        const loaded = await p.evaluate(() => performance.getEntriesByType("resource").map((e) => e.name).filter((url) => url.includes("/art/restaurant-pilot/")));
        assert.equal(new Set(loaded).size, style === "b" ? 7 : 0);
        const selected = p.getByRole("navigation", { name: "So sánh đồ họa" }).locator("[aria-current=true]");
        assert.equal(await selected.textContent(), style === "b" ? "Thử 3D" : "Bản hiện tại");
        const frame = await p.evaluate(() => new Promise((resolve) => {
          let last;
          const a = [];
          function tick(now) {
            if (last !== undefined) a.push(now - last);
            last = now;
            if (a.length < 120) requestAnimationFrame(tick);
            else {
              a.sort((a,b) => a-b);
              resolve(Math.round(a[113] * 10) / 10);
            }
          }
          requestAnimationFrame(tick);
        }));
        if (repetition === 1) {
          await p.screenshot({ path: `${output}/${mobile ? "375" : "desktop"}-${style}.jpg`, type: "jpeg", quality: 78 });
          const flip = style === "b" ? "Bản hiện tại" : "Thử 3D";
          await p.getByRole("link", { name: flip, exact: true }).click();
          await canvas.waitFor({ state: "visible" });
          assert.equal(await selected.textContent(), flip);
          assert.equal(await stage.getAttribute("data-position"), "5.25,8.75");
          assert.equal(await canvas.getAttribute("data-visual-pilot"), style === "b" ? null : "restaurant-b");
        }
        assert.deepEqual(errors, []);
        rows.push({ mobile, style, repetition, readyMs, idleRafP95Ms: frame, assets: new Set(loaded).size });
        await c.close();
      }
    }
  }
} finally {
  await browser.close();
}
await writeFile(output + "/package-check.json", JSON.stringify(rows, null, 2) + "\n");
console.log(rows);
