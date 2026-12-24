import { expect, test, type Page } from "@playwright/test";
import {
  layerProject,
  layerUnproject,
} from "../../apps/web/src/layered-market.ts";
import { beihaiWeekend } from "../../packages/core/life-beihai-weekend.ts";
import type { Point } from "../../packages/core/world.ts";
import { clearWordCard } from "./helpers/life-object.ts";

const base = "/?life=walk&destination=china&life-clock=preview";
const preview = base + "&life-badminton=preview";
const profileKey = "lingotrip:life:character:v1:china";
const walkKey = "lingotrip:life:walk:v1:china";
const clockKey = "lingotrip:life:clock:v1:china";
const walletKey = "lingotrip:life:wallet:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const londonKey = "lingotrip:rpg:inventory:london:v1";
const guarded = [profileKey, clockKey, walletKey, travelKey, londonKey];
const partnerBadge = "data-life-badminton-partner-badge";
const shuttle = "data-life-badminton-shuttle";
const targetMark = "data-life-badminton-target";
const rally = "data-life-badminton-rally";
const martaBadge = "data-life-beihai-marta-badge";
const region = (page: Page) =>
  page.getByRole("region", { name: "Tập cầu lông ở Bắc Hải", exact: true });
const stage = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
const canvas = (page: Page) => stage(page).locator("canvas");

async function seed(page: Page, minutes: number, reduced = false) {
  await page.emulateMedia({
    reducedMotion: reduced ? "reduce" : "no-preference",
  });
  await page.addInitScript(
    ({ records }) => {
      for (const [key, value] of Object.entries(records))
        if (localStorage.getItem(key) === null)
          localStorage.setItem(key, JSON.stringify(value));
    },
    {
      records: {
        [profileKey]: {
          version: 1,
          revision: 1,
          character: {
            destination: "china",
            name: "An",
            role: "office",
            goal: "career",
            beginning: "settling",
            look: "traveler-male",
          },
        },
        [walkKey]: {
          version: 1,
          walk: { world: beihaiWeekend.world, position: { x: 2.36, y: 10.34 } },
        },
        [clockKey]: {
          version: 1,
          destination: "china",
          clock: { version: 1, elapsedMinutes: 5 * 1440 + minutes },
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
            lines: [],
          },
        },
        [travelKey]: "unchanged-Travel-Beijing",
        [londonKey]: "unchanged-Travel-London",
      },
    },
  );
}

const read = (page: Page, keys = guarded) =>
  page.evaluate((keys) => keys.map((key) => localStorage.getItem(key)), keys);

async function waitScene(page: Page) {
  const view = canvas(page);
  await expect(view).toHaveAttribute("data-scene", beihaiWeekend.world, {
    timeout: 20_000,
  });
  await expect(view).toHaveAttribute("data-renderer", "layered");
  await expect(view).toHaveAttribute("data-camera-zoom", /\d/);
  await view.scrollIntoViewIfNeeded();
}

async function tap(page: Page, mobile: boolean, at: Point | string) {
  const view = canvas(page);
  if (typeof at === "string") await expect(view).toHaveAttribute(at, /,/);
  await view.scrollIntoViewIfNeeded();
  const target = typeof at === "string" ? at : layerProject(at);
  await expect
    .poll(() =>
      view.evaluate(async (el) => {
        const measure = () => {
          const box = el.getBoundingClientRect();
          return [
            el.dataset.cameraX,
            el.dataset.cameraY,
            box.x,
            box.y,
            box.width,
            box.height,
          ].join(",");
        };
        const before = measure();
        for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
        return before === measure();
      }),
    )
    .toBe(true);
  const position = await view.evaluate((el, target) => {
    const box = el.getBoundingClientRect();
    const [x, y] =
      typeof target === "string"
        ? el.getAttribute(target)!.split(",").map(Number)
        : [target.x, target.y];
    const z = Number(el.dataset.cameraZoom);
    return {
      x: box.x + box.width / 2 + (x - Number(el.dataset.cameraX)) * z,
      y: box.y + box.height / 2 + (y - Number(el.dataset.cameraY)) * z,
    };
  }, target);
  await clearWordCard(page, position);
  expect(
    await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.tagName,
      position,
    ),
  ).toBe("CANVAS");
  if (mobile) await page.touchscreen.tap(position.x, position.y);
  else await page.mouse.click(position.x, position.y);
}

const button = (page: Page, name: string) =>
  region(page).getByRole("button", { name, exact: true });

async function press(page: Page, mobile: boolean, name: string) {
  if (mobile) await button(page, name).tap();
  else await button(page, name).click();
}

async function distanceTo(page: Page, target: Point) {
  const position = await stage(page).getAttribute("data-position");
  if (!position) return Infinity;
  const [x, y] = position.split(",").map(Number);
  return Math.hypot(x - target.x, y - target.y);
}

async function openPractice(page: Page, mobile: boolean) {
  await tap(page, mobile, partnerBadge);
  await expect(region(page)).toBeVisible({ timeout: 18_000 });
}

