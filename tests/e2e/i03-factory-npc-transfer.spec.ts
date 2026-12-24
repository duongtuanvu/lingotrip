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
const phaseAttribute = "data-life-factory-npc-phase";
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
        // Stand clear of the exit so Lâm can yield without deadlocking the test.
        walk: { world: world.id, position: { x: 5.7, y: 6.55 } },
      },
      [clockKey]: {
        version: 1,
        destination: "china",
        clock: { version: 1, elapsedMinutes: 12 * 60 + 45 },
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

test("Lâm walks out through the factory door and returns for the next active shift", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(90_000);
  await seed(page);
  await page.goto(preview);
  await expect(canvas(page)).toHaveAttribute("data-scene", lifeFactory.world);
  await canvas(page).scrollIntoViewIfNeeded();
  const baseline = await stored(page, stableKeys);
  const actor = canvas(page);
  const position = async () =>
    readPoint(await actor.getAttribute(npcAttribute));
  await expect(actor).toHaveAttribute(phaseAttribute, "inside");
  await expect(output(page)).toContainText("12:45");
  await expect(schedule(page)).toContainText("Nghỉ trưa");
  await expect
    .poll(async () => gap(await position(), lunch))
    .toBeLessThan(0.08);

  const trace = await actor.evaluateHandle((element, attribute) => {
    const track = new Set<string>();
    const probe = new MutationObserver(() => {
      const value = element.getAttribute(attribute);
      if (value) track.add(value);
    });
    probe.observe(element, { attributes: true, attributeFilter: [attribute] });
    return { probe, track };
  }, npcAttribute);
  await page.getByRole("button", { name: "Chờ 15 phút", exact: true }).click();
  // A lunch-to-after-lunch change is not an active shift boundary.
  await expect(
    page.getByRole("button", { name: "Xác nhận chờ", exact: true }),
  ).toHaveCount(0);
  await expect(output(page)).toContainText("13:00");
  await actor.scrollIntoViewIfNeeded();
  await expect(actor).not.toHaveAttribute(npcAttribute, /.+/, {
    timeout: 25_000,
  });
  const observed = await trace.evaluate(({ probe, track }) => {
    probe.disconnect();
    return [...track];
  });
  await trace.dispose();
  const points = observed.map(readPoint);
  expect(
    points.filter((value) => value && gap(value, lunch) > 0.15).length,
  ).toBeGreaterThanOrEqual(2);
  expect(
    points.some((value) => gap(value, lifeFactory.approaches.exit) < 0.32),
  ).toBe(true);

  const exit = lifeFactoryWorld.entities.find(
    ({ id }) => id === lifeFactory.exit,
  )!;
  await tap(page, isMobile, exit, 28);
  await expect(actor).toHaveAttribute("data-scene", lifeFactory.street);
  await expect(actor).toHaveAttribute(phaseAttribute, "outside");
  const onStreet = await position();
  expect(onStreet).toBeDefined();
  expect(gap(onStreet, lifeFactory.doorstep)).toBeLessThan(1.5);

  // A reload at the same time keeps the same single visible actor, not an
  // extra indoor copy. Going back inside at 13:00 leaves the lab empty.
  await page.reload();
  await expect(actor).toHaveAttribute("data-scene", lifeFactory.street);
  await expect(actor).toHaveAttribute(phaseAttribute, "outside");
  await expect
    .poll(async () => gap(await position(), onStreet!))
    .toBeLessThan(0.08);
  await tap(page, isMobile, lifeFactory.entrance, 15, lifeFactory.street);
  await expect(actor).toHaveAttribute("data-scene", lifeFactory.world);
  await expect(actor).not.toHaveAttribute(npcAttribute, /.+/);

  await page.getByRole("button", { name: "Chờ đến ca làm tiếp theo" }).click();
  await expect(
    page.getByRole("button", { name: "Xác nhận chờ", exact: true }),
  ).toHaveCount(0);
  await expect(output(page)).toContainText(/Ngày 2.*08:00/);
  await page.reload();
  await expect(actor).toHaveAttribute("data-scene", lifeFactory.world);
  await expect(actor).toHaveAttribute(phaseAttribute, "inside");
  await expect
    .poll(async () => gap(await position(), initial))
    .toBeLessThan(0.08);
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
  const badge = readPoint(
    await actor.getAttribute("data-life-factory-npc-badge"),
  );
  expect(badge).toBeDefined();
  await tap(page, isMobile, badge!, 0, lifeFactory.world, true);
  await expect(
    manager(page).getByRole("button", { name: "Nhận yêu cầu kiểm tra nhãn" }),
  ).toBeVisible();
  expect(await stored(page, stableKeys)).toEqual(baseline);
});
