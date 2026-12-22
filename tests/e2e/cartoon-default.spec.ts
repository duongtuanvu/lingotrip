import { expect, test, type Page } from "@playwright/test";
import { worldById } from "../../packages/core/content.ts";
import { fresh } from "../../packages/core/profile.ts";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { restaurantInterior } from "../../apps/web/src/restaurant-interior.ts";
import { pilotSeatApproach } from "../../apps/web/src/restaurant-seat.ts";
import type { Point } from "../../packages/core/world.ts";

const flags = {
  market: ["market-cartoon", "v1"],
  hotel: ["hotel-art", "cartoon"],
  "hotel-guest-room": ["guest-room-art", "cartoon"],
  dongzhimen: ["station-art", "cartoon"],
  "dongzhimen-train-vestibule": ["train-art", "cartoon"],
  dongcheng: ["dongcheng-art", "cartoon"],
  convenience: ["convenience-art", "cartoon"],
  hutong: ["hutong-art", "cartoon"],
  beihai: ["beihai-art", "cartoon"],
  "pek-arrivals": ["airport-art", "cartoon"],
  restaurant: ["visual-pilot", "restaurant-b"],
  palace: ["palace-art", "cartoon"],
  courtyard: ["courtyard-art", "cartoon"],
  station: ["tutorial-station-art", "cartoon"],
  "london-tube": ["london-tube-art", "cartoon"],
  "london-cafe": ["london-cafe-art", "cartoon"],
} as const;

function canvas(page: Page) {
  return page
    .getByRole("region", { name: "Thế giới trò chơi" })
    .locator("canvas");
}
async function boot(page: Page, world: string, search = "", position?: Point) {
  const profile = fresh(world);
  profile.avatar = "traveler-female";
  profile.settings.reducedMotion = true;
  if (position) profile.position = position;
  await page.addInitScript((value) => {
    const london = value.world.startsWith("london-");
    const key = london ? "lingotrip:profile:v1:london" : "lingotrip:profile:v1";
    if (london) localStorage.setItem("lingotrip:experience:v1", "london");
    if (!localStorage.getItem(key))
      localStorage.setItem(key, JSON.stringify(value));
  }, profile);
  const opts = new URLSearchParams(search);
  opts.set("mode", "travel");
  opts.set("view", "classic");
  const selected = "?" + opts.toString();
  await page.goto("/" + selected);
  await expect(canvas(page)).toHaveAttribute("data-scene", world, {
    timeout: 15000,
  });
  await expect(canvas(page)).toHaveAttribute("data-camera-zoom", /\d/);
  expect(new URL(page.url()).search).toBe(selected);
}

for (const [world, [attribute, value]] of Object.entries(flags)) {
  test(`${world} loads approved art in the classic Travel renderer`, async ({
    page,
  }) => {
    await boot(page, world);
    await expect(canvas(page)).toHaveAttribute("data-" + attribute, value);
  });
}

test("classic Travel restaurant supports sitting at the actual chair and ordering", async ({
  page,
  isMobile,
}) => {
  const world = restaurantInterior(worldById.get("restaurant")!, true);
  const id = "restaurant-seat-1";
  const seat = world.entities.find((entity) => entity.id === id)!;
  await boot(page, "restaurant", "", pilotSeatApproach(world, id));
  const view = canvas(page);
  await expect(view).toHaveAttribute("data-visual-pilot", "restaurant-b");
  const p = layerProject(seat);
  const r = await view.evaluate((el) => {
    const b = el.getBoundingClientRect();
    return {
      x: b.x + b.width / 2,
      y: b.y + b.height / 2,
      cx: Number(el.dataset.cameraX),
      cy: Number(el.dataset.cameraY),
      zoom: Number(el.dataset.cameraZoom),
    };
  });
  const x = r.x + (p.x - r.cx) * r.zoom;
  const y = r.y + (p.y - 20 - r.cy) * r.zoom;
  expect(
    await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.tagName,
      { x, y },
    ),
  ).toBe("CANVAS");
  if (isMobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
  await expect(view).toHaveAttribute("data-pilot-seat", id);
  const meal = page.getByRole("region", { name: "Bữa ăn tại nhà hàng" });
  await meal.getByRole("button", { name: "Gọi nhân viên" }).click();
  await expect(meal.getByRole("heading", { name: "Thực đơn" })).toBeVisible();
  await meal.getByRole("button", { name: "Đứng dậy" }).click();
  await expect(view).not.toHaveAttribute("data-pilot-seat", /.+/);
});

test("explicit Classic keeps original restaurant furniture without new buttons", async ({
  page,
}) => {
  await boot(page, "restaurant", "?visual-style=classic");
  await expect(canvas(page)).not.toHaveAttribute("data-visual-pilot", /.+/);
  await expect(page.getByRole("button", { name: "Tìm ghế ngồi" })).toHaveCount(
    0,
  );
});
