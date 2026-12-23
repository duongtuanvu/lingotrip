import { expect, test, type Page } from "@playwright/test";
import { worldById } from "../../packages/core/content.ts";
import { fresh } from "../../packages/core/profile.ts";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import {
  surfaceCamera,
  surfaceProject,
  surfaceScale,
  worldSurface,
} from "../../apps/web/src/world-perspective.ts";
import {
  convenienceDeparture,
  convenienceEntry,
  convenienceInterior,
} from "../../apps/web/src/convenience-interior.ts";

const stage = (page: Page) =>
  page.getByRole("region", { name: "Thế giới trò chơi" });
const shop = convenienceInterior(worldById.get("convenience")!);
async function seed(
  page: Page,
  world: string,
  position: { x: number; y: number },
) {
  const profile = { ...fresh(world), position, name: "An Nhiên" };
  profile.settings.reducedMotion = true;
  await page.addInitScript((p) => {
    if (!localStorage.getItem("lingotrip:profile:v1"))
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(p));
  }, profile);
}
const tap = (page: Page, m: boolean, x: number, y: number) =>
  m ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);
async function tapIndoor(
  page: Page,
  mobile: boolean,
  p: { x: number; y: number },
  raise = 0,
  dx = 0,
) {
  const canvas = stage(page).locator("canvas");
  await canvas.scrollIntoViewIfNeeded();
  const b = (await canvas.boundingBox())!;
  const at = layerProject(p),
    z = Number(await canvas.getAttribute("data-camera-zoom"));
  const x =
    b.x +
    b.width / 2 +
    (at.x + dx - Number(await canvas.getAttribute("data-camera-x"))) * z;
  const y =
    b.y +
    b.height / 2 +
    (at.y - raise - Number(await canvas.getAttribute("data-camera-y"))) * z;
  expect(x).toBeGreaterThan(b.x);
  expect(x).toBeLessThan(b.x + b.width);
  expect(y).toBeGreaterThan(b.y);
  expect(y).toBeLessThan(b.y + b.height);
  await tap(page, mobile, x, y);
}
test("physical door opens the Cartoon store and returns to the same pavement", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(48000);
  await seed(page, "dongcheng", convenienceDeparture);
  await page.goto(
    "/?mode=travel&view=classic&visual-style=cartoon&dongcheng=legacy",
  );
  const canvas = stage(page).locator("canvas");
  await expect(canvas).toHaveAttribute("data-renderer", "perspective");
  const outer = worldById.get("dongcheng")!,
    surface = worldSurface(outer.id)!;
  await canvas.scrollIntoViewIfNeeded();
  const b = (await canvas.boundingBox())!;
  const at = surfaceProject(
    outer.entities.find((e) => e.id === "to-shop")!,
    outer,
    surface,
  );
  const c = surfaceCamera(
    b.width,
    b.height,
    surface,
    surfaceProject(convenienceDeparture, outer, surface).x,
  );
  await tap(
    page,
    isMobile,
    b.x +
      b.width / 2 +
      (at.x + 28 * surfaceScale(at.y, surface) - c.x) * c.zoom,
    b.y +
      b.height / 2 +
      (at.y - 16 * surfaceScale(at.y, surface) - c.y) * c.zoom,
  );
  await expect(stage(page)).toHaveAttribute("data-world", "convenience");
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await expect(canvas).toHaveAttribute("data-convenience-art", "cartoon");
  await expect(stage(page)).toHaveAttribute(
    "data-position",
    `${convenienceEntry.x.toFixed(2)},${convenienceEntry.y.toFixed(2)}`,
  );
  await page.reload();
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await expect(canvas).toHaveAttribute("data-convenience-art", "cartoon");
  await tapIndoor(
    page,
    isMobile,
    shop.entities.find((e) => e.id === "back-shop")!,
    7,
    32,
  );
  await expect(stage(page)).toHaveAttribute("data-world", "dongcheng");
  await expect(canvas).not.toHaveAttribute("data-convenience-art", "cartoon");
});
test("Cartoon store aisles and physical card-terminal vocabulary remain accessible", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(48000);
  await seed(page, "convenience", { x: 4.7, y: 4.7 });
  await page.goto("/?mode=travel&view=classic&visual-style=cartoon");
  const canvas = stage(page).locator("canvas");
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await expect(canvas).toHaveAttribute("data-convenience-art", "cartoon");
  await expect(stage(page)).toHaveAttribute("data-position", "4.70,4.70");
  await page.reload();
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await expect(canvas).toHaveAttribute("data-convenience-art", "cartoon");
  await expect(stage(page)).toHaveAttribute("data-position", "4.70,4.70");
  const out = process.env.LINGOTRIP_CONVENIENCE_EVIDENCE;
  if (out)
    await page.screenshot({
      path: `${out}/${isMobile ? "375" : "desktop"}-convenience-cartoon.jpg`,
      type: "jpeg",
      quality: 78,
    });
  for (const p of [{ x: 6.45, y: 6.7 }]) {
    await tapIndoor(page, isMobile, p);
    await expect
      .poll(
        async () => {
          const [x, y] = (await stage(page).getAttribute("data-position"))!
            .split(",")
            .map(Number);
          return Math.hypot(x - p.x, y - p.y);
        },
        { timeout: 8000 },
      )
      .toBeLessThan(0.18);
  }
  if (out)
    await page.screenshot({
      path: `${out}/${isMobile ? "375" : "desktop"}-convenience-cartoon-checkout.jpg`,
      type: "jpeg",
      quality: 78,
    });
  await tapIndoor(
    page,
    isMobile,
    shop.entities.find((e) => e.id === "card-reader")!,
    36,
  );
  await expect(
    page.getByRole("dialog", { name: "Máy thanh toán và mã QR", exact: true }),
  ).toBeVisible();
});

test("Cartoon store restores offline and supports both explicit fallbacks", async ({
  page,
}) => {
  test.setTimeout(55000);
  await seed(page, "convenience", { x: 4.7, y: 4.7 });
  const canvas = stage(page).locator("canvas");
  await page.goto("/?mode=travel&view=classic&visual-style=cartoon");
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await expect(canvas).toHaveAttribute("data-convenience-art", "cartoon");
  await expect(stage(page)).toHaveAttribute("data-position", "4.70,4.70");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect
    .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller))
    .toBe(true);
  await page.context().setOffline(true);
  await page.reload();
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await expect(canvas).toHaveAttribute("data-convenience-art", "cartoon");
  await expect(stage(page)).toHaveAttribute("data-position", "4.70,4.70");
  await page.context().setOffline(false);
  await page.goto(
    "/?mode=travel&view=classic&visual-style=cartoon&convenience=layered&convenienceArt=original",
  );
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await expect(canvas).not.toHaveAttribute("data-convenience-art", "cartoon");
  await page.goto(
    "/?mode=travel&view=classic&visual-style=cartoon&convenience=legacy",
  );
  await expect(canvas).toHaveAttribute("data-renderer", "perspective");
  await expect(stage(page)).toHaveAttribute("data-world", "convenience");
  const spawn = worldById.get("convenience")!.spawn;
  await expect(stage(page)).toHaveAttribute(
    "data-position",
    `${spawn.x.toFixed(2)},${spawn.y.toFixed(2)}`,
  );
  await expect(
    page.getByRole("button", { name: "Hồ sơ lữ khách" }),
  ).toContainText("An Nhiên");
});
