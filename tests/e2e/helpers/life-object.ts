import { enterWorldFromHome } from "./enter-public-world.ts";
import { expect, type Page } from "@playwright/test";
import { layerProject } from "../../../apps/web/src/layered-market.ts";
import type { Point } from "../../../packages/core/world.ts";

export const board = (p: Page) => p.locator(".life-walk-stage canvas");
export const card = (p: Page) =>
  p.getByRole("complementary", { name: "Học qua đồ vật" });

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
  await enterWorldFromHome(page, destination);
  await expect(board(page)).toHaveAttribute("data-scene", world);
  await expect(board(page)).toHaveAttribute("data-camera-zoom", /\d/);
  await board(page).scrollIntoViewIfNeeded();
}

export async function touch(
  page: Page,
  mobile: boolean,
  at: Point,
  lift: number,
) {
  const point = await board(page).evaluate(
    (canvas, { at, lift }) => {
      const d = canvas.dataset,
        r = canvas.getBoundingClientRect();
      return {
        x:
          r.left +
          r.width / 2 +
          (at.x - Number(d.cameraX)) * Number(d.cameraZoom),
        y:
          r.top +
          r.height / 2 +
          (at.y - lift - Number(d.cameraY)) * Number(d.cameraZoom),
      };
    },
    { at: layerProject(at), lift },
  );
  if (mobile) await page.touchscreen.tap(point.x, point.y);
  else await page.mouse.click(point.x, point.y);
}
