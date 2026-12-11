import { expect, test, type Page } from "@playwright/test";
import { designMarketFloor } from "../../apps/web/src/market-floor-plan.ts";
import { worldById } from "../../packages/core/content.ts";
import {
  atScene,
  hotel,
  stage,
  tapPoint,
  walkTo,
} from "./helpers/j11-hospitality.ts";

const walletKey = "lingotrip:life:wallet:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const lifeUrl = "/?mode=life&life=walk&destination=china";
const marker = "[data-market-player], [data-spatial-interior-player]";
const dock = (page: Page) =>
  page.getByRole("navigation", { name: "Thanh công cụ Life" });
const quest = (page: Page) =>
  page.getByRole("complementary", { name: "Nhiệm vụ hiện tại" });
const map = (page: Page) => page.getByRole("button", { name: /^Bản đồ:/u });
const market = designMarketFloor(worldById.get("market")!);
const sun = market.entities.find(({ id }) => id === "sun")!;

async function seed(
  page: Page,
  world: "market" | "hotel",
  role: "logistics" | "hospitality",
) {
  const position = world === "market" ? { x: 7.55, y: 9.1 } : hotel.spawn;
  const creditId = "life-wage-logistics-day-1";
  const expenseId = "life-expense-water-qiao-r1";
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(
    (records) => {
      for (const [key, value] of Object.entries(records)) {
        if (localStorage.getItem(key) === null)
          localStorage.setItem(key, JSON.stringify(value));
      }
    },
    {
      "lingotrip:life:character:v1:china": {
        version: 1,
        revision: 1,
        character: {
          destination: "china",
          name: "An Nhiên",
          role,
          goal: "career",
          beginning: "settling",
          look: "traveler-male",
        },
      },
      "lingotrip:life:walk:v1:china": {
        version: 1,
        walk: { world, position },
      },
      [walletKey]: {
        version: 1,
        destination: "china",
        inventory: {
          version: 1,
          journey: "beijing",
          fen: 700,
          openingFen: 0,
          wallet: [
            { id: creditId, deltaFen: 1000, afterFen: 1000 },
            { id: expenseId, deltaFen: -300, afterFen: 700 },
          ],
          lines: [
            { kind: "stack", owner: "player", item: "water", count: 1 },
            {
              kind: "stack",
              owner: "npc:convenience:qiao",
              item: "water",
              count: 11,
            },
          ],
          applied: [creditId, "life-stock-convenience-qiao-v1", expenseId],
        },
      },
      [travelKey]: "independent-travel",
    },
  );
  await page.goto(lifeUrl);
  await atScene(page, world);
}

async function checkLayout(page: Page) {
  await expect(quest(page)).toBeVisible();
  await expect(map(page)).toBeVisible();
  await expect(dock(page)).toBeInViewport();
  const left = (await quest(page).boundingBox())!;
  const right = (await map(page).boundingBox())!;
  const bottom = (await dock(page).boundingBox())!;
  expect(left.x + left.width).toBeLessThanOrEqual(right.x);
  expect(Math.abs(right.y - left.y)).toBeLessThan(5);
  expect(bottom.y).toBeGreaterThan(right.y + right.height);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth === window.innerWidth,
    ),
  ).toBe(true);
}

const bytes = (page: Page) =>
  page.evaluate(
    (keys) => keys.map((key) => localStorage.getItem(key)),
    [walletKey, travelKey],
  );

test("default market HUD reads real Life tools and returns focus and movement to gameplay", async ({
  page,
  isMobile,
}, info) => {
  test.setTimeout(60_000);
  await seed(page, "market", "logistics");
  await checkLayout(page);
  const saved = await bytes(page);
  const initialMarker = await map(page)
    .locator(marker)
    .getAttribute("transform");
  expect(initialMarker).toMatch(/translate\(/u);
  await expect(quest(page)).toContainText(/đóng gói|ca logistics/iu);
  await page.screenshot({ path: info.outputPath("market-default-hud.png") });

  for (const [button, name] of [
    ["Túi đồ", "Túi đồ"],
    ["Nhật ký", "Nhật ký"],
    ["Từ vựng", "Từ vựng"],
    ["Ví", "Ví Life"],
    ["Menu", "Menu"],
  ] as const) {
    const trigger = dock(page).getByRole("button", {
      name: button,
      exact: true,
    });
    await trigger.click();
    const panel = page.getByRole("dialog", { name, exact: true });
    await expect(panel).toBeVisible();
    if (name === "Túi đồ") {
      await expect(panel).toContainText("Chai nước");
      await expect(panel).toContainText("×1");
    }
    if (name === "Ví Life") {
      await expect(panel).toContainText(/7(?:[,.]00)?\s*CNY/u);
      await expect(panel).toContainText("Giao dịch gần đây");
    }
    if (name === "Nhật ký")
      await expect(
        panel.getByText("Nhật ký nghề", { exact: true }),
      ).toBeVisible();
    if (name === "Menu")
      await expect(
        panel.getByRole("link", { name: "Chơi chế độ Du lịch" }),
      ).toBeVisible();
    if (name === "Từ vựng")
      await expect(panel).toContainText(
        /tải được từ vựng|chưa có từ vựng|[\u3400-\u9fff]/iu,
      );
    if (name === "Túi đồ") await page.keyboard.press("Escape");
    else await panel.getByRole("button", { name: "Đóng", exact: true }).click();
    await expect(panel).not.toBeVisible();
    await expect(trigger).toBeFocused();
  }

  await walkTo(page, isMobile, "market", { x: 8.25, y: 9.75 });
  await expect(map(page).locator(marker)).not.toHaveAttribute(
    "transform",
    initialMarker!,
  );
  await tapPoint(page, isMobile, "market", sun, 34);
  const work = page.getByRole("region", { name: "Thực hành logistics ở chợ" });
  await expect(work).toBeVisible();
  await work.getByRole("button", { name: "Đóng", exact: true }).click();
  await expect(stage(page)).toBeFocused();
  expect(await bytes(page)).toEqual(saved);
});

test("default hotel HUD opens its actual floor plan and restores map focus", async ({
  page,
}, info) => {
  await seed(page, "hotel", "hospitality");
  await checkLayout(page);
  await expect(quest(page)).toContainText("Thực hành tại quầy lễ tân");
  const trigger = map(page);
  const label = (await trigger.getAttribute("aria-label"))!;
  await expect(
    trigger.locator("[data-spatial-interior-minimap]"),
  ).toHaveAttribute("data-spatial-interior-minimap", "hotel");
  const current = await trigger.locator(marker).getAttribute("transform");
  expect(current).toMatch(/translate\(/u);
  await trigger.click();
  const panel = page.getByRole("dialog", { name: label, exact: true });
  await expect(panel).toBeVisible();
  await expect(panel.locator(marker)).toHaveAttribute("transform", current!);
  await page.screenshot({ path: info.outputPath("hotel-default-hud-map.png") });
  await page.keyboard.press("Escape");
  await expect(panel).not.toBeVisible();
  await expect(trigger).toBeFocused();
});
