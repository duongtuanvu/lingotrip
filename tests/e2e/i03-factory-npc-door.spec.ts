import { expect, test, type Page } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import {
  lifeFactory,
  lifeFactoryWorld,
} from "../../packages/core/life-factory-world.ts";
import type { Point } from "../../packages/core/world.ts";
import { clearWordCard } from "./helpers/life-object.ts";

const clockKey = "lingotrip:life:clock:v1:china";
const profileKey = "lingotrip:life:character:v1:china";
const walkKey = "lingotrip:life:walk:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const careerKey = "lingotrip:life:career:v1:china:factory-quality";
const stableKeys = [
  profileKey,
  travelKey,
  careerKey,
  "lingotrip:life:wallet:v1:china",
];
const main = "/?life=walk&destination=china";
const preview = main + "&life-clock=preview";
const canvas = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" }).locator("canvas");
const output = (page: Page) => page.getByLabel("Thời gian trong game");
const schedule = (page: Page) =>
  page.getByRole("region", { name: "Lịch của Lâm", exact: true });
const npcAttribute = "data-life-factory-npc-position";
const manager = (page: Page) =>
  page.getByRole("region", { name: "Thực hành với quản ca Lâm" });

async function seed(page: Page) {
  const world = lifeFactoryWorld;
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(
    (records) => {
      for (const [key, value] of Object.entries(records))
        if (localStorage.getItem(key) === null)
          localStorage.setItem(key, JSON.stringify(value));
    },
    {
      [profileKey]: {
        version: 1,
        revision: 1,
        character: {
          destination: "china",
          look: "traveler-male",
          role: "factory",
          beginning: "settling",
          goal: "career",
          name: "Lữ khách An",
        },
      },
      [walkKey]: {
        version: 1,
        walk: { world: world.id, position: world.spawn },
      },
      [clockKey]: {
        version: 1,
        destination: "china",
        clock: { version: 1, elapsedMinutes: 11 * 60 + 45 },
      },
      [travelKey]: "unchanged-travel",
      [careerKey]: {
        version: 1,
        attempt: { version: 1, day: 1, inspectedMask: 0 },
        completion: null,
      },
    },
  );
}
async function tap(
  page: Page,
  mobile: boolean,
  target: Point,
  lift = 0,
  world: string = lifeFactory.world,
  alreadyProjected = false,
) {
  const stage = canvas(page);
  await expect(stage).toBeAttached();
  await stage.scrollIntoViewIfNeeded();
  await expect(stage).toHaveAttribute("data-scene", world);
  await expect(stage).toHaveAttribute("data-camera-zoom", /\d/);
  const box = (await stage.boundingBox())!;
  const center = await stage.evaluate((element) => ({
    x: Number(element.dataset.cameraX),
    y: Number(element.dataset.cameraY),
    zoom: Number(element.dataset.cameraZoom),
  }));
  const at = alreadyProjected ? target : layerProject(target);
  const x = box.x + box.width / 2 + (at.x - center.x) * center.zoom;
  const y = box.y + box.height / 2 + (at.y - lift - center.y) * center.zoom;
  await clearWordCard(page, { x, y });
  expect(
    await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.tagName,
      { x, y },
    ),
  ).toBe("CANVAS");
  if (mobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}
const stored = (page: Page, keys: string[]) =>
  page.evaluate((keys) => keys.map((key) => localStorage.getItem(key)), keys);

function readPoint(value: string | null): Point | undefined {
  const pair = value?.match(/(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/);
  return pair ? { x: Number(pair[1]), y: Number(pair[2]) } : undefined;
}
const gap = (first: Point | undefined, second: Point) =>
  first ? Math.hypot(first.x - second.x, first.y - second.y) : Infinity;
const initial = { x: 2.9, y: 3.03 };
const lunch = { x: 5.6, y: 2.9 };

async function go(page: Page, mobile: boolean, point: Point) {
  await tap(page, mobile, point);
  await expect
    .poll(() =>
      page.evaluate(
        ({ key, point, world }) => {
          const walk = JSON.parse(localStorage.getItem(key) ?? "null")?.walk;
          return walk?.world === world
            ? Math.hypot(walk.position.x - point.x, walk.position.y - point.y)
            : Infinity;
        },
        { key: walkKey, point, world: lifeFactory.world },
      ),
    )
    .toBeLessThan(0.22);
}

test("Lâm stays inside when the player leaves, and re-entry uses the current lunch position", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(70_000);
  await seed(page);
  await page.goto(preview);
  await expect(canvas(page)).toHaveAttribute("data-scene", lifeFactory.world);
  await canvas(page).scrollIntoViewIfNeeded();
  const baseline = await stored(page, stableKeys);
  const position = async () =>
    readPoint(await canvas(page).getAttribute(npcAttribute));
  await expect
    .poll(async () => gap(await position(), initial))
    .toBeLessThan(0.08);
  await expect(output(page)).toContainText("11:45");

  const exit = lifeFactoryWorld.entities.find(
    ({ id }) => id === lifeFactory.exit,
  )!;
  await tap(page, isMobile, exit, 28);
  await expect(canvas(page)).toHaveAttribute("data-scene", lifeFactory.street);
  const area = page.getByRole("region", { name: "Khu đi thử Life" });
  await expect(area).toHaveAttribute(
    "data-position",
    [lifeFactory.doorstep.x, lifeFactory.doorstep.y]
      .map((number) => number.toFixed(2))
      .join(","),
  );
  await expect(canvas(page)).not.toHaveAttribute(npcAttribute, /.+/);
  await expect(schedule(page)).toHaveCount(0);

  await page.getByRole("button", { name: "Chờ 15 phút", exact: true }).click();
  await page.getByRole("button", { name: "Xác nhận chờ", exact: true }).click();
  await expect(output(page)).toContainText("12:00");
  await expect(canvas(page)).not.toHaveAttribute(npcAttribute, /.+/);
  await expect(schedule(page)).toHaveCount(0);
  expect(await stored(page, stableKeys)).toEqual(baseline);

  await tap(page, isMobile, lifeFactory.entrance, 15, lifeFactory.street);
  await expect(canvas(page)).toHaveAttribute("data-scene", lifeFactory.world);
  await canvas(page).scrollIntoViewIfNeeded();
  await expect(schedule(page)).toContainText("Nghỉ trưa");
  await expect
    .poll(async () => gap(await position(), lunch))
    .toBeLessThan(0.08);
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
  // The desktop viewport already shows the NPC badge from the entrance;
  // on the smaller viewport move to the clear approach aisle first.
  if (isMobile) await go(page, isMobile, { x: 4.35, y: 5.9 });
  const badge = readPoint(
    await canvas(page).getAttribute("data-life-factory-npc-badge"),
  );
  expect(badge).toBeDefined();
  await tap(page, isMobile, badge!, 0, lifeFactory.world, true);
  await expect(manager(page)).toBeVisible();
  expect(await stored(page, stableKeys)).toEqual(baseline);
});
