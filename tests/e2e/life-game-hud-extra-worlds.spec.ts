import { expect, test, type Page } from "@playwright/test";
import { lifeWorldById } from "../../packages/core/life-worlds.ts";
import { atScene } from "./helpers/j11-hospitality.ts";

const cases = [
  { destination: "uk", worldId: "london-tube", locale: "en-GB" },
  { destination: "uk", worldId: "london-cafe", locale: "en-GB" },
  { destination: "china", worldId: "dongzhimen", locale: "zh-Hans-CN" },
] as const;

const chinaWalletKey = "lingotrip:life:wallet:v1:china";
const chinaTravelKey = "lingotrip:rpg:inventory:beijing:v1";
const londonTravelKey = "lingotrip:rpg:inventory:london:v1";

async function seed(
  page: Page,
  { destination, worldId }: (typeof cases)[number],
) {
  const world = lifeWorldById(destination, worldId)!;
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(
    (records) => {
      for (const [key, value] of Object.entries(records)) {
        if (localStorage.getItem(key) === null)
          localStorage.setItem(key, JSON.stringify(value));
      }
    },
    {
      [`lingotrip:life:character:v1:${destination}`]: {
        version: 1,
        revision: 1,
        character: {
          destination,
          name: "An Nhiên",
          role: "hospitality",
          goal: "career",
          beginning: worldId === "london-tube" ? "arrival" : "settling",
          look: "traveler-male",
        },
      },
      [`lingotrip:life:walk:v1:${destination}`]: {
        version: 1,
        walk: {
          world: worldId,
          position:
            worldId === "dongzhimen" ? { x: 7.46, y: 4.66 } : world.spawn,
        },
      },
      [chinaWalletKey]: {
        version: 1,
        destination: "china",
        inventory: {
          version: 1,
          journey: "beijing",
          fen: 2700,
          openingFen: 2700,
          wallet: [],
          lines: [{ kind: "stack", owner: "player", item: "water", count: 2 }],
          applied: [],
        },
      },
      [chinaTravelKey]: "preserve-travel-beijing",
      [londonTravelKey]: "preserve-travel-london",
    },
  );
  await page.goto(`/?mode=life&life=walk&destination=${destination}`);
  await atScene(page, worldId);
  return world;
}

const saved = (page: Page) =>
  page.evaluate(
    (keys) => keys.map((key) => localStorage.getItem(key)),
    [chinaWalletKey, chinaTravelKey, londonTravelKey],
  );

const deck = (page: Page) =>
  page.getByRole("navigation", { name: "Thanh công cụ Life", exact: true });

async function assertControlsOnScreen(page: Page) {
  await expect(deck(page)).toBeInViewport();
  for (const control of await deck(page).getByRole("button").all())
    await expect(control).toBeInViewport();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth === window.innerWidth,
    ),
  ).toBe(true);
}

