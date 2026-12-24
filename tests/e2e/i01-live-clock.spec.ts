import { expect, test, type Page } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import {
  lifeOffice,
  lifeOfficeWorld,
} from "../../packages/core/life-office-world.ts";
import { clearWordCard } from "./helpers/life-object.ts";

const clockKey = "lingotrip:life:clock:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const epoch = 8 * 60;
const start = (page: Page) =>
  page.getByRole("button", { name: "Chạy đồng hồ", exact: true });
const pause = (page: Page) =>
  page.getByRole("button", { name: "Tạm dừng đồng hồ", exact: true });
const speed = (page: Page) => page.getByLabel("Tốc độ đồng hồ");
const clockOutput = (page: Page) => page.getByLabel("Thời gian trong game");

async function seed(page: Page) {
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
          destination: "china",
          look: "traveler-male",
          role: "office",
          beginning: "settling",
          goal: "career",
          name: "Lữ khách An",
        },
      },
      "lingotrip:life:character:v1:uk": {
        version: 1,
        revision: 1,
        character: {
          destination: "uk",
          look: "traveler-male",
          role: "student",
          beginning: "settling",
          goal: "career",
          name: "Lữ khách An",
        },
      },
      "lingotrip:life:walk:v1:china": {
        version: 1,
        walk: { world: lifeOffice.world, position: lifeOfficeWorld.spawn },
      },
      [clockKey]: {
        version: 1,
        destination: "china",
        clock: { version: 1, elapsedMinutes: epoch },
      },
      [travelKey]: "unmodified-by-clock",
    },
  );
}
const elapsed = (page: Page) =>
  page.evaluate(
    (key) =>
      JSON.parse(localStorage.getItem(key) ?? "null")?.clock.elapsedMinutes,
    clockKey,
  );
async function tapCoworker(page: Page, mobile: boolean) {
  const at = lifeOfficeWorld.entities.find(
    (entity) => entity.id === lifeOffice.coworker,
  )!;
  const canvas = page
    .getByRole("region", { name: "Khu đi thử Life" })
    .locator("canvas");
  await expect(canvas).toBeAttached();
  await canvas.scrollIntoViewIfNeeded();
  await expect(canvas).toHaveAttribute("data-scene", lifeOffice.world);
  await expect(canvas).toHaveAttribute("data-camera-zoom", /\d/);
  const box = (await canvas.boundingBox())!;
  const projected = layerProject(at);
  const camera = async (part: string) =>
    Number(await canvas.getAttribute("data-camera-" + part));
  const zoom = await camera("zoom");
  const x = box.x + box.width / 2 + (projected.x - (await camera("x"))) * zoom;
  const y =
    box.y + box.height / 2 + (projected.y - 12 - (await camera("y"))) * zoom;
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

test("live clock is unavailable without opt-in or outside Beijing Life", async ({
  page,
}) => {
  await seed(page);
  await page.goto("/?life=walk&destination=china");
  await expect(clockOutput(page)).toContainText("08:00");
  await expect(start(page)).toHaveCount(0);
  await expect(speed(page)).toHaveCount(0);
  expect(await elapsed(page)).toBe(epoch);

  await page.goto("/?life=walk&destination=uk&life-clock=preview");
  await expect(
    page.getByRole("region", { name: "Khu đi thử Life" }),
  ).toBeVisible();
  await expect(start(page)).toHaveCount(0);
  expect(await elapsed(page)).toBe(epoch);

  await page.goto("/?life-clock=preview");
  await expect(
    page.getByRole("region", { name: "Thế giới trò chơi" }),
  ).toBeVisible();
  await expect(start(page)).toHaveCount(0);
  expect(await elapsed(page)).toBe(epoch);
});

test("opt-in clock advances only while active, not in career panels, while manually paused, or after reload", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(70_000);
  await seed(page);
  await page.goto("/?life=walk&destination=china&life-clock=preview");
  await expect(clockOutput(page)).toContainText("08:00");
  await speed(page).selectOption("fast");
  await start(page).click();
  await expect(pause(page)).toBeVisible();
  await expect
    .poll(() => elapsed(page), { timeout: 15_000 })
    .toBeGreaterThan(epoch);
  await expect(clockOutput(page)).not.toContainText("08:00");

  await tapCoworker(page, isMobile);
  const office = page.getByRole("region", { name: "Lý Mai", exact: true });
  await expect(
    office.getByRole("button", { name: "Nhận yêu cầu dời cuộc họp" }),
  ).toBeVisible();
  const inOffice = await elapsed(page);
  // A near-zero assertion would miss a clock improperly continuing at fast
  // speed: each full game minute takes 3 real seconds in preview.
  await page.waitForTimeout(3_300);
  expect(await elapsed(page)).toBe(inOffice);
  await office.getByRole("button", { name: "Quay lại văn phòng" }).click();

  // Opening a panel suspends time, and either resumes automatically on close
  // or leaves the explicit start available, depending on the preview control.
  if (await start(page).isVisible()) await start(page).click();
  await expect
    .poll(() => elapsed(page), { timeout: 15_000 })
    .toBeGreaterThan(inOffice);
  await pause(page).click();
  await expect(start(page)).toBeVisible();
  const paused = await elapsed(page);
  await page.waitForTimeout(3_300);
  expect(await elapsed(page)).toBe(paused);

  await page.reload();
  await expect(start(page)).toBeVisible();
  const output = await clockOutput(page).textContent();
  expect(await elapsed(page)).toBe(paused);
  await page.waitForTimeout(3_300);
  expect(await elapsed(page)).toBe(paused);
  expect(await clockOutput(page).textContent()).toBe(output);
  expect(
    await page.evaluate((key) => localStorage.getItem(key), travelKey),
  ).toBe(JSON.stringify("unmodified-by-clock"));
});
