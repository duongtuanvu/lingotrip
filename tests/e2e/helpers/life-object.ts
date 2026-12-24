import { expect, type Page } from "@playwright/test";
import type { Point } from "../../../packages/core/world.ts";

export const board = (p: Page) => p.locator(".life-walk-stage canvas");
export const card = (p: Page) =>
  p.getByRole("complementary", { name: "Học qua đồ vật" });

/** On a phone the word card can cover the next tap. Close it, as a player would. */
export async function clearWordCard(page: Page, at: Point) {
  const covered = await page.evaluate(
    ({ x, y }) =>
      !!document.elementFromPoint(x, y)?.closest(".life-object-card"),
    at,
  );
  if (covered)
    await card(page)
      .getByRole("button", { name: /^(Đóng|Thu gọn) thẻ học$/ })
      .click();
}

export async function enter(page: Page, world: string, position: Point) {
  const destination = world.startsWith("london-") ? "uk" : "china";
  await page.addInitScript(
    ({ destination, world, position }) => {
      localStorage.setItem(
        "lingotrip:life:character:v1:" + destination,
        JSON.stringify({
          version: 1,
          revision: 1,
          character: {
            destination,
            name: "An",
            role: "logistics",
            goal: "independence",
            beginning: "arrival",
            look: destination === "uk" ? "traveler-male" : "traveler-female",
          },
        }),
      );
      localStorage.setItem(
        "lingotrip:life:walk:v1:" + destination,
        JSON.stringify({ version: 1, walk: { world, position } }),
      );
    },
    { destination, world, position },
  );
  await page.goto("/");
  await expect(board(page)).toHaveAttribute("data-scene", world);
  await expect(board(page)).toHaveAttribute("data-camera-zoom", /\d/);
  await board(page).scrollIntoViewIfNeeded();
}
