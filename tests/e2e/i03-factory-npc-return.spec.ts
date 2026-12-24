import { expect, test, type Page } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { lifeFactory } from "../../packages/core/life-factory-world.ts";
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
const npcAttribute = "data-life-factory-npc-position";
const phaseAttribute = "data-life-factory-npc-phase";
const manager = (page: Page) =>
  page.getByRole("region", { name: "Thực hành với quản ca Lâm" });

async function seed(page: Page) {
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
        walk: { world: lifeFactory.street, position: { x: 2.0, y: 13.45 } },
      },
      [clockKey]: {
        version: 1,
        destination: "china",
        clock: { version: 1, elapsedMinutes: 13 * 60 + 15 },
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
  const at = layerProject(target);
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
const streetRest = { x: 3.72, y: 12.48 };

test("Lâm visibly reaches the real factory doorstep before disappearing and reappears only inside", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(85_000);
  await seed(page);
  await page.goto(main);
  const actor = canvas(page);
  await expect(actor).toHaveAttribute("data-scene", lifeFactory.street);
  await expect(actor).not.toHaveAttribute(npcAttribute, /.+/);
  await expect(actor).not.toHaveAttribute(phaseAttribute, /.+/);
  const baseline = await stored(page, stableKeys);

  await page.goto(preview);
  await expect(actor).toHaveAttribute("data-scene", lifeFactory.street);
  await actor.scrollIntoViewIfNeeded();
  const position = async () =>
    readPoint(await actor.getAttribute(npcAttribute));
  await expect(actor).toHaveAttribute(phaseAttribute, "outside");
  await expect(output(page)).toContainText("13:15");
  await expect
    .poll(async () => gap(await position(), streetRest))
    .toBeLessThan(0.08);

  const trace = await actor.evaluateHandle((element, attribute) => {
    const points = new Set<string>();
    const observer = new MutationObserver(() => {
      const value = element.getAttribute(attribute);
      if (value) points.add(value);
    });
    observer.observe(element, {
      attributes: true,
      attributeFilter: [attribute],
    });
    return { points, observer };
  }, npcAttribute);
  await page.getByRole("button", { name: "Chờ 15 phút", exact: true }).click();
  await expect(output(page)).toContainText("13:30");
  await actor.scrollIntoViewIfNeeded();
  await expect(actor).not.toHaveAttribute(npcAttribute, /.+/, {
    timeout: 25_000,
  });
  await expect(actor).not.toHaveAttribute(phaseAttribute, /.+/);
  await expect(actor).toHaveAttribute("data-scene", lifeFactory.street);
  const samples = await trace.evaluate(({ observer, points }) => {
    observer.disconnect();
    return [...points];
  });
  await trace.dispose();
  const points = samples.map(readPoint);
  expect(
    points.filter(
      (point) =>
        gap(point, streetRest) > 0.12 &&
        gap(point, lifeFactory.doorstep) > 0.12,
    ).length,
  ).toBeGreaterThanOrEqual(2);
  expect(points.some((point) => gap(point, lifeFactory.doorstep) < 0.3)).toBe(
    true,
  );

  await tap(page, isMobile, lifeFactory.entrance, 15, lifeFactory.street);
  await expect(actor).toHaveAttribute("data-scene", lifeFactory.world);
  await expect(actor).toHaveAttribute(phaseAttribute, "inside");
  await expect
    .poll(async () => gap(await position(), initial), { timeout: 20_000 })
    .toBeLessThan(0.08);
  await tap(page, isMobile, initial, 12);
  await expect(manager(page)).toHaveCount(1);
  await expect(manager(page)).toBeVisible();
  expect(await stored(page, stableKeys)).toEqual(baseline);
});
