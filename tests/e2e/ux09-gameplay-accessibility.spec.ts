import { expect, test, type Locator, type Page } from "@playwright/test";
import { airportArrivals } from "../../apps/web/src/airport-arrivals.ts";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { worldById } from "../../packages/core/content.ts";
import { fresh } from "../../packages/core/profile.ts";
import type { Point } from "../../packages/core/world.ts";

const world = airportArrivals(worldById.get("pek-arrivals")!);
const guide = world.entities.find((e) => e.id === "mei")!;
const stage = (page: Page) =>
  page.getByRole("region", { name: "Thế giới trò chơi", exact: true });
const nearby = (page: Page) =>
  stage(page).getByRole("button", { name: "Tương tác quanh đây", exact: true });

async function open(page: Page, p: Point = { x: 6.13, y: 5.68 }) {
  const profile = fresh(world.id);
  await page.addInitScript(
    (p) => {
      if (!localStorage.getItem("lingotrip:profile:v1"))
        localStorage.setItem("lingotrip:profile:v1", JSON.stringify(p));
    },
    {
      ...profile,
      position: p,
      settings: { ...profile.settings, reducedMotion: false },
    },
  );
  await page.goto("/?mode=travel");
  await expect(
    stage(page).locator('canvas[data-scene="pek-arrivals"]'),
  ).toHaveAttribute("data-renderer", "layered");
  await expect(nearby(page)).toBeEnabled();
}
async function tabTo(page: Page, to: Locator) {
  for (let n = 0; n < 16; n++) {
    if (await to.evaluate((el) => el === document.activeElement)) return;
    await page.keyboard.press("Tab");
  }
  await expect(to).toBeFocused();
}
async function realTap(page: Page, to: Point, lift = 0) {
  const canvas = stage(page).locator("canvas");
  const box = (await canvas.boundingBox())!;
  const pos = layerProject(to);
  const { cx, cy, zoom } = await canvas.evaluate((el) => ({
    cx: Number(el.dataset.cameraX),
    cy: Number(el.dataset.cameraY),
    zoom: Number(el.dataset.cameraZoom),
  }));
  const x = box.x + box.width / 2 + (pos.x - cx) * zoom;
  const y = box.y + box.height / 2 + (pos.y - cy - lift) * zoom;
  expect(x).toBeGreaterThan(box.x);
  expect(x).toBeLessThan(box.x + box.width);
  expect(y).toBeGreaterThan(box.y);
  expect(y).toBeLessThan(box.y + box.height);
  expect(
    await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.tagName,
      { x, y },
    ),
  ).toBe("CANVAS");
  await page.touchscreen.tap(x, y);
}

