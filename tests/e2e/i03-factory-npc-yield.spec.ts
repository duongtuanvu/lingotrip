import { expect, test, type Page } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import {
  lifeFactory,
  lifeFactoryWorld,
} from "../../packages/core/life-factory-world.ts";
import type { Point } from "../../packages/core/world.ts";
import { clearWordCard } from "./helpers/life-object.ts";

const area = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
const scene = (page: Page) => area(page).locator("canvas");
const positionAttr = "data-life-factory-npc-position";
const phaseAttr = "data-life-factory-npc-phase";
const factorySpawn = lifeFactoryWorld.spawn;
const clearPoint = { x: 5.7, y: 6.55 };
const pointFrom = (text: string | null) => {
  if (!text) return;
  const [x, y] = text.split(",").map(Number);
  if (Number.isFinite(x) && Number.isFinite(y)) return { x, y };
};
const gap = (a: Point | undefined, b: Point) =>
  a ? Math.hypot(a.x - b.x, a.y - b.y) : Infinity;

async function tapWorld(page: Page, mobile: boolean, p: Point, lift = 0) {
  const canvas = scene(page);
  await canvas.scrollIntoViewIfNeeded();
  await expect(canvas).toHaveAttribute("data-camera-zoom", /\d/);
  const box = (await canvas.boundingBox())!;
  const camera = await canvas.evaluate((element) => ({
    x: Number(element.dataset.cameraX),
    y: Number(element.dataset.cameraY),
    zoom: Number(element.dataset.cameraZoom),
  }));
  const frame = layerProject(p);
  const x = box.x + box.width / 2 + (frame.x - camera.x) * camera.zoom;
  const y = box.y + box.height / 2 + (frame.y - camera.y - lift) * camera.zoom;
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

test("Lâm yields to a player at the factory doorway, resumes only after the aisle clears, then leaves the door usable", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(60_000);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(
    (seed) => {
      for (const [key, value] of Object.entries(seed))
        if (localStorage.getItem(key) === null)
          localStorage.setItem(key, JSON.stringify(value));
    },
    {
      "lingotrip:life:character:v1:china": {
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
      "lingotrip:life:walk:v1:china": {
        version: 1,
        walk: { world: lifeFactory.world, position: factorySpawn },
      },
      "lingotrip:life:clock:v1:china": {
        version: 1,
        destination: "china",
        clock: { version: 1, elapsedMinutes: 12 * 60 + 45 },
      },
    },
  );
  await page.goto("/?life=walk&destination=china&life-clock=preview");
  const canvas = scene(page);
  await expect(canvas).toHaveAttribute("data-scene", lifeFactory.world);
  await expect(canvas).toHaveAttribute(phaseAttr, "inside");
  const player = async () =>
    pointFrom(await area(page).getAttribute("data-position"));
  const npc = async () => pointFrom(await canvas.getAttribute(positionAttr));
  await expect
    .poll(async () => gap(await player(), factorySpawn))
    .toBeLessThan(0.05);
  const lunch = { x: 5.6, y: 2.9 };
  await expect.poll(async () => gap(await npc(), lunch)).toBeLessThan(0.1);

  await page.getByRole("button", { name: "Chờ 15 phút", exact: true }).click();
  await expect(page.getByLabel("Thời gian trong game")).toContainText("13:00");
  await canvas.scrollIntoViewIfNeeded();
  // First observe real movement nearly to the blocked doorway. Then sample
  // multiple frames to prove the actor waits instead of disappearing.
  await expect
    .poll(async () => gap(await npc(), factorySpawn), { timeout: 20_000 })
    .toBeLessThan(0.7);
  await expect
    .poll(
      async () => {
        const snapshots = await canvas.evaluate(async (element, attr) => {
          const started = performance.now();
          const positions = new Set<string | null>();
          do {
            await new Promise<void>((resolve) =>
              requestAnimationFrame(() => resolve()),
            );
            positions.add(element.getAttribute(attr));
          } while (performance.now() - started < 500);
          return [...positions];
        }, positionAttr);
        return snapshots.length === 1 && !!snapshots[0];
      },
      { timeout: 8_000 },
    )
    .toBe(true);
  await expect(canvas).toHaveAttribute(phaseAttr, "inside");
  await expect
    .poll(async () => gap(await player(), factorySpawn))
    .toBeLessThan(0.05);
  const stalled = (await npc())!;
  expect(gap(stalled, factorySpawn)).toBeGreaterThanOrEqual(0.49);

  await tapWorld(page, isMobile, clearPoint);
  await expect
    .poll(async () => gap(await player(), clearPoint))
    .toBeLessThan(0.18);
  await expect(canvas).not.toHaveAttribute(positionAttr, /.+/, {
    timeout: 12_000,
  });
  await expect(canvas).toHaveAttribute("data-scene", lifeFactory.world);
  await expect
    .poll(async () => gap(await player(), clearPoint))
    .toBeLessThan(0.18);

  const door = lifeFactoryWorld.entities.find(
    ({ id }) => id === lifeFactory.exit,
  )!;
  await tapWorld(page, isMobile, door, 28);
  await expect(canvas).toHaveAttribute("data-scene", lifeFactory.street);
  await expect
    .poll(async () => gap(await player(), lifeFactory.doorstep))
    .toBeLessThan(0.1);
});
