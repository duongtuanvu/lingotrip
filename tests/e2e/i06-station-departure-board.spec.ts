import { layerProject } from "../../apps/web/src/layered-market.ts";
import { expect, test, type Page } from "@playwright/test";
import { stationPlatform } from "../../apps/web/src/station-platform.ts";
import { worldById } from "../../packages/core/content.ts";
import { canStand, distance, route } from "../../packages/core/world.ts";
import { clearWordCard } from "./helpers/life-object.ts";

const normal = "/?life=walk&destination=china";
const preview = normal + "&life-clock=preview";
const world = "dongzhimen";
const layout = stationPlatform(worldById.get(world)!);
const railwaySign = layout.entities.find(({ id }) => id === "train-board")!;
const exit = layout.entities.find(({ id }) => id === "east-street")!;
const listener = { x: 7.46, y: 4.66 };
const routePoints = [
  { x: 9, y: 5.3 },
  { x: 11.25, y: 7.75 },
  { x: 12.2, y: 8.45 },
  { x: 13.4, y: 9.15 },
];
const clockKey = "lingotrip:life:clock:v1:china";
const profileKey = "lingotrip:life:character:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const board = (page: Page) =>
  page.getByRole("region", { name: "Chuyến tàu mô phỏng", exact: true });
const area = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
const scene = (page: Page) => area(page).locator("canvas");
const output = (page: Page) => page.getByLabel("Thời gian trong game");

async function tapExit(
  page: Page,
  mobile: boolean,
  transit?: { x: number; y: number },
) {
  const canvas = scene(page);
  await canvas.scrollIntoViewIfNeeded();
  await expect(canvas).toHaveAttribute("data-scene", world);
  await expect(canvas).toHaveAttribute("data-camera-zoom", /\d/);
  const box = (await canvas.boundingBox())!;
  const current = await canvas.evaluate((element) => ({
    x: Number(element.dataset.cameraX),
    y: Number(element.dataset.cameraY),
    zoom: Number(element.dataset.cameraZoom),
  }));
  await expect(canvas).toHaveAttribute("data-life-station-exit-hit", /,/);
  const [exitX, exitY] = (await canvas.getAttribute(
    "data-life-station-exit-hit",
  ))!
    .split(",")
    .map(Number);
  const p = transit ? layerProject(transit) : { x: exitX, y: exitY };
  const x = box.x + box.width / 2 + (p.x - current.x) * current.zoom;
  const y = box.y + box.height / 2 + (p.y - current.y) * current.zoom;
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
test("the opt-in Dongzhimen demo board rolls over after the last departure without closing the street exit", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(80_000);
  expect(railwaySign).toMatchObject({ x: 7.46, y: 3.68 });
  expect(canStand(layout, listener)).toBe(true);
  expect(distance(railwaySign, listener)).toBeLessThan(1);
  for (const [i, end] of routePoints.entries()) {
    expect(canStand(layout, end)).toBe(true);
    const way = route(layout, i ? routePoints[i - 1] : listener, end);
    expect(distance(way.at(-1)!, end)).toBeLessThan(0.15);
  }
  expect(exit.target).toBe("dongcheng");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(
    (rows) => {
      for (const [key, value] of Object.entries(rows)) {
        if (localStorage.getItem(key) === null)
          localStorage.setItem(key, JSON.stringify(value));
      }
    },
    {
      [profileKey]: {
        version: 1,
        revision: 1,
        character: {
          destination: "china",
          look: "traveler-male",
          role: "logistics",
          beginning: "arrival",
          goal: "career",
          name: "Lữ khách An",
        },
      },
      "lingotrip:life:walk:v1:china": {
        version: 1,
        walk: { world, position: listener },
      },
      [clockKey]: {
        version: 1,
        destination: "china",
        clock: { version: 1, elapsedMinutes: 22 * 60 + 55 },
      },
      [travelKey]: "travel-sentinel",
    },
  );
  const protectedSnapshot = () =>
    page.evaluate(
      (keys) => keys.map((key) => localStorage.getItem(key)),
      [
        profileKey,
        travelKey,
        "lingotrip:life:wallet:v1:china",
        "lingotrip:life:career:logistics:v2:china",
      ],
    );
  await page.goto(normal);
  await expect(scene(page)).toHaveAttribute("data-scene", world);
  await expect(board(page)).toHaveCount(0);
  const before = await protectedSnapshot();

  await page.goto(preview);
  await expect(scene(page)).toHaveAttribute("data-scene", world);
  await expect(scene(page)).toHaveAttribute("data-renderer", "layered");
  await expect(output(page)).toContainText("22:55");
  await expect(board(page)).toContainText(
    "Chỉ dùng trong trò chơi, không phải lịch tàu thật",
  );
  await expect(board(page)).toContainText("23:00");
  await page.getByRole("button", { name: "Chờ 15 phút", exact: true }).click();
  await expect(output(page)).toContainText("23:10");
  await expect(board(page)).toContainText("06:00");
  await expect(board(page)).toContainText(/ngày\s+2/i);
  await expect(board(page)).not.toContainText("23:00");

  if (!isMobile) {
    const transit = { x: 8.2, y: 7.6 }; // Existing station spawn on the clear aisle.
    await tapExit(page, false, transit);
    await expect
      .poll(async () => {
        const [x, y] = ((await area(page).getAttribute("data-position")) ?? "")
          .split(",")
          .map(Number);
        return Math.hypot(x - transit.x, y - transit.y);
      })
      .toBeLessThan(0.23);
    await page.evaluate(
      () =>
        new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );
  }
  await tapExit(page, isMobile); // Actual layered portal badge.
  await expect(scene(page)).toHaveAttribute("data-scene", "dongcheng", {
    timeout: 15000,
  });
  await expect(board(page)).toHaveCount(0);
  await expect(output(page)).toContainText("23:10");
  expect(await protectedSnapshot()).toEqual(before);
});
