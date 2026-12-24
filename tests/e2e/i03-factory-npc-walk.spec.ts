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
const stableKeys = [profileKey, travelKey, "lingotrip:life:wallet:v1:china"];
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

async function seed(page: Page, saved?: { point: Point; minute: number }) {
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
        walk: { world: world.id, position: saved?.point ?? world.spawn },
      },
      [clockKey]: {
        version: 1,
        destination: "china",
        clock: { version: 1, elapsedMinutes: saved?.minute ?? 11 * 60 + 45 },
      },
      [travelKey]: "unchanged-travel",
    },
  );
}
async function tap(
  page: Page,
  mobile: boolean,
  target: Point,
  alreadyProjected = false,
) {
  const stage = canvas(page);
  await expect(stage).toBeAttached();
  await stage.scrollIntoViewIfNeeded();
  await expect(stage).toHaveAttribute("data-scene", lifeFactory.world);
  await expect(stage).toHaveAttribute("data-camera-zoom", /\d/);
  const box = (await stage.boundingBox())!;
  const center = await stage.evaluate((element) => ({
    x: Number(element.dataset.cameraX),
    y: Number(element.dataset.cameraY),
    zoom: Number(element.dataset.cameraZoom),
  }));
  const at = alreadyProjected ? target : layerProject(target);
  const x = box.x + box.width / 2 + (at.x - center.x) * center.zoom;
  const y = box.y + box.height / 2 + (at.y - center.y) * center.zoom;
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

test("Lâm walks to lunch on screen and is actionable there, including after reloading", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(65_000);
  await seed(page);
  await page.goto(preview);
  await expect(canvas(page)).toHaveAttribute("data-scene", lifeFactory.world);
  await canvas(page).scrollIntoViewIfNeeded();
  await expect(output(page)).toContainText("11:45");
  const protectedRecords = await stored(page, stableKeys);
  const position = async () =>
    readPoint(await canvas(page).getAttribute(npcAttribute));
  await expect
    .poll(async () => gap(await position(), initial))
    .toBeLessThan(0.08);

  const movement = await canvas(page).evaluateHandle((element, attribute) => {
    const observed = new Set<string>();
    const save = () => {
      const point = element.getAttribute(attribute);
      if (point !== null) observed.add(point);
    };
    save();
    const probe = new MutationObserver(save);
    probe.observe(element, { attributes: true, attributeFilter: [attribute] });
    return { observed, probe };
  }, npcAttribute);
  await page.getByRole("button", { name: "Chờ 15 phút", exact: true }).click();
  await page.getByRole("button", { name: "Xác nhận chờ", exact: true }).click();
  await expect(output(page)).toContainText("12:00");
  await expect(schedule(page)).toContainText("Nghỉ trưa");
  // On small screens Phaser may pause off screen; bring back the actual
  // scene while the route is active, with the observer still recording.
  await canvas(page).scrollIntoViewIfNeeded();
  await expect
    .poll(async () => gap(await position(), lunch), { timeout: 20_000 })
    .toBeLessThan(0.08);
  const samples = await movement.evaluate(({ observed, probe }) => {
    probe.disconnect();
    return [...observed];
  });
  await movement.dispose();
  const intermediate = samples
    .map(readPoint)
    .filter(
      (snap) => snap && gap(snap, initial) > 0.12 && gap(snap, lunch) > 0.12,
    );
  expect(intermediate.length).toBeGreaterThanOrEqual(2);

  const openMovingNpc = async () => {
    const badge = readPoint(
      await canvas(page).getAttribute("data-life-factory-npc-badge"),
    );
    expect(badge).toBeDefined();
    await tap(page, isMobile, badge!, true);
  };
  await go(page, isMobile, { x: 4.35, y: 5.9 });
  await openMovingNpc();
  await expect(manager(page)).toBeVisible();
  await expect
    .poll(async () => {
      const encoded = (await stored(page, [walkKey]))[0];
      return gap(JSON.parse(encoded ?? "null")?.walk?.position, {
        x: 5,
        y: 2.9,
      });
    })
    .toBeLessThan(0.22);
  await manager(page)
    .getByRole("button", { name: "Đóng", exact: true })
    .click();

  await page.reload();
  await expect(output(page)).toContainText("12:00");
  await expect(schedule(page)).toContainText("Nghỉ trưa");
  await canvas(page).scrollIntoViewIfNeeded();
  await expect
    .poll(async () => gap(await position(), lunch))
    .toBeLessThan(0.08);
  await openMovingNpc();
  await expect(manager(page)).toHaveCount(1);
  await expect(manager(page)).toBeVisible();
  expect(await stored(page, stableKeys)).toEqual(protectedRecords);
});

test("reopening at lunch never displaces a player in the diagonal edge of the NPC footprint", async ({
  page,
}) => {
  const player = { x: 5.95, y: 3.3 };
  await seed(page, { point: player, minute: 12 * 60 });
  await page.goto(preview);
  await expect(canvas(page)).toHaveAttribute("data-scene", lifeFactory.world);
  await expect(schedule(page)).toContainText("Nghỉ trưa");
  const region = page.getByRole("region", { name: "Khu đi thử Life" });
  await expect(region).toHaveAttribute("data-position", "5.95,3.30");
  await canvas(page).scrollIntoViewIfNeeded();
  await expect
    .poll(async () =>
      gap(readPoint(await canvas(page).getAttribute(npcAttribute)), initial),
    )
    .toBeGreaterThan(0.2);
  await expect(region).toHaveAttribute("data-position", "5.95,3.30");
  // The moving actor must yield, not occupy the lectern margin even though
  // its center is more than half a tile from the player.
  expect(
    gap(readPoint(await canvas(page).getAttribute(npcAttribute)), lunch),
  ).toBeGreaterThan(0.06);
  await page.reload();
  await expect(region).toHaveAttribute("data-position", "5.95,3.30");
  expect(await stored(page, [walkKey])).toEqual([
    JSON.stringify({
      version: 1,
      walk: { world: lifeFactory.world, position: player },
    }),
  ]);
});
