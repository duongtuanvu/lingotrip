import { expect, test, type Page } from "@playwright/test";
import { clearWordCard } from "./helpers/life-object.ts";
const normal = "/?life=walk&destination=china";
const preview = normal + "&life-clock=preview";
const world = "dongzhimen";
const listener = { x: 7.46, y: 4.66 };
const clockKey = "lingotrip:life:clock:v1:china";
const profileKey = "lingotrip:life:character:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const board = (page: Page) =>
  page
    .getByRole("region", { name: "Chuyến tàu mô phỏng", exact: true })
    .filter({
      has: page.getByRole("heading", {
        name: "Chuyến tàu mô phỏng",
        exact: true,
      }),
    });
const area = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
const scene = (page: Page) => area(page).locator("canvas");
const output = (page: Page) => page.getByLabel("Thời gian trong game");

async function tap(page: Page, mobile: boolean, target: string) {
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
  await expect(canvas).toHaveAttribute(target, /,/);
  const [x0, y0] = (await canvas.getAttribute(target))!.split(",").map(Number);
  const p = { x: x0, y: y0 };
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
        clock: { version: 1, elapsedMinutes: 4 * 1440 + 22 * 60 + 55 },
      },
      [travelKey]: "travel-sentinel",
    },
  );
}
const wait = (page: Page) =>
  page.getByRole("button", { name: "Chờ 15 phút", exact: true });
const pinned = "data-life-transit-pin-badge";
const attendant = "data-life-transit-he-badge";
const pin = (page: Page) =>
  board(page).getByRole("button", { name: "Ghim chuyến 23:00", exact: true });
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

const recordKey = "lingotrip:life:event:v1:china:dongzhimen-simulated-train";
const savedEvent = (page: Page) =>
  page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? "null"),
    recordKey,
  );

test("a Friday missed train remains optional after Saturday midnight and intact through reload", async ({
  page,
  isMobile,
}, info) => {
  await seed(page);
  await page.goto(preview);
  await expect(scene(page)).toHaveAttribute("data-renderer", "layered");
  await expect(output(page)).toContainText(/Ngày 5.*22:55/);
  const untouched = await readProtected(page);
  await tap(page, isMobile, pinned);
  await pin(page).click();
  await expect(board(page)).toContainText(/ghim.*Ngày 5.*23:00/i);
  await board(page).getByRole("button", { name: "Đóng bảng giờ tàu" }).click();

  for (const tick of ["23:10", "23:25", "23:40", "23:55", "00:10"]) {
    await wait(page).click();
    await expect(output(page)).toContainText(tick);
  }
  await expect(output(page)).toContainText(/Ngày 6.*00:10/);
  expect(await savedEvent(page)).toMatchObject({
    departure: { day: 5, minuteOfDay: 23 * 60 },
    outcome: "pending",
  });

  await page.reload();
  await expect(scene(page)).toHaveAttribute("data-scene", world);
  await expect(output(page)).toContainText(/Ngày 6.*00:10/);
  await tap(page, isMobile, attendant);
  // On WebKit the physical walk around the seats can take more than 5 seconds.
  await expect(board(page)).toContainText("Ngày 5 · 23:00", {
    timeout: 15_000,
  });
  await expect(
    board(page).getByRole("button", { name: "Ngày 6 · 06:00" }),
  ).toBeVisible();
  await board(page).screenshot({
    path: info.outputPath("after-midnight-station.png"),
    scale: "css",
  });
  await board(page).getByRole("button", { name: "Bỏ qua lần này" }).click();
  await expect
    .poll(() => savedEvent(page))
    .toMatchObject({
      departure: { day: 5, minuteOfDay: 23 * 60 },
      outcome: "dismissed",
    });

  await page.reload();
  await expect(scene(page)).toHaveAttribute("data-scene", world);
  await expect(output(page)).toContainText(/Ngày 6.*00:10/);
  await tap(page, isMobile, attendant);
  await expect(board(page)).toContainText(
    "Bạn có thể ghim một chuyến mô phỏng ở bảng giờ tàu.",
    { timeout: 15_000 },
  );
  await expect(
    board(page).getByRole("button", { name: "Ngày 6 · 06:00" }),
  ).toHaveCount(0);
  expect(await readProtected(page)).toEqual(untouched);
});
