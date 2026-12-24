import { expect, test, type Page } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { lifeCafe } from "../../packages/core/life-cafe-world.ts";
import type { Point } from "../../packages/core/world.ts";
import { clearWordCard } from "./helpers/life-object.ts";

const route = "/?life=walk&destination=china";
const preview = route + "&life-cafe=preview";
const stage = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
const canvas = (page: Page) => stage(page).locator("canvas");
const door = "data-life-cafe-door-badge";
const barista = "data-life-cafe-barista-badge";
const exit = "data-life-cafe-exit-badge";
const walkKey = "lingotrip:life:walk:v1:china";
const walletKey = "lingotrip:life:wallet:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const restaurantKey = "lingotrip:life:restaurant-dining:v1:china";
const cafeVisitKey = "lingotrip:life:cafe-visit:v1:china";
const others = [walletKey, travelKey, restaurantKey];
const locked = [...others, cafeVisitKey];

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
          ? { world: lifeCafe.world, position: { x: 4.8, y: 6.62 } }
          : { world: lifeCafe.street, position: lifeCafe.doorstep },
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
test("the real Hutong café door, barista and exit preserve the same Life position and other saves", async ({
  page,
  isMobile,
}, info) => {
  test.setTimeout(75_000);
  await seed(page);
  await page.goto(preview);
  await expect(canvas(page)).toHaveAttribute("data-scene", lifeCafe.street);
  const before = await read(page, others);
  await expect(canvas(page)).toHaveAttribute(door, /,/u);
  await stage(page).screenshot({
    path: info.outputPath("cafe-frontage.png"),
    scale: "css",
  });
  await badge(page, isMobile, lifeCafe.street, door);
  await expect(canvas(page)).toHaveAttribute("data-scene", lifeCafe.world, {
    timeout: 16_000,
  });
  await badge(page, isMobile, lifeCafe.world, barista);
  const baristaPosition = { x: 5.9, y: 2 };
  await expect
    .poll(async () => distance(await position(page), baristaPosition), {
      timeout: 16_000,
    })
    .toBeLessThan(1.3);
  await expect
    .poll(async () => {
      const [raw] = await read(page, [walkKey]);
      const saved = JSON.parse(raw!).walk;
      return (
        saved.world === lifeCafe.world &&
        distance(saved.position, baristaPosition) < 1.3
      );
    })
    .toBe(true);
  // Reaching the barista opens the menu. That visit holds no order or money.
  await expect
    .poll(async () => {
      const [raw] = await read(page, [cafeVisitKey]);
      return raw && JSON.parse(raw).phase;
    })
    .toBe("menu");
  const inside = await position(page);
  await page.reload();
  await expect(canvas(page)).toHaveAttribute("data-scene", lifeCafe.world);
  await expect
    .poll(async () => distance(await position(page), inside))
    .toBeLessThan(0.3);
  await stage(page).screenshot({
    path: info.outputPath("cafe-interior.png"),
    scale: "css",
  });
  await badge(page, isMobile, lifeCafe.world, exit);
  await expect(canvas(page)).toHaveAttribute("data-scene", lifeCafe.street, {
    timeout: 16_000,
  });
  await expect
    .poll(async () => distance(await position(page), lifeCafe.doorstep))
    .toBeLessThan(0.45);
  expect(await read(page, others)).toEqual(before);
  const [visit] = await read(page, [cafeVisitKey]);
  expect(JSON.parse(visit!).phase).toBe("menu");
});

test("the normal Hutong scene has no Life café portal", async ({ page }) => {
  await seed(page);
  await page.goto(route);
  await expect(canvas(page)).toHaveAttribute("data-scene", lifeCafe.street);
  await expect(canvas(page)).not.toHaveAttribute(door, /./u);
  await expect(canvas(page)).not.toHaveAttribute(exit, /./u);
});

test("turning off the café preview safely restores a writable Hutong save", async ({
  page,
  isMobile,
}) => {
  await seed(page, true);
  await page.goto(route);
  await expect(canvas(page)).toHaveAttribute("data-scene", lifeCafe.street);
  await expect(canvas(page)).not.toHaveAttribute(door, /./u);
  const before = await read(page, locked);
  await expect
    .poll(async () => distance(await position(page), lifeCafe.doorstep))
    .toBeLessThan(0.45);
  const initial = await position(page);
  const destination = { x: 12.9, y: 3.23 };
  await clickAt(page, isMobile, lifeCafe.street, destination);
  await expect
    .poll(async () => {
      const [raw] = await read(page, [walkKey]);
      const safe = JSON.parse(raw!).walk;
      return (
        safe.world === lifeCafe.street && distance(safe.position, initial) > 0.4
      );
    })
    .toBe(true);
  expect(await read(page, locked)).toEqual(before);
});
