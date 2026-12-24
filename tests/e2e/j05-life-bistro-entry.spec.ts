import { expect, test, type Page } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import type { Point } from "../../packages/core/world.ts";
import { clearWordCard } from "./helpers/life-object.ts";

const route = "/?life=walk&destination=china";
const preview = route + "&life-bistro=preview&life-cafe=preview";
const venue = {
  world: "beijing-life-bistro",
  street: "hutong",
  doorstep: { x: 12.82, y: 9.04 },
};
const stage = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
const canvas = (page: Page) => stage(page).locator("canvas");
const door = "data-life-bistro-door-badge";
const host = "data-life-bistro-host-badge";
const exit = "data-life-bistro-exit-badge";
const walkKey = "lingotrip:life:walk:v1:china";
const walletKey = "lingotrip:life:wallet:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const restaurantKey = "lingotrip:life:restaurant-dining:v1:china";
const cafeVisitKey = "lingotrip:life:cafe-visit:v1:china";
const clockKey = "lingotrip:life:clock:v1:china";
const locked = [walletKey, travelKey, restaurantKey, cafeVisitKey, clockKey];
const cafeDoor = "data-life-cafe-door-badge";

async function seed(page: Page, inside = false) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(
    (records) => {
      for (const [key, value] of Object.entries(records))
        if (localStorage.getItem(key) === null)
          localStorage.setItem(key, JSON.stringify(value));
    },
    {
      "lingotrip:life:character:v1:china": {
        version: 1,
        revision: 1,
        character: {
          name: "An",
          destination: "china",
          role: "office",
          goal: "career",
          beginning: "settling",
          look: "traveler-male",
        },
      },
      [walkKey]: {
        version: 1,
        walk: inside
          ? { world: venue.world, position: { x: 8.55, y: 2.97 } }
          : { world: venue.street, position: venue.doorstep },
      },
      [walletKey]: {
        version: 1,
        destination: "china",
        inventory: {
          version: 1,
          journey: "beijing",
          fen: 6500,
          openingFen: 0,
          applied: ["life-wage-test"],
          wallet: [{ id: "life-wage-test", deltaFen: 6500, afterFen: 6500 }],
          lines: [{ kind: "stack", item: "tomato", owner: "player", count: 1 }],
        },
      },
      [travelKey]: "travel-intact",
      [restaurantKey]: "restaurant-intact",
      [cafeVisitKey]: "cafe-intact",
      [clockKey]: {
        version: 1,
        destination: "china",
        clock: { version: 1, elapsedMinutes: 18 * 60 + 35 },
      },
    },
  );
}

const read = (page: Page, keys: string[]) =>
  page.evaluate((keys) => keys.map((key) => localStorage.getItem(key)), keys);
