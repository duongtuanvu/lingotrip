import { layerProject } from "../../apps/web/src/layered-market.ts";
import { expect, test, type Page } from "@playwright/test";
import type { Point } from "../../packages/core/world.ts";
import { clearWordCard } from "./helpers/life-object.ts";

const normal = "/?life=walk&destination=china";
const preview = normal + "&life-clock=preview";
const world = "dongzhimen";
const listener = { x: 7.46, y: 4.66 };
const clockKey = "lingotrip:life:clock:v1:china";
const profileKey = "lingotrip:life:character:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const board = (page: Page) =>
  page.getByRole("region", { name: "Chuyến tàu mô phỏng", exact: true });
const area = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
const scene = (page: Page) => area(page).locator("canvas");
const output = (page: Page) => page.getByLabel("Thời gian trong game");

async function tap(page: Page, mobile: boolean, target: string | Point) {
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
  const p =
    typeof target === "string"
      ? await (async () => {
          await expect(canvas).toHaveAttribute(target, /,/);
          const [x, y] = (await canvas.getAttribute(target))!
            .split(",")
            .map(Number);
          return { x, y };
        })()
      : layerProject(target);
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

async function seed(page: Page) {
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
}
const wait = (page: Page) =>
  page.getByRole("button", { name: "Chờ 15 phút", exact: true });
const pinned = "data-life-transit-pin-badge";
const attendant = "data-life-transit-he-badge";
const exits = "data-life-station-exit-hit";
const pin = (page: Page) =>
  board(page).getByRole("button", { name: "Ghim chuyến 23:00", exact: true });
const next = (page: Page) =>
  board(page).getByRole("button", { name: /Ngày 2\s*·\s*06:00/i });
const readProtected = (page: Page) =>
  page.evaluate(
    (keys) => keys.map((key) => localStorage.getItem(key)),
    [
      profileKey,
      travelKey,
      "lingotrip:life:wallet:v1:china",
      "lingotrip:life:career:logistics:v2:china",
    ],
  );

async function pinLast(page: Page, mobile: boolean) {
  await page.goto(preview);
  await expect(scene(page)).toHaveAttribute("data-scene", world);
  await expect(scene(page)).toHaveAttribute("data-renderer", "layered");
  await expect(output(page)).toContainText("22:55");
  await tap(page, mobile, pinned);
  await pin(page).click();
  await expect(board(page)).toContainText(/ghim.*23:00/i);
}

test("missing the last train leads to an optional next-day choice with the real station agent", async ({
  page,
  isMobile,
}, info) => {
  test.setTimeout(80_000);
  await seed(page);
  await page.goto(normal);
  await expect(scene(page)).toHaveAttribute("data-scene", world);
  await expect(board(page)).toHaveCount(0);
  await expect(scene(page)).not.toHaveAttribute(pinned, /.+/);
  const saved = await readProtected(page);

  await pinLast(page, isMobile);
  await wait(page).click();
  await expect(output(page)).toContainText("23:10");
  await expect(next(page)).toHaveCount(0);
  await tap(page, isMobile, attendant);
  await expect(next(page)).toBeVisible();
  await board(page).screenshot({
    path: info.outputPath("dongzhimen-lesson.png"),
    scale: "css",
  });
  await board(page)
    .getByRole("button", { name: "Ngày 1 · 23:00", exact: true })
    .click();
  await expect(board(page).getByRole("status")).toContainText(
    "Khung giờ này đã qua",
  );
  await next(page).click();
  await expect(board(page)).toContainText(/đã xác nhận|đã chọn/i);
  await expect(board(page)).toContainText("06:00");
  await expect(next(page)).toHaveCount(0);
  await expect(scene(page)).toHaveAttribute("data-scene", world);
  await page.reload();
  await expect(scene(page)).toHaveAttribute("data-scene", world);
  await tap(page, isMobile, attendant);
  await expect(board(page)).toContainText("đã xác nhận");
  await expect(board(page)).toContainText("06:00");
  expect(await readProtected(page)).toEqual(saved);
});

test("the player still uses the actual street exit before the pinned train", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(70_000);
  await seed(page);
  await pinLast(page, isMobile);
  const protectedRecords = await readProtected(page);

  if (!isMobile) {
    const aisle = { x: 8.2, y: 7.6 };
    await tap(page, isMobile, aisle);
    await expect
      .poll(async () => {
        const [x, y] = ((await area(page).getAttribute("data-position")) ?? "")
          .split(",")
          .map(Number);
        return Math.hypot(x - aisle.x, y - aisle.y);
      })
      .toBeLessThan(0.23);
  }
  await tap(page, isMobile, exits);
  await expect(scene(page)).toHaveAttribute("data-scene", "dongcheng", {
    timeout: 15000,
  });
  await expect(output(page)).toContainText("22:55");
  await expect(board(page)).toHaveCount(0);
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          JSON.parse(
            localStorage.getItem(
              "lingotrip:life:event:v1:china:dongzhimen-simulated-train",
            ) || "{}",
          ).outcome,
      ),
    )
    .toBe("dismissed");
  await wait(page).click();
  await expect(output(page)).toContainText("23:10");
  await expect(board(page)).toHaveCount(0);
  await expect(scene(page)).not.toHaveAttribute(attendant, /.+/);
  expect(await readProtected(page)).toEqual(protectedRecords);
});