for (const reduced of [false, true]) {
  test(`complete three physical badminton returns without changing the clock, wallets, or profile (${reduced ? "reduced motion" : "standard motion"})`, async ({
    page,
    isMobile,
    browserName,
  }, info) => {
    test.setTimeout(120_000);
    await seed(page, 11 * 60, reduced);
    await page.goto(preview);
    await waitScene(page);
    const view = canvas(page);
    await expect(page.getByLabel("Thời gian trong game")).toContainText(
      "11:00",
    );
    await expect(view).toHaveAttribute(martaBadge, /,/);
    const baseline = await read(page);
    const [walkBefore] = await read(page, [walkKey]);
    await openPractice(page, isMobile);
    await expect(button(page, "Bắt đầu tập")).toBeEnabled();
    await press(page, isMobile, "Bắt đầu tập");

    const received: Point[] = [];
    for (const n of [1, 2, 3]) {
      await expect(view).toHaveAttribute(rally, String(n));
      await expect(view).toHaveAttribute(shuttle, /^(in-flight|ready)$/);
      await expect(view).toHaveAttribute(targetMark, /,/);
      const [x, y] = (await view.getAttribute(targetMark))!
        .split(",")
        .map(Number);
      const target = layerUnproject({ x, y });
      expect(await distanceTo(page, target)).toBeGreaterThan(0.4);
      await expect(button(page, "Trả cầu")).toBeDisabled();
      await tap(page, isMobile, targetMark);
      await expect
        .poll(() => distanceTo(page, target), { timeout: 18_000 })
        .toBeLessThan(0.32);
      await expect(view).toHaveAttribute(shuttle, "ready");
      await expect(button(page, "Trả cầu")).toBeEnabled();
      received.push(target);
      if (n === 1 && !reduced && browserName === "chromium") {
        await view.screenshot({
          path: info.outputPath("beihai-badminton-ready.png"),
          scale: "css",
        });
      }
      await press(page, isMobile, "Trả cầu");
    }
    expect(
      new Set(received.map(({ x, y }) => `${x.toFixed(2)},${y.toFixed(2)}`))
        .size,
    ).toBeGreaterThan(1);
    await expect(region(page)).toContainText(/trả (?:được )?3\s*\/\s*3 lượt/i);
    await expect(button(page, "Trả cầu")).toHaveCount(0);
    await expect(view).not.toHaveAttribute(shuttle, /^(in-flight|ready)$/);
    if (!reduced && browserName === "chromium")
      await region(page).screenshot({
        path: info.outputPath("beihai-badminton-result.png"),
        scale: "css",
      });

    await press(page, isMobile, "Đóng");
    await expect(region(page)).toHaveCount(0);
    expect(await read(page)).toEqual(baseline);
    const [walkAfter] = await read(page, [walkKey]);
    expect(walkAfter).not.toEqual(walkBefore);
    expect(JSON.parse(walkAfter!).walk.world).toBe(beihaiWeekend.world);
    await page.reload();
    await waitScene(page);
    await expect(region(page)).toHaveCount(0);
    await expect(view).not.toHaveAttribute(shuttle, /^(in-flight|ready)$/);
    expect(await read(page)).toEqual(baseline);
  });
}

test("rest ends an active practice and leaving preview preserves Marta and the normal park save", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(90_000);
  await seed(page, 11 * 60, true);
  await page.goto(base);
  await waitScene(page);
  const view = canvas(page);
  await expect(view).not.toHaveAttribute(partnerBadge, /,/);
  await expect(view).toHaveAttribute(martaBadge, /,/);
  const baseline = await read(page);
  await page.goto(preview);
  await waitScene(page);
  await expect(view).toHaveAttribute(martaBadge, /,/);
  await openPractice(page, isMobile);
  await press(page, isMobile, "Bắt đầu tập");
  await expect(view).toHaveAttribute(rally, "1");
  await press(page, isMobile, "Nghỉ tại đây");
  await expect(view).not.toHaveAttribute(shuttle, /^(in-flight|ready)$/);
  await expect(button(page, "Trả cầu")).toHaveCount(0);

  await page.goto(base);
  await waitScene(page);
  await expect(view).not.toHaveAttribute(partnerBadge, /,/);
  await expect(view).toHaveAttribute(martaBadge, /,/);
  await expect(region(page)).toHaveCount(0);
  expect(await read(page)).toEqual(baseline);
  const [walk] = await read(page, [walkKey]);
  expect(JSON.parse(walk!).walk.world).toBe(beihaiWeekend.world);
});

for (const [display, minute] of [
  ["07:59", 7 * 60 + 59],
  ["19:00", 19 * 60],
] as const) {
  test(`new practice is unavailable at ${display} without clearing old park data`, async ({
    page,
    isMobile,
  }) => {
    await seed(page, minute);
    await page.goto(preview);
    await waitScene(page);
    const before = await read(page);
    await expect(page.getByLabel("Thời gian trong game")).toContainText(
      display,
    );
    await openPractice(page, isMobile);
    await expect(region(page)).toContainText(/08:00.*19:00/);
    await expect(button(page, "Bắt đầu tập")).not.toBeEnabled();
    await expect(canvas(page)).not.toHaveAttribute(
      shuttle,
      /^(in-flight|ready)$/,
    );
    expect(await read(page)).toEqual(before);
  });
}
