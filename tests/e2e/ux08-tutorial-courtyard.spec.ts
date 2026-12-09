import { expect, test } from "@playwright/test";
import {
  canvas,
  capture,
  entity,
  seed,
  stage,
  tap,
} from "../fixtures/ux08-tutorial-courtyard.ts";

test("physical station door leads out of the courtyard and the original return link lands outside", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(55_000);
  await seed(page, { x: 6.45, y: 4.74 });
  await page.goto("/?tutorialStation=legacy");
  await expect(canvas(page)).toHaveAttribute("data-renderer", "layered");
  await capture(page, isMobile, "station");
  await tap(page, isMobile, entity("station-door"), { x: 0, y: -35 });
  await expect(stage(page)).toHaveAttribute("data-world", "station");
  await expect(canvas(page)).toHaveAttribute("data-renderer", "perspective");
  await page.getByRole("button", { name: "Tương tác quanh đây" }).click();
  await page.getByRole("button", { name: "Về sân ga", exact: true }).click();
  await expect(stage(page)).toHaveAttribute("data-world", "courtyard");
  await expect(stage(page)).toHaveAttribute("data-position", "6.45,4.74");
});

test("the default courtyard door reaches the opt-in station and returns through its physical gate", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(60_000);
  await seed(page, { x: 6.45, y: 4.74 });
  await page.goto("/?tutorialStation=layered");
  await expect(canvas(page)).toHaveAttribute("data-renderer", "layered");
  await tap(page, isMobile, entity("station-door"), { x: 0, y: -35 });
  await expect(stage(page)).toHaveAttribute("data-world", "station");
  await expect(canvas(page)).toHaveAttribute("data-renderer", "layered");
  await expect(stage(page)).toHaveAttribute("data-position", "2.10,7.55");
  await tap(page, isMobile, { x: 1.42, y: 8.81 }, { x: 0, y: -32 });
  await expect(stage(page)).toHaveAttribute("data-world", "courtyard");
  await expect(canvas(page)).toHaveAttribute("data-renderer", "layered");
  await expect(stage(page)).toHaveAttribute("data-position", "6.45,4.74");
});
test("a new guest still begins at the Beijing airport", async ({ page }) => {
  await page.goto("/");
  await expect(stage(page)).toHaveAttribute("data-world", "pek-arrivals");
  await expect(canvas(page)).toHaveAttribute("data-scene", "pek-arrivals");
});
