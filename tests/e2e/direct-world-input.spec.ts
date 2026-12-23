import { expect, test, type Page } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";
import { worldById } from "../../packages/core/content.ts";
import { clickPerspectivePoint } from "./helpers/perspective-input.ts";
const world = worldById.get("pek-arrivals")!;
const stage = (page: Page) =>
  page.getByRole("region", { name: "Thế giới trò chơi" });

async function setup(page: Page, classic = false) {
  const profile = fresh(world.id);
  profile.settings.reducedMotion = true;
  await page.addInitScript(
    (p) => localStorage.setItem("lingotrip:profile:v1", JSON.stringify(p)),
    profile,
  );
  await page.goto(
    classic ? "/?mode=travel&view=classic&airport=legacy" : "/?mode=travel",
  );
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    classic ? "data-renderer" : "data-world3d",
    classic ? "perspective" : "pek-arrivals",
  );
}

test("click or tap the floor to walk; tap the actual NPC and object to open each", async ({
  page,
  isMobile,
}, info) => {
  if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
  // These canvas projections belong to the painted airport, not Three.js.
  await setup(page, true);
  const before = await stage(page).getAttribute("data-position");
  const clearFloor = { x: 8.05, y: 11.65 };
  await clickPerspectivePoint(page, stage(page), world, isMobile, clearFloor);
  await expect(stage(page)).not.toHaveAttribute("data-position", before!);
  await expect
    .poll(
      async () => {
        const [x, y] = (await stage(page).getAttribute("data-position"))!
          .split(",")
          .map(Number);
        return Math.hypot(x - clearFloor.x, y - clearFloor.y);
      },
      { timeout: 12_000 },
    )
    .toBeLessThan(0.25);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  // Reload a fresh spawn for exact coordinates in both input modes.
  await page.reload();
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    "perspective",
  );
  await clickPerspectivePoint(
    page,
    stage(page),
    world,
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
  await clickPerspectivePoint(
    page,
    stage(page),
    world,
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
