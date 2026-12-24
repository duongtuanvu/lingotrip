import { expect, test, type Page } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { designMarketFloor } from "../../apps/web/src/market-floor-plan.ts";
import { worldById } from "../../packages/core/content.ts";
import type { Point } from "../../packages/core/world.ts";
import { clearWordCard } from "./helpers/life-object.ts";

const stage = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
const floor = designMarketFloor(worldById.get("market")!);
async function tap(page: Page, mobile: boolean, to: Point, lift = 0) {
  const canvas = stage(page).locator("canvas");
  await expect(canvas).toHaveAttribute("data-camera-zoom", /\d/);
  await canvas.scrollIntoViewIfNeeded();
  const box = (await canvas.boundingBox())!;
  const cam = await canvas.evaluate((el) => ({
    x: Number(el.dataset.cameraX),
    y: Number(el.dataset.cameraY),
    z: Number(el.dataset.cameraZoom),
  }));
  const p = layerProject(to);
  const at = {
    x: box.x + box.width / 2 + (p.x - cam.x) * cam.z,
    y: box.y + box.height / 2 + (p.y - cam.y - lift) * cam.z,
  };
  await clearWordCard(page, at);
  expect(
    await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.tagName,
      at,
    ),
  ).toBe("CANVAS");
  if (mobile) await page.touchscreen.tap(at.x, at.y);
  else await page.mouse.click(at.x, at.y);
}
async function walk(page: Page, mobile: boolean, points: Point[]) {
  for (const p of points) {
    await tap(page, mobile, p);
    await expect
      .poll(
        async () => {
          const [x, y] = (await stage(page).getAttribute("data-position"))!
            .split(",")
            .map(Number);
          return Math.hypot(x - p.x, y - p.y);
        },
        { timeout: 12000 },
      )
      .toBeLessThan(0.24);
  }
}

test("existing market reaches the real garlic shelf, then scales, packing and Sun without buying", async ({
  page,
  isMobile,
}, info) => {
  test.setTimeout(78000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    const profile = "lingotrip:life:character:v1:china";
    const walk = "lingotrip:life:walk:v1:china";
    if (!localStorage.getItem(profile))
      localStorage.setItem(
        profile,
        JSON.stringify({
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
        }),
      );
    if (!localStorage.getItem(walk))
      localStorage.setItem(
        walk,
        JSON.stringify({
          version: 1,
          walk: { world: "market", position: { x: 2.75, y: 9.75 } },
        }),
      );
  });
  await page.goto("/?life=walk&destination=china");
  const scene = stage(page).locator("canvas");
  await expect(scene).toHaveAttribute("data-scene", "market");
  await expect(scene).toHaveAttribute("data-renderer", "layered");
  const readInventoryKeys = () =>
    page.evaluate(() => [
      localStorage.getItem("lingotrip:life:wallet:v1:china"),
      localStorage.getItem("lingotrip:rpg:inventory:beijing:v1"),
    ]);
  const saved = await readInventoryKeys();
  const reach = async (id: string, lift: number) => {
    const e = floor.entities.find(({ id: key }) => id === key)!;
    const approach = floor.navigation!.approaches[id];
    await tap(page, isMobile, e, lift);
    await expect(
      page.getByRole("status").filter({ hasText: e.label! }),
    ).toBeVisible({ timeout: 10000 });
    await expect
      .poll(async () => {
        const [x, y] = (await stage(page).getAttribute("data-position"))!
          .split(",")
          .map(Number);
        return Math.hypot(x - approach.x, y - approach.y);
      })
      .toBeLessThan(0.2);
  };
  await walk(page, isMobile, [
    { x: 5.25, y: 10.25 },
    { x: 7.5, y: 10.4 },
    { x: 10, y: 11.25 },
    { x: 11.75, y: 13.05 },
  ]);
  await reach("aromatics", 19);
  await stage(page).screenshot({
    path: info.outputPath("market-aromatics.png"),
    scale: "css",
  });
  await walk(page, isMobile, [
    { x: 11.5, y: 14.4 },
    { x: 12.25, y: 13.8 },
    { x: 13.75, y: 14.35 },
  ]);
  await reach("market-scale", 19);
  await walk(page, isMobile, [{ x: 15.45, y: 13.85 }]);
  await reach("packing-station", 19);
  await walk(page, isMobile, [
    { x: 15.25, y: 12.65 },
    { x: 14.85, y: 10.0 },
    { x: 11.85, y: 10.65 },
    { x: 9.25, y: 9.85 },
  ]);
  await reach("sun", 34);
  await expect(
    page.getByRole("region", { name: "Thực hành logistics ở chợ" }),
  ).toHaveCount(0);
  expect(await readInventoryKeys()).toEqual(saved);
  await stage(page).screenshot({
    path: info.outputPath("market-after-garlic-services.png"),
    scale: "css",
  });
});
