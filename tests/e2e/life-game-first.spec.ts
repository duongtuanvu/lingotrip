import { enterBeijingFromHome } from "./helpers/enter-public-world.ts";
import { expect, test, type Page } from "@playwright/test";

const KEY = "lingotrip:life:character:v1:china";
const saved = JSON.stringify({
  version: 1,
  revision: 1,
  character: {
    destination: "china",
    name: "An Nhiên",
    role: "logistics",
    goal: "career",
    beginning: "arrival",
    look: "traveler-male",
  },
});
async function seed(page: Page) {
  await page.addInitScript(
    ({ key, value }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, value);
    },
    { key: KEY, value: saved },
  );
}
async function layout(page: Page) {
  const measured = await page.locator(".life-play-screen").evaluate((el) => {
    const rect = (s: string) => {
      const { left, top, right, bottom, width, height } = el
        .querySelector(s)!
        .getBoundingClientRect();
      return { left, top, right, bottom, width, height };
    };
    return {
      scene: rect(".life-walk-stage"),
      quest: rect(".life-hud-quest"),
      map: rect(".life-hud-map-button"),
      toolbar: rect(".life-game-hud-bar"),
      viewport: [innerWidth, innerHeight],
      scroll: [
        document.documentElement.scrollWidth,
        document.documentElement.scrollHeight,
      ],
    };
  });
  expect(measured.scroll).toEqual(measured.viewport);
  expect(measured.scene.left).toBe(0);
  expect(measured.scene.top).toBe(0);
  expect(measured.scene.width).toBe(measured.viewport[0]);
  expect(measured.scene.height).toBe(measured.viewport[1]);
  expect(measured.quest.right).toBeLessThanOrEqual(measured.map.left);
  for (const item of [measured.quest, measured.map, measured.toolbar]) {
    expect(item.top).toBeGreaterThanOrEqual(0);
    expect(item.bottom).toBeLessThanOrEqual(measured.scene.bottom);
  }
}
test("returning player sees only their chosen world, with a viewport-anchored HUD", async ({
  page,
}) => {
  await seed(page);
  let release!: () => void;
  const permit = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/art/career/scenery.bin", async (route) => {
    await permit;
    await route.continue();
  });
  try {
    await enterBeijingFromHome(page);
    const canvas = page.locator(".life-play-screen .world canvas");
    await expect(canvas).toHaveAttribute("data-scene", "pek-arrivals");
    await expect(canvas).toBeHidden();
    await expect(
      page.getByText("Đang mở LingoTrip…", { exact: true }),
    ).toBeVisible();
    await expect(page.locator(".life-walk-header")).toHaveCount(0);
  } finally {
    release();
  }
  await expect(page.locator("canvas[data-world3d='pek-arrivals']")).toBeVisible(
    { timeout: 30_000 },
  );
  await layout(page);
  const pos = () =>
    page.locator(".life-walk-stage").getAttribute("data-position");
  const start = await pos();
  const quest = page.locator(".life-hud-quest summary");
  await quest.click();
  await expect(page.locator(".life-hud-quest details")).toHaveAttribute(
    "open",
    "",
  );
  const map = page.getByRole("button", { name: /^Bản đồ:/u });
  await map.click();
  await expect(page.getByRole("dialog", { name: /Bản đồ:/u })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(map).toBeFocused();
  const menu = page.getByRole("button", { name: "Menu", exact: true });
  await menu.click();
  await expect(
    page.getByRole("dialog", { name: "Menu", exact: true }),
  ).toContainText("An Nhiên");
  await expect(
    page.getByRole("link", { name: "Chơi chế độ Du lịch" }),
  ).toHaveAttribute("href", "/?mode=travel");
  await page.getByRole("button", { name: "Đồng hồ và lịch làm việc" }).click();
  await expect(page.getByLabel("Thời gian trong game")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  expect(await pos()).toBe(start);
  await page.reload();
  await expect(page.locator("canvas[data-world3d='pek-arrivals']")).toBeVisible(
    { timeout: 30_000 },
  );
  await layout(page);
  expect(await page.evaluate((k) => localStorage.getItem(k), KEY)).toBe(saved);
});
test("failed 3D asset reveals the playable classic scene, not a permanent loader", async ({
  page,
}) => {
  await seed(page);
  await page.route("**/art/career/scenery.bin", (route) =>
    route.abort("failed"),
  );
  await enterBeijingFromHome(page);
  const classic = page.locator(
    ".life-play-screen canvas[data-scene='pek-arrivals']",
  );
  await expect(classic).toBeVisible({ timeout: 30_000 });
  await expect(classic).not.toHaveAttribute("data-world3d", /.+/u);
  await expect(page.locator(".life-walk-stage")).toHaveAttribute(
    "aria-busy",
    "false",
  );
  await layout(page);
});
