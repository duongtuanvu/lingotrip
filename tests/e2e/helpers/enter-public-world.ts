import { expect, type Page } from "@playwright/test";

// Exercise the same visible choices as a first-time learner; do not use the
// old implicit root route or an internal game-only URL as a shortcut.
export async function enterWorldFromHome(
  page: Page,
  destination: "china" | "uk",
) {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page
    .getByRole("button", {
      name: destination === "uk" ? "Tiếng Anh" : "Tiếng Trung",
      exact: true,
    })
    .click();
  const world = page.getByRole("link", { name: /Virtual World/ });
  await expect(world).toHaveAttribute(
    "href",
    "/?mode=life&destination=" + destination,
  );
  await world.click();
  await expect(page).toHaveURL(
    (url) =>
      url.searchParams.get("mode") === "life" &&
      url.searchParams.get("destination") === destination,
  );
}

export const enterBeijingFromHome = (page: Page) =>
  enterWorldFromHome(page, "china");
