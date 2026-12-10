import { expect, test, type Page } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { worldById } from "../../packages/core/content.ts";
import {
  lifeOffice,
  lifeOfficeWorld,
} from "../../packages/core/life-office-world.ts";
import type { Point } from "../../packages/core/world.ts";

const walkKey = "lingotrip:life:walk:v1:china";
const character = "lingotrip:life:character:v1:china";
const travelInventory = "lingotrip:rpg:inventory:beijing:v1";
const preservedKeys = [
  character,
  travelInventory,
  "lingotrip:life:wallet:v1:china",
  "lingotrip:life:clock:v1:china",
];
const region = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
const canvas = (page: Page) => region(page).locator("canvas");
const coworker = lifeOfficeWorld.entities.find(
  (entity) => entity.id === lifeOffice.coworker,
)!;
const board = lifeOfficeWorld.entities.find(
  (entity) => entity.id === lifeOffice.meetingBoard,
)!;

async function tap(page: Page, mobile: boolean, point: Point, lift = 0) {
  const stage = canvas(page);
  await expect(stage).toBeAttached();
  await stage.scrollIntoViewIfNeeded();
  await expect(stage).toHaveAttribute("data-camera-zoom", /\d/);
  const box = (await stage.boundingBox())!;
  const projected = layerProject(point);
  const camera = async (key: string) =>
    Number(await stage.getAttribute("data-camera-" + key));
  const zoom = await camera("zoom");
  const x = box.x + box.width / 2 + (projected.x - (await camera("x"))) * zoom;
  const y =
    box.y + box.height / 2 + (projected.y - lift - (await camera("y"))) * zoom;
  expect(x).toBeGreaterThan(box.x);
  expect(x).toBeLessThan(box.x + box.width);
  expect(y).toBeGreaterThan(box.y);
  expect(y).toBeLessThan(box.y + box.height);
  if (mobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

async function nearOfficePoint(page: Page, target: Point) {
  await expect
    .poll(async () => {
      const saved = await page.evaluate(
        (key) => JSON.parse(localStorage.getItem(key) ?? "null")?.walk,
        walkKey,
      );
      return saved?.world === lifeOffice.world
        ? Math.hypot(saved.position.x - target.x, saved.position.y - target.y)
        : Infinity;
    })
    .toBeLessThan(0.22);
}

test("a Life player enters the Dongcheng office, approaches the coworker and schedule board, reloads and exits", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(80_000);
  // The public Travel map must not gain a route into this Life-only interior.
  expect(worldById.has(lifeOffice.world)).toBe(false);
  expect(
    worldById
      .get(lifeOffice.street)!
      .entities.some((entity) => entity.id === lifeOffice.door),
  ).toBe(false);
  await page.addInitScript(
    ({ character, office, walkKey, travelInventory }) => {
      const put = (key: string, value: unknown) => {
        if (localStorage.getItem(key) === null)
          localStorage.setItem(key, JSON.stringify(value));
      };
      put(character, {
        version: 1,
        revision: 1,
        character: {
          destination: "china",
          name: "An",
          role: "hospitality",
          goal: "career",
          beginning: "settling",
          look: "traveler-male",
        },
      });
      put(walkKey, {
        version: 1,
        walk: { world: office.street, position: office.doorstep },
      });
      put(travelInventory, "travel-unchanged");
    },
    { character, walkKey, travelInventory, office: lifeOffice },
  );
  await page.goto("/?life=walk&destination=china");
  const stored = () =>
    page.evaluate(
      (keys) => keys.map((key) => localStorage.getItem(key)),
      preservedKeys,
    );
  const baseline = await stored();

  await expect(canvas(page)).toHaveAttribute("data-scene", lifeOffice.street);
  await tap(page, isMobile, lifeOffice.entrance, 18);
  await expect(canvas(page)).toHaveAttribute("data-scene", lifeOffice.world);
  await expect(canvas(page)).toHaveAttribute("data-renderer", "layered");
  await expect(canvas(page)).toHaveAttribute(
    "data-player-display-height",
    "81.0",
  );
  await expect(region(page)).toHaveAttribute("data-position", "4.50,6.65");

  await tap(page, isMobile, coworker, 12);
  await nearOfficePoint(page, { x: 3.29, y: 3.68 });
  // The centre aisle keeps the facing edge of the board visible at 375 px.
  const middle = { x: 4.8, y: 2.7 };
  await tap(page, isMobile, middle);
  await nearOfficePoint(page, middle);
  await tap(page, isMobile, board, 27);
  await nearOfficePoint(page, { x: 6.85, y: 1.48 });

  const savedPosition = await region(page).getAttribute("data-position");
  expect(savedPosition).toMatch(/^\d+\.\d+,\d+\.\d+$/);
  await page.reload();
  await expect(canvas(page)).toHaveAttribute("data-scene", lifeOffice.world);
  await expect(region(page)).toHaveAttribute("data-position", savedPosition!);
  for (const point of [
    { x: 4.8, y: 2.7 },
    { x: 4.5, y: 5.5 },
  ]) {
    await tap(page, isMobile, point);
    await nearOfficePoint(page, point);
  }
  await tap(page, isMobile, lifeOffice.threshold, 28);
  await expect(canvas(page)).toHaveAttribute("data-scene", lifeOffice.street);
  await expect(region(page)).toHaveAttribute(
    "data-position",
    [lifeOffice.doorstep.x, lifeOffice.doorstep.y]
      .map((coordinate) => coordinate.toFixed(2))
      .join(","),
  );
  expect(await stored()).toEqual(baseline);
});
