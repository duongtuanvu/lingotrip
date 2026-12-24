import { expect, test, type Page } from "@playwright/test";
import {
  canvas,
  capture,
  closeTo,
  entity,
  seed,
  stage,
  tap,
} from "../fixtures/ux08-tutorial-courtyard.ts";

for (const art of ["original", "cartoon"] as const) {
  test.describe(art, () => {
    const url = (path: string) =>
      `${path}${path.includes("?") ? "&" : "?"}visual-style=${art === "original" ? "classic" : "cartoon"}`;
    const ready = async (page: Page) => {
      await expect(stage(page)).toHaveAttribute("data-world", "courtyard");
      await expect(canvas(page)).toHaveAttribute("data-renderer", "layered", {
        timeout: 12000,
      });
      if (art === "cartoon")
        await expect(canvas(page)).toHaveAttribute(
          "data-courtyard-art",
          "cartoon",
        );
      else
        await expect(canvas(page)).not.toHaveAttribute(
          "data-courtyard-art",
          "cartoon",
        );
    };
    test("physical station door leads out of the courtyard and the original return link lands outside", async ({
      page,
      isMobile,
    }) => {
      test.setTimeout(55_000);
      await seed(page, { x: 6.45, y: 4.74 });
      await page.goto(url("/?tutorialStation=legacy"));
      await ready(page);
      await capture(page, isMobile, `station-${art}`);
      await tap(page, isMobile, entity("station-door"), { x: 0, y: -35 });
      await expect(stage(page)).toHaveAttribute("data-world", "station");
      await expect(canvas(page)).toHaveAttribute(
        "data-renderer",
        "perspective",
      );
      await expect(canvas(page)).not.toHaveAttribute(
        "data-courtyard-art",
        "cartoon",
      );
      await page.getByRole("button", { name: "Tương tác quanh đây" }).click();
      await page
        .getByRole("button", { name: "Về sân ga", exact: true })
        .click();
      await expect(stage(page)).toHaveAttribute("data-world", "courtyard");
      await ready(page);
      await expect(stage(page)).toHaveAttribute("data-position", "6.45,4.74");
    });

    test("the default courtyard door reaches the opt-in station and returns through its physical gate", async ({
      page,
      isMobile,
    }) => {
      test.setTimeout(60_000);
      await seed(page, { x: 6.45, y: 4.74 });
      await page.goto(url("/?tutorialStation=layered"));
      await ready(page);
      await tap(page, isMobile, entity("station-door"), { x: 0, y: -35 });
      await expect(stage(page)).toHaveAttribute("data-world", "station");
      await expect(canvas(page)).toHaveAttribute("data-renderer", "layered");
      await expect(stage(page)).toHaveAttribute("data-position", "2.10,7.55");
      await tap(page, isMobile, { x: 1.42, y: 8.81 }, { x: 0, y: -32 });
      await expect(stage(page)).toHaveAttribute("data-world", "courtyard");
      await expect(canvas(page)).toHaveAttribute("data-renderer", "layered");
      await ready(page);
      await expect(stage(page)).toHaveAttribute("data-position", "6.45,4.74");
    });

    test("the courtyard color rack keeps its lesson and save across offline and visual fallback", async ({
      page,
      isMobile,
      context,
    }) => {
      test.setTimeout(55_000);
      await seed(page, { x: 9.43, y: 8.39 });
      await page.goto(url("/?mode=travel"));
      await ready(page);
      await tap(page, isMobile, entity("primary-colors"), { x: 0, y: -18 });
      await expect(
        page.getByRole("dialog", {
          name: "Kệ bảng màu đỏ và xanh dương",
          exact: true,
        }),
      ).toBeVisible({ timeout: 12000 });
      await page.getByRole("button", { name: "Đóng", exact: true }).click();
      const waypoint = { x: 6.45, y: 8.15 };
      await tap(page, isMobile, waypoint);
      await closeTo(page, waypoint);
      await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
      await page.reload();
      await ready(page);
      await expect
        .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller))
        .toBe(true);
      await context.setOffline(true);
      await page.reload();
      await ready(page);
      await closeTo(page, waypoint);
      await context.setOffline(false);
      await page.goto("/?visual-style=cartoon&courtyardArt=original");
      await expect(canvas(page)).toHaveAttribute("data-renderer", "layered", {
        timeout: 12000,
      });
      await expect(canvas(page)).not.toHaveAttribute(
        "data-courtyard-art",
        "cartoon",
      );
      await closeTo(page, waypoint);
      await page.goto("/?visual-style=cartoon&tutorial=legacy");
      await expect(canvas(page)).toHaveAttribute(
        "data-renderer",
        "perspective",
        { timeout: 12000 },
      );
      await expect(canvas(page)).not.toHaveAttribute(
        "data-courtyard-art",
        "cartoon",
      );
      await expect(
        page.getByRole("button", { name: "Hồ sơ lữ khách" }),
      ).toContainText("An Nhiên");
    });
  });
}
test("a new guest still begins at the Beijing airport", async ({ page }) => {
  await page.goto("/?mode=travel");
  await expect(stage(page)).toHaveAttribute("data-world", "pek-arrivals");
  await expect(canvas(page)).toHaveAttribute("data-scene", "pek-arrivals");
});
