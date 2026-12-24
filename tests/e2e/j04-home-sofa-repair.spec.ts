import { expect, test, type Page } from "@playwright/test";
import type { Point } from "../../packages/core/world.ts";
import { clearWordCard } from "./helpers/life-object.ts";
const stage = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
async function tap(page: Page, mobile: boolean, to: Point) {
  const canvas = stage(page).locator("canvas");
  await expect(canvas).toHaveAttribute("data-camera-zoom", /\d/);
  await canvas.scrollIntoViewIfNeeded();
  const box = (await canvas.boundingBox())!;
  const cam = await canvas.evaluate((el) => ({
    x: Number(el.dataset.cameraX),
    y: Number(el.dataset.cameraY),
    z: Number(el.dataset.cameraZoom),
  }));
  const at = {
    x: box.x + box.width / 2 + (to.x - cam.x) * cam.z,
    y: box.y + box.height / 2 + (to.y - cam.y) * cam.z,
  };
  await clearWordCard(page, at);
  expect(
    await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.tagName,
      at,
    ),
  ).toBe("CANVAS");
  if (mobile) await page.touchscreen.tap(at.x, at.y);
  else await page.mouse.click(at.x, at.y);
}
const walletKey = "lingotrip:life:wallet:v1:china";
const home = "beijing-life-apartment";
const clockKey = "lingotrip:life:clock:v1:china";
const canvas = (page: Page) => stage(page).locator("canvas");
const panel = (page: Page) =>
  page.getByRole("region", { name: "Sửa ghế sofa" });
const fixture = {
  "lingotrip:life:character:v1:china": {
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
    walk: { world: home, position: { x: 4.5, y: 6.4 } },
  },
  [clockKey]: {
    version: 1,
    destination: "china",
    clock: { version: 1, elapsedMinutes: 480 },
  },
  [walletKey]: {
    version: 1,
    destination: "china",
    inventory: {
      version: 1,
      journey: "beijing",
      fen: 6500,
      openingFen: 0,
      applied: ["life-wage-test", "life-expense-apartment-lease-d1"],
      wallet: [
        { id: "life-wage-test", deltaFen: 10000, afterFen: 10000 },
        {
          id: "life-expense-apartment-lease-d1",
          deltaFen: -3500,
          afterFen: 6500,
        },
      ],
      lines: [
        { kind: "stack", item: "tomato", owner: "player", count: 2 },
        { kind: "stack", item: "egg", owner: "player", count: 2 },
      ],
    },
  },
};
const sofaBadge = "data-life-home-sofa-badge";
const sofaState = "data-life-home-sofa-state";
const repairMarker = "j04-repair-v1-sofa";
const repairButton = (page: Page) =>
  panel(page).getByRole("button", { name: "Sửa vỏ đệm ghế sofa", exact: true });

async function openSofa(page: Page, mobile: boolean) {
  const view = canvas(page);
  await expect(view).toHaveAttribute(sofaBadge, /^-?[0-9.]+,-?[0-9.]+$/u);
  const [x, y] = (await view.getAttribute(sofaBadge))!.split(",").map(Number);
  await tap(page, mobile, { x, y });
  await expect(panel(page)).toBeVisible({ timeout: 16000 });
}

async function seed(page: Page, { preview = true, expired = false } = {}) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const records = structuredClone(fixture);
  if (expired) records[clockKey].clock.elapsedMinutes = 14 * 1440 + 720;
  await page.addInitScript((records) => {
    for (const [key, value] of Object.entries(records))
      if (localStorage.getItem(key) === null)
        localStorage.setItem(key, JSON.stringify(value));
  }, records);
  await page.goto(
    `/?life=walk&destination=china${preview ? "&life-home-repair=preview" : ""}`,
  );
  await expect(canvas(page)).toHaveAttribute("data-scene", home);
}

const saved = (page: Page, key: string) =>
  page.evaluate((key) => localStorage.getItem(key), key);
const inventory = async (page: Page) =>
  JSON.parse((await saved(page, walletKey))!)
    .inventory as (typeof fixture)[typeof walletKey]["inventory"];

test("the real sofa visibly changes and records one repair without charging or moving home objects", async ({
  page,
  isMobile,
}, info) => {
  await seed(page);
  const view = canvas(page);
  const clock = await saved(page, clockKey);
  const expected = await inventory(page);
  await expect(view).toHaveAttribute(sofaState, "needs-repair");
  await openSofa(page, isMobile);
  const badge = await view.getAttribute(sofaBadge);
  expect(badge).not.toBeNull();
  await stage(page).screenshot({
    path: info.outputPath("sofa-before.png"),
    scale: "css",
  });

  const button = repairButton(page);
  await expect(button).toBeEnabled();
  if (isMobile) await button.tap();
  else await button.click();

  await expect(view).toHaveAttribute(sofaState, "repaired");
  await expect(view).toHaveAttribute(sofaBadge, badge!);
  await stage(page).screenshot({
    path: info.outputPath("sofa-after.png"),
    scale: "css",
  });
  expect(await inventory(page)).toEqual({
    ...expected,
    applied: [...expected.applied, repairMarker],
  });
  expect(await saved(page, clockKey)).toBe(clock);
  const wallet = await saved(page, walletKey);

  await page.reload();
  await expect(view).toHaveAttribute(sofaState, "repaired");
  await openSofa(page, isMobile);
  await expect(repairButton(page)).not.toBeEnabled();
  expect(await view.getAttribute(sofaBadge)).toBe(badge);
  expect(await saved(page, walletKey)).toBe(wallet);
  expect(await saved(page, clockKey)).toBe(clock);
});

test("expired lease cannot change the sofa, wallet or clock", async ({
  page,
  isMobile,
}) => {
  await seed(page, { expired: true });
  const before = await saved(page, walletKey);
  const clock = await saved(page, clockKey);
  await openSofa(page, isMobile);
  await expect(repairButton(page)).toBeDisabled();
  await expect(canvas(page)).not.toHaveAttribute(sofaState, "repaired");
  expect(await saved(page, walletKey)).toBe(before);
  expect(await saved(page, clockKey)).toBe(clock);
  expect((await inventory(page)).applied).not.toContain(repairMarker);
});

test("normal apartment keeps the original sofa behavior without the preview", async ({
  page,
}) => {
  await seed(page, { preview: false });
  await expect(canvas(page)).not.toHaveAttribute(sofaBadge, /./);
  await expect(canvas(page)).not.toHaveAttribute(sofaState, /./);
  await expect(panel(page)).toHaveCount(0);
  expect((await inventory(page)).applied).not.toContain(repairMarker);
});
