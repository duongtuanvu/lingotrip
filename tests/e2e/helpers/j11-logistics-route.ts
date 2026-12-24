import { expect, type Page } from "@playwright/test";
import { dongchengStreet } from "../../../apps/web/src/dongcheng-street.ts";
import {
  hotelInsideDoor,
  hotelInterior,
} from "../../../apps/web/src/hotel-interior.ts";
import { hutongLane } from "../../../apps/web/src/hutong-lane.ts";
import { layerProject } from "../../../apps/web/src/layered-market.ts";
import { worldById } from "../../../packages/core/content.ts";
import type { Point, World } from "../../../packages/core/world.ts";
import { clearWordCard } from "./life-object.ts";

const region = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
const game = (page: Page) => region(page).locator("canvas");
const room = (page: Page, world: string) =>
  expect(game(page)).toHaveAttribute("data-scene", world);

function portal(world: World, id: string, target: string) {
  const entity = world.entities.find(
    (entry) =>
      entry.id === id && entry.kind === "portal" && entry.target === target,
  );
  if (!entity) throw new Error(`No ${id} portal from ${world.id} to ${target}`);
  return entity;
}

async function tap(
  page: Page,
  mobile: boolean,
  world: string,
  point: Point,
  lift = 0,
) {
  const canvas = game(page);
  await room(page, world);
  await expect(canvas).toHaveAttribute("data-camera-zoom", /\d/u);
  await canvas.scrollIntoViewIfNeeded();
  await expect
    .poll(
      () =>
        canvas.evaluate(async (el) => {
          const snap = () => {
            const bounds = el.getBoundingClientRect();
            return [
              el.dataset.cameraX,
              el.dataset.cameraY,
              el.dataset.cameraZoom,
              bounds.x,
              bounds.y,
              bounds.width,
              bounds.height,
            ].join(",");
          };
          const first = snap();
          for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
          return first === snap();
        }),
      { message: `Camera settles in ${world}` },
    )
    .toBe(true);
  const pointOnScreen = await canvas.evaluate(
    (el, { point, lift }) => {
      const bounds = el.getBoundingClientRect();
      const cx = Number(el.dataset.cameraX);
      const cy = Number(el.dataset.cameraY);
      const zoom = Number(el.dataset.cameraZoom);
      const x = bounds.x + bounds.width / 2 + (point.x - cx) * zoom;
      const y = bounds.y + bounds.height / 2 + (point.y - lift - cy) * zoom;
      return { x, y };
    },
    { point: layerProject(point), lift },
  );
  await clearWordCard(page, pointOnScreen);
  expect(
    await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.tagName,
      pointOnScreen,
    ),
    `${world} tap ${point.x},${point.y} at ${JSON.stringify(pointOnScreen)}`,
  ).toBe("CANVAS");
  if (mobile) await page.touchscreen.tap(pointOnScreen.x, pointOnScreen.y);
  else await page.mouse.click(pointOnScreen.x, pointOnScreen.y);
}

async function walk(
  page: Page,
  mobile: boolean,
  world: string,
  waypoints: readonly Point[],
) {
  for (const point of waypoints) {
    await tap(page, mobile, world, point);
    await expect
      .poll(
        async () => {
          const [x, y] = (await region(page).getAttribute("data-position"))!
            .split(",")
            .map(Number);
          return Math.hypot(x - point.x, y - point.y);
        },
        { timeout: 12000, message: `${world} walk to ${point.x},${point.y}` },
      )
      .toBeLessThan(0.28);
  }
}

/** Real doors and waypoints only. Enter from the fresh settling/logistics hotel room. */
export async function travelFromHotelToFreshMarket(
  page: Page,
  mobile: boolean,
  onArrival?: (
    world: "hotel" | "dongcheng" | "hutong" | "market",
  ) => Promise<void>,
): Promise<void> {
  const hotel = hotelInterior(worldById.get("hotel")!);
  const street = dongchengStreet(worldById.get("dongcheng")!);
  const lane = hutongLane(worldById.get("hutong")!);

  await room(page, "hotel");
  await onArrival?.("hotel");
  await walk(page, mobile, "hotel", [{ x: 4.75, y: 8.75 }]);
  await tap(
    page,
    mobile,
    "hotel",
    portal(hotel, "leave-lobby", "dongcheng"),
    hotelInsideDoor.height * 0.62,
  );
  await room(page, "dongcheng");
  await onArrival?.("dongcheng");

  await walk(page, mobile, "dongcheng", [
    { x: 9.75, y: 4.25 },
    { x: 7.25, y: 4.75 },
    { x: 6.25, y: 4.25 },
  ]);
  // Layered portal furniture paints its arrow 29 projected units above its foot.
  const layeredPortalBadgeLift = 29;
  await tap(
    page,
    mobile,
    "dongcheng",
    portal(street, "to-hutong", "hutong"),
    layeredPortalBadgeLift,
  );
  await room(page, "hutong");
  await onArrival?.("hutong");

  await walk(page, mobile, "hutong", [
    { x: 5.25, y: 10.75 },
    { x: 7.25, y: 11.75 },
    { x: 8.75, y: 11.75 },
  ]);
  await tap(
    page,
    mobile,
    "hutong",
    portal(lane, "marketside", "market"),
    layeredPortalBadgeLift,
  );
  await room(page, "market");
  await onArrival?.("market");
}