test("keyboard opens Nearby, filters the named NPC, and returns focus after dismissal", async ({
  page,
}) => {
  await open(page);
  const trigger = nearby(page);
  await tabTo(page, trigger);
  await expect(trigger).toBeFocused();
  expect(
    await trigger.evaluate(
      (el) =>
        el.matches(":focus-visible") &&
        getComputedStyle(el).outlineStyle === "solid",
    ),
  ).toBe(true);
  await page.keyboard.press("Enter");
  const menu = page.getByRole("dialog", { name: "Tương tác quanh đây" });
  await expect(
    menu.getByRole("button", { name: "Đóng", exact: true }),
  ).toBeFocused();
  const search = menu.getByRole("searchbox", { name: "Tìm điểm quanh đây" });
  await tabTo(page, search);
  await page.keyboard.type("ly mai");
  const target = menu
    .getByRole("region", { name: "Nhân vật" })
    .getByRole("button", { name: "Lý Mai", exact: true });
  await expect(target).toBeVisible();
  await tabTo(page, target);
  await page.keyboard.press("Enter");
  const dialogue = page.getByRole("dialog", { name: "Lý Mai", exact: true });
  await expect(dialogue.getByRole("heading", { name: "Lý Mai" })).toBeVisible();
  await expect(
    dialogue.getByRole("button", { name: "Đóng", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Tab");
  expect(
    await dialogue.evaluate((el) => el.contains(document.activeElement)),
  ).toBe(true);
  await page.keyboard.press("Escape");
  await expect(dialogue).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await page.keyboard.press("Space");
  await expect(menu).toBeVisible();
  await expect(search).toHaveValue("");
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
});

test("the contextual shortcut restores focus to its visible invoking control", async ({
  page,
}) => {
  await open(page);
  const quick = page.getByRole("button", {
    name: "Mở nhanh: Lý Mai",
    exact: true,
  });
  await expect(quick).toBeVisible();
  await tabTo(page, quick);
  await page.keyboard.press("Enter");
  const dialogue = page.getByRole("dialog", { name: "Lý Mai", exact: true });
  await expect(
    dialogue.getByRole("button", { name: "Đóng", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialogue).toHaveCount(0);
  await expect(quick).toBeFocused();
});

test("the in-game reduced-motion setting persists and leaves keyboard movement available", async ({
  page,
}) => {
  await open(page, { x: 7.0, y: 6.1 });
  const settings = page.getByRole("button", { name: "Cài đặt", exact: true });
  await tabTo(page, settings);
  await page.keyboard.press("Enter");
  const control = page.getByRole("checkbox", {
    name: "Giảm chuyển động",
    exact: true,
  });
  await tabTo(page, control);
  await page.keyboard.press("Space");
  await expect(control).toBeChecked();
  await page.keyboard.press("Escape");
  await expect(settings).toBeFocused();
  await expect(stage(page)).toHaveAttribute("data-still", "true");
  await page.reload();
  await expect(stage(page)).toHaveAttribute("data-still", "true");
  await expect(nearby(page)).toBeEnabled();
  const start = await stage(page).getAttribute("data-position");
  await page.keyboard.down("ArrowRight");
  try {
    await expect(stage(page)).not.toHaveAttribute("data-position", start!);
  } finally {
    await page.keyboard.up("ArrowRight");
  }
});

for (const width of [375, 320])
  test(`${width}px touch HUD stays outside the canvas and supports direct walking and interaction`, async ({
    page,
    isMobile,
  }, info) => {
    test.skip(!isMobile, "Playwright touch emulation only");
    await page.setViewportSize({ width, height: width === 320 ? 650 : 812 });
    // The full movement hint is shown in the open aisle; nearer the NPC it
    // yields to the named quick action. Verify both learner-facing states.
    await open(page, { x: 7.65, y: 6.23 });
    const worldBox = (await stage(page).locator("canvas").boundingBox())!;
    const control = nearby(page);
    const full = stage(page).getByRole("button", { name: "Toàn màn hình" });
    for (const node of [control, full]) {
      const box = (await node.boundingBox())!;
      expect(box.width).toBeGreaterThanOrEqual(44);
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.y).toBeGreaterThanOrEqual(worldBox.y + worldBox.height);
    }
    await expect(
      page.getByText(
        "Chạm sàn để đi. Chạm nhân vật hoặc đồ vật để tương tác.",
        { exact: true },
      ),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy();
    const colors = await control.evaluate((el) => {
      const { color, backgroundColor, backgroundImage } = getComputedStyle(el);
      return { color, backgroundColor, backgroundImage };
    });
    const luminance = (rgb: string) => {
      const channels = rgb.match(/\d+(?:\.\d+)?/g)?.map(Number);
      if (!channels || channels.length !== 3)
        throw new Error("Expected solid RGB colors: " + rgb);
      return channels.reduce((sum, c, i) => {
        const n = c / 255;
        return (
          sum +
          ([0.2126, 0.7152, 0.0722][i] ?? 0) *
            (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4)
        );
      }, 0);
    };
    expect(colors.backgroundImage).toBe("none");
    const sorted = [
      luminance(colors.color),
      luminance(colors.backgroundColor),
    ].sort((a, b) => a - b);
    const ratio = (sorted[1]! + 0.05) / (sorted[0]! + 0.05);
    expect(ratio).toBeGreaterThanOrEqual(4.5);
    await info.attach("nearby-button-contrast", {
      body: JSON.stringify({ ...colors, ratio }),
      contentType: "application/json",
    });
    await realTap(page, { x: 6.85, y: 5.75 });
    await expect
      .poll(async () => {
        const [x, y] = (await stage(page).getAttribute("data-position"))!
          .split(",")
          .map(Number);
        return Math.hypot(x - 6.85, y - 5.75);
      })
      .toBeLessThan(0.18);
    await expect(
      page.getByRole("button", { name: "Mở nhanh: Lý Mai", exact: true }),
    ).toBeVisible();
    await realTap(page, guide, 38);
    const dialogue = page.getByRole("dialog", { name: "Lý Mai", exact: true });
    await expect(dialogue).toBeVisible();
    await dialogue.getByRole("button", { name: "Đóng", exact: true }).tap();
    await expect(dialogue).toHaveCount(0);
  });
