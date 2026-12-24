import { expect, test, type Page } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { beihaiWeekend as outing } from "../../packages/core/life-beihai-weekend.ts";
import type { Point } from "../../packages/core/world.ts";
import { clearWordCard } from "./helpers/life-object.ts";

const normal = "/?life=walk&destination=china";
const preview = normal + "&life-clock=preview";
const profile = "lingotrip:life:character:v1:china";
const clock = "lingotrip:life:clock:v1:china";
const guarded = [
  profile,
  "lingotrip:rpg:inventory:beijing:v1",
  "lingotrip:life:wallet:v1:china",
];
const actorBadge = "data-life-beihai-marta-badge";
const actorPoint = "data-life-beihai-marta-point";
const lookout = "data-life-beihai-lookout-badge";
const stage = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
const canvas = (page: Page) => stage(page).locator("canvas");
const panel = (page: Page) =>
  page.getByRole("region", { name: "Dạo hồ Bắc Hải cuối tuần", exact: true });
const button = (page: Page, name: string) =>
  panel(page).getByRole("button", { name, exact: true });
const accept = "Đi dạo cùng Marta";
const decline = "Từ chối lời mời";
const confirm = "Xác nhận đã tới điểm ngắm hồ";
const close = "Quay lại công viên";

async function seed(page: Page, weekend = true) {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(
    (records) => {
      for (const [key, value] of Object.entries(records))
        if (localStorage.getItem(key) === null)
          localStorage.setItem(key, JSON.stringify(value));
    },
    {
      [profile]: {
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
      "lingotrip:life:walk:v1:china": {
        version: 1,
        walk: { world: outing.world, position: outing.startApproach },
      },
      [clock]: {
        version: 1,
        destination: "china",
        clock: {
          version: 1,
          elapsedMinutes: (weekend ? 5 : 1) * 1440 + 11 * 60,
        },
      },
      [guarded[1]]: "unchanged-Travel",
    },
  );
}
const readGuarded = (page: Page) =>
  page.evaluate(
    (keys) => keys.map((key) => localStorage.getItem(key)),
    guarded,
  );

async function waitScene(page: Page) {
  const view = canvas(page);
  await expect(view).toHaveAttribute("data-scene", outing.world, {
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
async function distanceFrom(page: Page, p: Point, npc = false) {
  const value = npc
    ? await canvas(page).getAttribute(actorPoint)
    : await stage(page).getAttribute("data-position");
  if (!value) return Infinity;
  const [x, y] = value.split(",").map(Number);
  return Math.hypot(p.x - x, p.y - y);
}
const near = (page: Page, p: Point, npc = false) =>
  expect.poll(() => distanceFrom(page, p, npc), { timeout: 18_000 });

test("Marta walks to the real lookout after a physical invitation, resumes after reload, and returns without changing either wallet", async ({
  page,
  isMobile,
}, info) => {
  test.setTimeout(80_000);
  await seed(page);
  await page.goto(normal);
  await waitScene(page);
  await expect(canvas(page)).not.toHaveAttribute(actorBadge, /.+/);
  const before = await readGuarded(page);

  await page.goto(preview);
  await waitScene(page);
  await expect(page.getByLabel("Thời gian trong game")).toContainText(
    /Ngày 6.*11:00/,
  );
  await near(page, outing.start, true).toBeLessThan(0.12);
  await tap(page, isMobile, actorBadge);
  await expect(panel(page)).toContainText(outing.offer.zh);
  await panel(page).locator("summary").click();
  await expect(panel(page)).toContainText(outing.offer.vi);
  await button(page, accept).click();
  await expect(button(page, confirm)).toHaveCount(0);
  if (await button(page, close).isVisible()) await button(page, close).click();
  await near(page, outing.start, true).not.toBeLessThan(0.7);

  await page.reload();
  await waitScene(page);
  await near(page, outing.arrival, true).toBeLessThan(0.12);
  await expect(panel(page)).not.toBeVisible();

  const midway = { x: 10.25, y: 9.25 };
  await tap(page, isMobile, midway);
  await near(page, midway).toBeLessThan(0.28);
  await tap(page, isMobile, lookout);
  await near(page, outing.arrivalApproach).toBeLessThan(0.42);
  await expect(button(page, confirm)).toBeEnabled();
  await canvas(page).screenshot({
    path: info.outputPath("beihai-weekend-lookout.png"),
    scale: "css",
  });
  await button(page, confirm).click();
  await expect(panel(page)).toContainText(outing.finish.zh);
  await expect(button(page, confirm)).toHaveCount(0);
  await panel(page).screenshot({
    path: info.outputPath("beihai-weekend-dialogue.png"),
    scale: "css",
  });
  if (await button(page, close).isVisible()) await button(page, close).click();
  await near(page, outing.start, true).toBeLessThan(0.12);
  expect(await readGuarded(page)).toEqual(before);
});

test("closing the invitation leaves it available; declining survives reload without moving Marta", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(60_000);
  await seed(page);
  await page.goto(preview);
  await waitScene(page);
  const before = await readGuarded(page);
  await tap(page, isMobile, actorBadge);
  await button(page, close).click();
  await expect(panel(page)).not.toBeVisible();
  await tap(page, isMobile, actorBadge);
  await expect(button(page, accept)).toBeEnabled();
  await button(page, decline).click();
  await expect(button(page, accept)).toHaveCount(0);

  await page.reload();
  await waitScene(page);
  await near(page, outing.start, true).toBeLessThan(0.12);
  await tap(page, isMobile, actorBadge);
  await expect(button(page, accept)).toHaveCount(0);
  expect(await readGuarded(page)).toEqual(before);
});

test("weekday browsing does not offer the weekend outing", async ({
  page,
  isMobile,
}) => {
  await seed(page, false);
  await page.goto(preview);
  await waitScene(page);
  await expect(page.getByLabel("Thời gian trong game")).toContainText(
    /Ngày 2.*11:00/,
  );
  const before = await readGuarded(page);
  await tap(page, isMobile, actorBadge);
  await expect(panel(page)).not.toBeVisible();
  expect(await readGuarded(page)).toEqual(before);
});
