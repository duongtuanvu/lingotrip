import { expect, test, type Page } from "@playwright/test";
import { beihaiPark } from "../../apps/web/src/beihai-park.ts";
import { palaceCourtyard } from "../../apps/web/src/palace-courtyard.ts";
import {
  surfaceCamera,
  surfaceProject,
  surfaceScale,
  worldSurface,
} from "../../apps/web/src/world-perspective.ts";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { worldById } from "../../packages/core/content.ts";
import { fresh } from "../../packages/core/profile.ts";
import { type Point } from "../../packages/core/world.ts";

const palace = palaceCourtyard(worldById.get("palace")!);
const byId = (id: string) => palace.entities.find((e) => e.id === id)!;
const stage = (page: Page) =>
  page.getByRole("region", { name: "Thế giới trò chơi" });
const canvas = (page: Page) => stage(page).locator("canvas");
async function input(page: Page, mobile: boolean, p: Point, lift = 0) {
  const c = canvas(page),
    r = (await c.boundingBox())!,
    a = layerProject(p);
  const read = async (n: string) =>
    Number(await c.getAttribute("data-camera-" + n));
  const z = await read("zoom");
  const x = r.x + r.width / 2 + (a.x - (await read("x"))) * z;
  const y = r.y + r.height / 2 + (a.y - lift - (await read("y"))) * z;
  expect(x).toBeGreaterThan(r.x);
  expect(x).toBeLessThan(r.x + r.width);
  expect(y).toBeGreaterThan(r.y);
  expect(y).toBeLessThan(r.y + r.height);
  if (mobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}
async function seed(page: Page, map: string, position?: Point) {
  const profile = fresh(map);
  await page.addInitScript(
    (p) => {
      if (!localStorage.getItem("lingotrip:profile:v1"))
        localStorage.setItem("lingotrip:profile:v1", JSON.stringify(p));
    },
    {
      ...profile,
      name: "An Nhiên",
      position: position ?? profile.position,
      settings: { ...profile.settings, reducedMotion: true },
    },
  );
}
async function walk(page: Page, mobile: boolean, p: Point) {
  await input(page, mobile, p);
  await expect
    .poll(
      async () => {
        const [x, y] = (await stage(page).getAttribute("data-position"))!
          .split(",")
          .map(Number);
        return Math.hypot(x - p.x, y - p.y);
      },
      { timeout: 9000 },
    )
    .toBeLessThan(0.18);
}

for (const art of ["original", "cartoon"] as const) {
  test.describe(art, () => {
    const style = (path: string) =>
      `${path}${path.includes("?") ? "&" : "?"}visual-style=${art === "original" ? "classic" : "cartoon"}`;
    const layered = async (page: Page) => {
      await expect(canvas(page)).toHaveAttribute("data-renderer", "layered", {
        timeout: 12000,
      });
      const where = await stage(page).getAttribute("data-world");
      if (where === "palace" && art === "cartoon") {
        await expect(canvas(page)).toHaveAttribute(
          "data-palace-art",
          "cartoon",
        );
      } else {
        await expect(canvas(page)).not.toHaveAttribute(
          "data-palace-art",
          "cartoon",
        );
      }
    };
    test("Palace courtyard preserves the docent and exhibits with open two-axis exploration", async ({
      page,
      isMobile,
    }) => {
      test.setTimeout(45_000);
      await seed(page, "palace", { x: 7.9, y: 7.55 });
      await page.goto(style("/?mode=travel"));
      await layered(page);
      await walk(page, isMobile, { x: 7.9, y: 5.5 });
      const out = process.env.LINGOTRIP_PALACE_COURT_EVIDENCE;
      if (out)
        await page.screenshot({
          path:
            out +
            "/" +
            (isMobile ? "375" : "desktop") +
            `-palace-courtyard-${art}.jpg`,
          type: "jpeg",
          quality: 84,
        });
      await walk(page, isMobile, { x: 8.95, y: 6.7 });
      await input(page, isMobile, byId("xu"), 37);
      await expect(
        page.getByRole("dialog", { name: "Hứa Lan", exact: true }),
      ).toBeVisible({ timeout: 11000 });
      await page.getByRole("button", { name: "Đóng", exact: true }).click();
      await walk(page, isMobile, { x: 7.5, y: 7.2 });
      await walk(page, isMobile, { x: 5.4, y: 7.35 });
      await input(page, isMobile, byId("display-cabinet"), 25);
      await expect(
        page.getByRole("dialog", { name: "Tủ kính trưng bày", exact: true }),
      ).toBeVisible({ timeout: 11000 });
    });

    test("Palace opens from Beihai, reloads at the gate and exits by touching its physical post", async ({
      page,
      isMobile,
    }) => {
      test.setTimeout(45_000);
      await seed(page, "beihai");
      await page.goto(style("/?beihai=legacy"));
      await expect(stage(page)).toHaveAttribute("data-world", "beihai");
      await expect(canvas(page)).toHaveAttribute(
        "data-renderer",
        "perspective",
        { timeout: 12000 },
      );
      await page
        .getByRole("button", { name: "Bản đồ hành trình", exact: true })
        .click();
      await page
        .getByRole("button", { name: "Đến khu Cố Cung", exact: true })
        .click();
      await expect(stage(page)).toHaveAttribute("data-world", "palace");
      await layered(page);
      await expect(stage(page)).toHaveAttribute("data-position", "7.90,11.86");
      await page.reload();
      await expect(stage(page)).toHaveAttribute("data-position", "7.90,11.86");
      await layered(page);
      await walk(page, isMobile, { x: 7.9, y: 9.35 });
      const gate = byId("back-palace");
      await input(page, isMobile, { x: gate.x - 0.73, y: gate.y + 0.31 }, 27);
      await expect(stage(page)).toHaveAttribute("data-world", "beihai", {
        timeout: 12000,
      });
    });

    test("layered Beihai and Palace connect through both physical gates", async ({
      page,
      isMobile,
    }) => {
      test.setTimeout(45_000);
      const park = beihaiPark(worldById.get("beihai")!);
      const parkGate = park.entities.find(
        (entity) => entity.id === "go-palace",
      )!;
      await seed(page, "beihai", { x: 11.11, y: 11.25 });
      await page.goto(style("/?mode=travel"));
      await layered(page);
      await input(page, isMobile, parkGate, 39);
      await expect(stage(page)).toHaveAttribute("data-world", "palace", {
        timeout: 12000,
      });
      await expect(stage(page)).toHaveAttribute("data-position", "7.90,11.86");
      await layered(page);
      await walk(page, isMobile, { x: 7.9, y: 9.35 });
      const gate = byId("back-palace");
      await input(page, isMobile, { x: gate.x - 0.73, y: gate.y + 0.31 }, 27);
      await expect(stage(page)).toHaveAttribute("data-world", "beihai", {
        timeout: 12000,
      });
      await expect(stage(page)).toHaveAttribute("data-position", "13.86,10.40");
      await layered(page);
    });

    test("Palace restores a courtyard-only save offline and keeps the earlier URL and legacy renderer", async ({
      page,
      context,
    }) => {
      test.setTimeout(55_000);
      await seed(page, "palace", { x: 5.5, y: 6.75 });
      await page.goto(style("/?palace=layered"));
      const guest = page.getByRole("button", { name: "Hồ sơ lữ khách" });
      await layered(page);
      await expect(stage(page)).toHaveAttribute("data-position", "5.50,6.75");
      await page.evaluate(async () => {
        await navigator.serviceWorker.ready;
      });
      await page.goto(style("/?mode=travel"));
      await expect
        .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller))
        .toBe(true);
      await context.setOffline(true);
      await page.reload();
      await layered(page);
      await expect(stage(page)).toHaveAttribute("data-world", "palace");
      await expect(stage(page)).toHaveAttribute("data-position", "5.50,6.75");
      await expect(guest).toContainText("An Nhiên");
      await context.setOffline(false);
      if (art === "cartoon") {
        await page.goto("/?visual-style=cartoon&palaceArt=original");
        await expect(canvas(page)).toHaveAttribute("data-renderer", "layered", {
          timeout: 12000,
        });
        await expect(canvas(page)).not.toHaveAttribute(
          "data-palace-art",
          "cartoon",
        );
        await expect(stage(page)).toHaveAttribute("data-position", "5.50,6.75");
      }
      await page.goto(style("/?palace=legacy"));
      await expect(canvas(page)).toHaveAttribute(
        "data-renderer",
        "perspective",
        { timeout: 12000 },
      );
      await expect(stage(page)).toHaveAttribute("data-world", "palace");
      await expect(stage(page)).toHaveAttribute("data-position", "8.50,9.60");
      await expect(guest).toContainText("An Nhiên");
    });

    test("the original Beihai sign directly opens default Palace and returns to the legacy park landing", async ({
      page,
      isMobile,
    }) => {
      test.setTimeout(45_000);
      const park = worldById.get("beihai")!;
      const start = { x: 11, y: 8.5 };
      const surface = worldSurface(park.id)!;
      const entrance = park.entities.find((e) => e.id === "go-palace")!;
      await seed(page, park.id, start);
      await page.goto(style("/?beihai=legacy"));
      const c = canvas(page);
      await expect(c).toHaveAttribute("data-renderer", "perspective", {
        timeout: 12000,
      });
      await c.scrollIntoViewIfNeeded();
      const rect = (await c.boundingBox())!;
      const camera = surfaceCamera(
        rect.width,
        rect.height,
        surface,
        surfaceProject(start, park, surface).x,
      );
      const p = surfaceProject(entrance, park, surface);
      const x = rect.x + rect.width / 2 + (p.x - camera.x) * camera.zoom;
      const y =
        rect.y +
        rect.height / 2 +
        (p.y - 30 * surfaceScale(p.y, surface) - camera.y) * camera.zoom;
      if (isMobile) await page.touchscreen.tap(x, y);
      else await page.mouse.click(x, y);
      await expect(stage(page)).toHaveAttribute("data-world", "palace", {
        timeout: 12000,
      });
      await expect(stage(page)).toHaveAttribute("data-position", "7.90,11.86");
      await layered(page);
      const gate = byId("back-palace");
      await input(page, isMobile, { x: gate.x - 0.73, y: gate.y + 0.31 }, 27);
      await expect(stage(page)).toHaveAttribute("data-world", "beihai", {
        timeout: 12000,
      });
      await expect(c).toHaveAttribute("data-renderer", "perspective", {
        timeout: 12000,
      });
      await expect(stage(page)).toHaveAttribute("data-position", "7.10,9.10");
    });
  });
}
