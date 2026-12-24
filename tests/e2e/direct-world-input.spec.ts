import { expect, test, type Page } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";
import { worldById } from "../../packages/core/content.ts";
import {
  surfaceCamera,
  surfaceProject,
  surfaceScale,
  worldSurface,
} from "../../apps/web/src/world-perspective.ts";
import type { Point } from "../../packages/core/world.ts";

const world = worldById.get("pek-arrivals")!;
const surface = worldSurface(world.id)!;
const stage = (page: Page) =>
  page.getByRole("region", { name: "Thế giới trò chơi" });

async function setup(page: Page, legacy = false) {
  const profile = fresh(world.id);
  profile.settings.reducedMotion = true;
  await page.addInitScript(
    (p) => localStorage.setItem("lingotrip:profile:v1", JSON.stringify(p)),
    profile,
  );
  await page.goto(legacy ? "/?airport=legacy" : "/?mode=travel");
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    legacy ? "perspective" : "layered",
  );
}

async function clickAt(page: Page, touch: boolean, point: Point, marker = 0) {
  const canvas = stage(page).locator("canvas");
  await canvas.scrollIntoViewIfNeeded();
  const box = await canvas.boundingBox();
  if (!box) throw new Error("Missing world canvas");
  const xy = (await stage(page).getAttribute("data-position"))!
    .split(",")
    .map(Number);
  const view = surfaceProject({ x: xy[0], y: xy[1] }, world, surface);
  const camera = surfaceCamera(box.width, box.height, surface, view.x);
  const spot = surfaceProject(point, world, surface);
  const posX = box.x + box.width / 2 + (spot.x - camera.x) * camera.zoom;
  const posY =
    box.y +
    box.height / 2 +
    (spot.y -
      marker * surfaceScale(spot.y, surface) -
      (marker ? 6 : 0) -
      camera.y) *
      camera.zoom;
  if (touch) await page.touchscreen.tap(posX, posY);
  else await page.mouse.click(posX, posY);
}

test("legacy airport projection opens actual NPC and object with click or tap", async ({
  page,
  isMobile,
}, info) => {
  if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
  await setup(page, true);
  const before = await stage(page).getAttribute("data-position");
  await clickAt(page, isMobile, { x: 8, y: 10 });
  await expect(stage(page)).not.toHaveAttribute("data-position", before!);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  // Reload a fresh spawn for exact coordinates in both input modes.
  await page.reload();
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    "perspective",
  );
  await clickAt(
    page,
    isMobile,
    world.entities.find((e) => e.id === "mei")!,
    84,
  );
  await expect(
    page.getByRole("dialog", { name: "Lý Mai", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Tiếp tục chuyến đi" }).click();
  await page.reload();
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    "perspective",
  );
  // The latest IndexedDB snapshot may have saved a position near Lý Mai.
  // The low-motion camera coordinate is recomputed from that current position.
  await clickAt(
    page,
    isMobile,
    world.entities.find((e) => e.id === "bags-info")!,
    61,
  );
  await expect(
    page.getByRole("dialog", { name: "Biển nhận hành lý", exact: true }),
  ).toBeVisible();
  await page.screenshot({ path: info.outputPath("direct-object.png") });
});

test("closing Nearby cancels the pending target instead of opening baggage help", async ({
  page,
  isMobile,
}) => {
  if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
  await setup(page);
  const nearby = page.getByRole("button", { name: "Tương tác quanh đây" });
  await nearby.click();
  await page
    .getByRole("button", { name: "Biển nhận hành lý", exact: true })
    .evaluate((button) => {
      if (!(button instanceof HTMLButtonElement))
        throw new Error("Missing object button");
      button.click();
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          document
            .querySelector<HTMLButtonElement>(
              'button[aria-label="Tương tác quanh đây"]',
            )
            ?.click();
        }),
      );
    });
  await expect(
    page.getByRole("heading", { name: "Tương tác quanh đây" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Đóng", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  // Wait longer than the walking time from spawn to baggage help. Nothing should reopen.
  await page.waitForTimeout(1200);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