for (const scene of cases) {
  const { destination, worldId, locale } = scene;
  test(`default HUD uses ${worldId} geometry, locale and saved-data scope`, async ({
    page,
    isMobile,
  }, info) => {
    test.setTimeout(45_000);
    const world = await seed(page, scene);
    const before = await saved(page);
    await assertControlsOnScreen(page);

    if (isMobile) {
      const scene = page.getByRole("region", {
        name: "Khu đi thử Life",
        exact: true,
      });
      const header = page.locator(".life-walk-header");
      await expect(header).toBeHidden();
      const stage = (await scene.boundingBox())!;
      const viewport = page.viewportSize()!;
      expect(stage.height).toBeGreaterThan(viewport.height - 40);
      for (const control of [
        deck(page),
        page.getByRole("complementary", { name: "Nhiệm vụ hiện tại" }),
        page.getByRole("button", {
          name: `Bản đồ: ${world.title}`,
          exact: true,
        }),
      ]) {
        const rect = (await control.boundingBox())!;
        expect(rect.x).toBeGreaterThanOrEqual(stage.x);
        expect(rect.y).toBeGreaterThanOrEqual(stage.y);
        expect(rect.x + rect.width).toBeLessThanOrEqual(stage.x + stage.width);
        expect(rect.y + rect.height).toBeLessThanOrEqual(
          stage.y + stage.height,
        );
      }
      if (worldId === "dongzhimen") {
        const sign = page.getByRole("region", { name: "Chuyến tàu mô phỏng" });
        await expect(sign).toContainText("không phải lịch tàu thật");
        await expect(sign).toBeInViewport();
        const notice = (await sign.boundingBox())!;
        expect(notice.height).toBeLessThan(stage.height / 4);
        expect(notice.y).toBeGreaterThan(stage.y + stage.height / 2);
      }
    }

    const mapName = `Bản đồ: ${world.title}`;
    const map = page.getByRole("button", { name: mapName, exact: true });
    const svg = map.locator("[data-spatial-interior-minimap]");
    await expect(svg).toHaveAttribute("data-spatial-interior-minimap", worldId);
    const player = "[data-spatial-interior-player]";
    const point = await svg.locator(player).getAttribute("transform");
    expect(point).toMatch(/translate\(/u);
    expect(
      await svg.locator("[data-spatial-interior-portal]").count(),
    ).toBeGreaterThan(0);
    await map.click();
    const full = page.getByRole("dialog", { name: mapName, exact: true });
    await expect(full.locator(player)).toHaveAttribute("transform", point!);
    await full.getByRole("button", { name: "Đóng", exact: true }).click();
    await expect(full).not.toBeVisible();
    await expect(map).toBeFocused();

    const wallet = deck(page).getByRole("button", { name: "Ví", exact: true });
    if (destination === "uk") {
      await expect(wallet).toHaveCount(0);
      await deck(page)
        .getByRole("button", { name: "Túi đồ", exact: true })
        .click();
      const bag = page.getByRole("dialog", { name: "Túi đồ", exact: true });
      await expect(bag).toContainText(
        "Khu vực này chưa có túi đồ và ví Life riêng.",
      );
      await expect(bag).not.toContainText("Chai nước");
      await bag.getByRole("button", { name: "Đóng", exact: true }).click();

      await deck(page)
        .getByRole("button", { name: "Nhật ký", exact: true })
        .click();
      const journal = page.getByRole("dialog", {
        name: "Nhật ký",
        exact: true,
      });
      await expect(journal).toContainText(
        "Nơi này chưa có nhật ký nghề cho nhân vật của bạn.",
      );
      await journal.getByRole("button", { name: "Đóng", exact: true }).click();
    } else {
      await expect(wallet).toBeVisible();
    }

    const vocabRequest = page.waitForRequest(
      (req) =>
        new URL(req.url()).pathname === `/api/v1/language/${locale}/${worldId}`,
    );
    await deck(page)
      .getByRole("button", { name: "Từ vựng", exact: true })
      .click();
    await vocabRequest;
    const vocab = page.getByRole("dialog", { name: "Từ vựng", exact: true });
    await expect(vocab).toBeVisible();
    await vocab.getByRole("button", { name: "Đóng", exact: true }).click();

    const menuTrigger = deck(page).getByRole("button", {
      name: "Menu",
      exact: true,
    });
    await menuTrigger.click();
    const menu = page.getByRole("dialog", { name: "Menu", exact: true });
    await expect(menu).toContainText(`Bạn đang ở ${world.title}.`);
    const create = menu.getByRole("link", {
      name: "Chỉnh nhân vật",
      exact: true,
    });
    await expect(create).toHaveAttribute(
      "href",
      new RegExp(`destination=${destination}`, "u"),
    );
    await menu.getByRole("button", { name: "Đóng", exact: true }).click();
    await expect(menuTrigger).toBeFocused();
    expect(await saved(page)).toEqual(before);
    await page.screenshot({ path: info.outputPath(`${worldId}-hud.png`) });

    if (isMobile && worldId === "london-cafe") {
      await page.setViewportSize({ width: 812, height: 375 });
      await assertControlsOnScreen(page);
      await menuTrigger.tap();
      await expect(menu).toBeInViewport();
      await expect(
        menu.getByRole("button", { name: "Đóng", exact: true }),
      ).toBeInViewport();
      await menu.getByRole("button", { name: "Đóng", exact: true }).tap();
      await expect(menuTrigger).toBeFocused();
      await page.screenshot({
        path: info.outputPath(`${worldId}-hud-landscape.png`),
      });
    }
  });
}
