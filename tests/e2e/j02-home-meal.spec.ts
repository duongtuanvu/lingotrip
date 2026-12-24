import { expect, test, type Page } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import type { Point } from "../../packages/core/world.ts";
import { clearWordCard } from "./helpers/life-object.ts";
const stage = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
async function tap(
  page: Page,
  mobile: boolean,
  to: Point,
  lift = 0,
  projected = false,
) {
  const canvas = stage(page).locator("canvas");
  await expect(canvas).toHaveAttribute("data-camera-zoom", /\d/);
  await canvas.scrollIntoViewIfNeeded();
  const box = (await canvas.boundingBox())!;
  const cam = await canvas.evaluate((el) => ({
    x: Number(el.dataset.cameraX),
    y: Number(el.dataset.cameraY),
    z: Number(el.dataset.cameraZoom),
  }));
  const p = projected ? to : layerProject(to);
  const at = {
    x: box.x + box.width / 2 + (p.x - cam.x) * cam.z,
    y: box.y + box.height / 2 + (p.y - cam.y - lift) * cam.z,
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
  page.getByRole("region", { name: "Nấu ăn trong căn hộ" });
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
async function clickFixture(
  page: Page,
  mobile: boolean,
  target: "kitchen" | "table",
) {
  const badge = await canvas(page).getAttribute(
    `data-life-home-${target}-badge`,
  );
  expect(badge).toMatch(/^-?[0-9.]+,-?[0-9.]+$/u);
  const [x, y] = badge!.split(",").map(Number);
  await tap(page, mobile, { x, y }, 0, true);
  await expect(panel(page)).toBeVisible({ timeout: 16000 });
}
async function seed(page: Page, preview = true) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript((records) => {
    for (const [key, value] of Object.entries(records))
      if (localStorage.getItem(key) === null)
        localStorage.setItem(key, JSON.stringify(value));
  }, fixture);
  await page.goto(
    `/?life=walk&destination=china${preview ? "&life-home-meal=preview" : ""}`,
  );
  await expect(canvas(page)).toHaveAttribute("data-scene", home);
}

test("physical apartment supper uses the kitchen, table and sink and restores its plate", async ({
  page,
  isMobile,
}, info) => {
  test.setTimeout(90_000);
  await seed(page);
  const click = async (name: string) => {
    const button = panel(page).getByRole("button", { name, exact: true });
    if (isMobile) await button.tap();
    else await button.click();
  };
  await clickFixture(page, isMobile, "kitchen");
  const dock = page.locator(".life-action-dock");
  await expect(dock).toBeFocused();
  await expect(
    panel(page).getByRole("button", { name: "Sơ chế cà chua và trứng" }),
  ).toBeInViewport();
  await page.keyboard.press("Escape");
  await expect(dock).toHaveCount(0);
  await expect(stage(page)).toBeFocused();
  await clickFixture(page, isMobile, "kitchen");
  await click("Sơ chế cà chua và trứng");
  await expect(canvas(page)).toHaveAttribute(
    "data-life-home-dish",
    "counter-bowl",
  );
  await click("Nấu trứng xào cà chua");
  await expect(canvas(page)).toHaveAttribute(
    "data-life-home-dish",
    "kitchen-full",
  );
  await page.reload();
  await expect(canvas(page)).toHaveAttribute(
    "data-life-home-dish",
    "kitchen-full",
  );
  await clickFixture(page, isMobile, "table");
  await click("Bày món ra bàn");
  await expect(canvas(page)).toHaveAttribute(
    "data-life-home-dish",
    "table-full",
  );
  await click("Quay lại căn hộ");
  await stage(page).screenshot({
    path: info.outputPath("home-table-meal.png"),
    scale: "css",
  });
  await clickFixture(page, isMobile, "table");
  await click("Dùng bữa");
  await expect(canvas(page)).toHaveAttribute(
    "data-life-home-dish",
    "table-empty",
  );
  await click("Quay lại căn hộ");
  await clickFixture(page, isMobile, "kitchen");
  await click("Dọn đĩa ở bồn rửa");
  await expect(panel(page)).toContainText("Bạn đã dọn đĩa xong.");
  await expect(canvas(page)).not.toHaveAttribute("data-life-home-dish", /./);
  const raw = await page.evaluate(
    (key) => localStorage.getItem(key),
    walletKey,
  );
  const saved = JSON.parse(raw!).inventory;
  expect(saved.lines).toEqual([]);
  expect(saved.fen).toBe(6500);
  expect(saved.wallet).toEqual(fixture[walletKey].inventory.wallet);
  expect(saved.applied.slice(2)).toEqual(
    ["prep", "cook", "serve", "eat", "clean"].map(
      (step) => `j02-meal-v1-te-r2-${step}`,
    ),
  );
});

test("ordinary apartment cannot opt into meal affordances without the flag", async ({
  page,
}) => {
  await seed(page, false);
  await expect(canvas(page)).not.toHaveAttribute(
    "data-life-home-kitchen-badge",
    /./,
  );
  await expect(panel(page)).toHaveCount(0);
});
