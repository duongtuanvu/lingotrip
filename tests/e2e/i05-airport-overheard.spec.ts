import { expect, test, type Page } from "@playwright/test";
import { airportArrivals } from "../../apps/web/src/airport-arrivals.ts";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { worldById } from "../../packages/core/content.ts";
import { canStand, type Point } from "../../packages/core/world.ts";
import { clearWordCard } from "./helpers/life-object.ts";

const world = "pek-arrivals";
const clockKey = "lingotrip:life:clock:v1:china";
const profileKey = "lingotrip:life:character:v1:china";
const walkKey = "lingotrip:life:walk:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const stableKeys = [
  clockKey,
  profileKey,
  travelKey,
  "lingotrip:life:wallet:v1:china",
];
const listener = { x: 12, y: 8.4 };
const outside = { x: 13.55, y: 8.4 };
const normal = "/?life=walk&destination=china";
const preview = normal + "&life-clock=preview";
const speaker = "data-life-overheard-speaker";
const stage = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
const canvas = (page: Page) => stage(page).locator("canvas");
const join = (page: Page) =>
  page.getByRole("button", { name: "Tham gia cuộc trò chuyện", exact: true });
const dialogue = (page: Page) =>
  page.getByRole("region", { name: "Trò chuyện ở sảnh đến", exact: true });

async function seed(page: Page) {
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
          role: "logistics",
          beginning: "arrival",
          goal: "career",
          name: "Lữ khách An",
        },
      },
      [walkKey]: { version: 1, walk: { world, position: outside } },
      [clockKey]: {
        version: 1,
        destination: "china",
        clock: { version: 1, elapsedMinutes: 480 },
      },
      [travelKey]: "unchanged-travel",
    },
  );
}

async function walk(page: Page, mobile: boolean, target: Point) {
  const render = canvas(page);
  await expect(render).toBeAttached();
  await render.scrollIntoViewIfNeeded();
  await expect(render).toHaveAttribute("data-scene", world);
  await expect(render).toHaveAttribute("data-renderer", "layered");
  await expect(render).toHaveAttribute("data-camera-zoom", /\d/);
  const box = (await render.boundingBox())!;
  const camera = await render.evaluate((element) => ({
    x: Number(element.dataset.cameraX),
    y: Number(element.dataset.cameraY),
    zoom: Number(element.dataset.cameraZoom),
  }));
  const point = layerProject(target);
  const x = box.x + box.width / 2 + (point.x - camera.x) * camera.zoom;
  const y = box.y + box.height / 2 + (point.y - camera.y) * camera.zoom;
  await clearWordCard(page, { x, y });
  expect(
    await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.tagName,
      { x, y },
    ),
  ).toBe("CANVAS");
  if (mobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
  await expect
    .poll(async () => {
      const [x, y] = ((await stage(page).getAttribute("data-position")) ?? "")
        .split(",")
        .map(Number);
      return Math.hypot(target.x - x, target.y - y);
    })
    .toBeLessThan(0.2);
}

test("an opted-in player hears the two existing airport NPCs, asks for directions once, then leaves", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(85_000);
  const geometry = airportArrivals(worldById.get(world)!);
  expect(canStand(geometry, listener)).toBe(true);
  expect(canStand(geometry, outside)).toBe(true);
  expect(geometry.entities.find(({ id }) => id === "liu")).toMatchObject({
    x: 12.19,
    y: 9.24,
  });
  expect(geometry.entities.find(({ id }) => id === "zhang")).toMatchObject({
    x: 12.73,
    y: 6.95,
  });
  await seed(page);

  const existing = () =>
    page.evaluate(
      (keys) => keys.map((key) => localStorage.getItem(key)),
      stableKeys,
    );
  await page.goto(normal);
  await walk(page, isMobile, listener);
  const saved = await existing();
  await expect(canvas(page)).not.toHaveAttribute(speaker, /.+/);
  await expect(join(page)).toHaveCount(0);
  await walk(page, isMobile, outside);
  await page.goto(preview);
  await expect(page.getByLabel("Thời gian trong game")).toContainText("08:00");
  await expect(canvas(page)).not.toHaveAttribute(speaker, /.+/);
  await expect(join(page)).toHaveCount(0);

  const trace = await canvas(page).evaluateHandle((element, attribute) => {
    const turns: string[] = [];
    const observer = new MutationObserver(() => {
      const turn = element.getAttribute(attribute);
      if (turn && turns.at(-1) !== turn) turns.push(turn);
    });
    observer.observe(element, {
      attributes: true,
      attributeFilter: [attribute],
    });
    return { observer, turns };
  }, speaker);
  await walk(page, isMobile, listener);
  await expect(canvas(page)).toHaveAttribute(speaker, "liu");
  await expect(join(page)).toHaveCount(0);
  await expect(join(page)).toBeVisible({ timeout: 45_000 });
  const turns = await trace.evaluate(({ observer, turns }) => {
    observer.disconnect();
    return turns;
  });
  await trace.dispose();
  expect(turns).toEqual(["liu", "zhang", "liu", "zhang"]);

  await join(page).click();
  const conversation = dialogue(page);
  await expect(conversation).toContainText("请问，到达大厅的出口在哪里？");
  await expect(conversation).toContainText("请跟着出口标志走。");
  await conversation.getByRole("button", { name: /^(Đóng|Quay lại)/ }).click();
  await expect(conversation).toHaveCount(0);
  await expect(join(page)).toHaveCount(0);
  await walk(page, isMobile, outside);
  await expect(canvas(page)).not.toHaveAttribute(speaker, /.+/);
  await expect(join(page)).toHaveCount(0);
  await walk(page, isMobile, listener);
  // Replay would expose the first speaker as soon as the endpoint enters
  // range. Crossing the boundary and remaining there verifies no retry loop.
  await expect(canvas(page)).not.toHaveAttribute(speaker, /.+/);
  await expect(join(page)).toHaveCount(0);
  expect(await existing()).toEqual(saved);
});