async function position(page: Page) {
  const [x, y] = (await stage(page).getAttribute("data-position"))!
    .split(",")
    .map(Number);
  return { x, y };
}
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
async function clickAt(
  page: Page,
  mobile: boolean,
  world: string,
  to: Point,
  lift = 0,
  projected = false,
) {
  const board = canvas(page);
  await expect(board).toHaveAttribute("data-scene", world);
  await expect(board).toHaveAttribute("data-camera-zoom", /\d/u);
  await board.scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      board.evaluate(async (el) => {
        const snapshot = () =>
          [
            el.dataset.cameraX,
            el.dataset.cameraY,
            el.getBoundingClientRect().x,
            el.getBoundingClientRect().y,
          ].join(",");
        const prior = snapshot();
        for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
        return prior === snapshot();
      }),
    )
    .toBe(true);
  const box = (await board.boundingBox())!;
  const camera = await board.evaluate((el) => ({
    x: Number(el.dataset.cameraX),
    y: Number(el.dataset.cameraY),
    z: Number(el.dataset.cameraZoom),
  }));
  const p = projected ? to : layerProject(to);
  const coords = {
    x: box.x + box.width / 2 + (p.x - camera.x) * camera.z,
    y: box.y + box.height / 2 + (p.y - camera.y - lift) * camera.z,
  };
  await clearWordCard(page, coords);
  expect(
    await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.tagName,
      coords,
    ),
    `${world} ${JSON.stringify({ to, lift, coords })}`,
  ).toBe("CANVAS");
  if (mobile) await page.touchscreen.tap(coords.x, coords.y);
  else await page.mouse.click(coords.x, coords.y);
}
async function badge(page: Page, mobile: boolean, world: string, attr: string) {
  const board = canvas(page);
  await expect(board).toHaveAttribute(attr, /,/u);
  const [x, y] = (await board.getAttribute(attr))!.split(",").map(Number);
  await clickAt(page, mobile, world, { x, y }, 0, true);
}
test("the separate Hutong bistro entrance, host, and exit preserve Life position without starting a tab", async ({
  page,
  isMobile,
}, info) => {
  test.setTimeout(75_000);
  await seed(page);
  await page.goto(preview);
  await expect(canvas(page)).toHaveAttribute("data-scene", venue.street);
  const before = await read(page, locked);
  await expect(canvas(page)).toHaveAttribute(door, /,/u);
  await expect(canvas(page)).toHaveAttribute(cafeDoor, /,/u);
  expect(await canvas(page).getAttribute(door)).not.toBe(
    await canvas(page).getAttribute(cafeDoor),
  );
  await stage(page).screenshot({
    path: info.outputPath("bistro-frontage.png"),
    scale: "css",
  });
  await badge(page, isMobile, venue.street, door);
  await expect(canvas(page)).toHaveAttribute("data-scene", venue.world, {
    timeout: 16_000,
  });
  await badge(page, isMobile, venue.world, host);
  const hostApproach = { x: 8.55, y: 2.97 };
  await expect
    .poll(async () => distance(await position(page), hostApproach), {
      timeout: 16_000,
    })
    .toBeLessThan(0.35);
  await expect
    .poll(async () => {
      const [raw] = await read(page, [walkKey]);
      const saved = JSON.parse(raw!).walk;
      return (
        saved.world === venue.world &&
        distance(saved.position, hostApproach) < 0.35
      );
    })
    .toBe(true);
  const inside = await position(page);
  await page.reload();
  await expect(canvas(page)).toHaveAttribute("data-scene", venue.world);
  await expect
    .poll(async () => distance(await position(page), inside))
    .toBeLessThan(0.3);
  await stage(page).screenshot({
    path: info.outputPath("bistro-interior.png"),
    scale: "css",
  });
  await badge(page, isMobile, venue.world, exit);
  await expect(canvas(page)).toHaveAttribute("data-scene", venue.street, {
    timeout: 16_000,
  });
  await expect
    .poll(async () => distance(await position(page), venue.doorstep))
    .toBeLessThan(0.45);
  expect(await read(page, locked)).toEqual(before);
});

test("the normal Hutong scene has no Life bistro portal", async ({ page }) => {
  await seed(page);
  await page.goto(route);
  await expect(canvas(page)).toHaveAttribute("data-scene", venue.street);
  await expect(canvas(page)).not.toHaveAttribute(door, /./u);
  await expect(canvas(page)).not.toHaveAttribute(exit, /./u);
});

test("turning off the bistro preview safely restores a writable Hutong save", async ({
  page,
  isMobile,
}) => {
  await seed(page, true);
  await page.goto(route);
  await expect(canvas(page)).toHaveAttribute("data-scene", venue.street);
  await expect(canvas(page)).not.toHaveAttribute(door, /./u);
  const before = await read(page, locked);
  await expect
    .poll(async () => distance(await position(page), venue.doorstep))
    .toBeLessThan(0.45);
  const initial = await position(page);
  const destination = { x: 12.82, y: 9.7 };
  await clickAt(page, isMobile, venue.street, destination);
  await expect
    .poll(async () => {
      const [raw] = await read(page, [walkKey]);
      const safe = JSON.parse(raw!).walk;
      return (
        safe.world === venue.street && distance(safe.position, initial) > 0.4
      );
    })
    .toBe(true);
  expect(await read(page, locked)).toEqual(before);
});
