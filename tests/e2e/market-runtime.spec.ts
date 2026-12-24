import { expect, test, type Page } from "@playwright/test";
import { beijingQuestCatalog } from "../../apps/web/src/market-quest.ts";
import { chooseProceduralQuest } from "../../packages/core/procedural-quests.ts";
import { marketOrderLabels } from "../../packages/language/market-order-catalog.ts";
import { fresh } from "../../packages/core/profile.ts";
import { worldById } from "../../packages/core/content.ts";
import {
  surfaceCamera,
  surfaceProject,
  surfaceScale,
  worldSurface,
} from "../../apps/web/src/world-perspective.ts";
import type { Point } from "../../packages/core/world.ts";

const world = worldById.get("market")!;
const surface = worldSurface(world.id)!;
const stage = (page: Page) =>
  page.getByRole("region", { name: "Thế giới trò chơi" });
const nearby = (page: Page) =>
  page.getByRole("button", { name: "Tương tác quanh đây" });
async function boot(page: Page, initialWorld = world.id) {
  const p = fresh(initialWorld);
  p.settings.reducedMotion = true;
  await page.addInitScript((p) => {
    if (!localStorage.getItem("lingotrip:profile:v1")) {
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(p));
    }
  }, p);
  // This suite keeps the original presentation and pixel projection under test.
  // The expanded default runs its own market floor, quest and event cases.
  await page.goto("/?market=legacy");
}
async function tapBadge(page: Page, touch: boolean, at: Point, height: number) {
  const canvas = stage(page).locator("canvas");
  await canvas.scrollIntoViewIfNeeded();
  const box = (await canvas.boundingBox())!;
  const [x, y] = (await stage(page).getAttribute("data-position"))!
    .split(",")
    .map(Number);
  const view = surfaceCamera(
    box.width,
    box.height,
    surface,
    surfaceProject({ x, y }, world, surface).x,
  );
  const p = surfaceProject(at, world, surface);
  const px = box.x + box.width / 2 + (p.x - view.x) * view.zoom;
  const py =
    box.y +
    box.height / 2 +
    (p.y - height * surfaceScale(p.y, surface) - 6 - view.y) * view.zoom;
  if (touch) await page.touchscreen.tap(px, py);
  else await page.mouse.click(px, py);
}
const close = (page: Page) =>
  page.getByRole("button", { name: "Đóng", exact: true }).click();

test("market entities can be tapped on canvas, move, persist and disappear in one world", async ({
  page,
  isMobile,
}, info) => {
  if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
  await boot(page);
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    "perspective",
  );
  await nearby(page).click();
  await expect(
    page.getByRole("button", { name: "Tiểu Hà", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Túi giấy của quầy", exact: true }),
  ).toHaveCount(0);
  await close(page);
  await tapBadge(page, isMobile, { x: 8.65, y: 8.8 }, 84);
  await expect(page.getByRole("dialog")).toContainText(
    "tìm chiếc túi giấy gần lối đi",
  );
  await close(page);
  await stage(page).screenshot({
    path: info.outputPath("market-pilot-active.png"),
  });
  const noOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth <= innerWidth,
  );
  expect(noOverflow).toBe(true);
  const beforePickup = Number(
    await stage(page).getAttribute("data-game-sequence"),
  );
  await tapBadge(page, isMobile, { x: 6.7, y: 9.9 }, 43);
  await expect(page.getByRole("dialog")).toContainText(
    "mang chiếc túi này đến cho Tiểu Hà",
  );
  await expect
    .poll(async () =>
      Number(await stage(page).getAttribute("data-game-sequence")),
    )
    .toBeGreaterThanOrEqual(beforePickup + 2);
  await close(page);
  await page.getByRole("button", { name: "Túi đồ và hộ chiếu" }).click();
  const items = page.getByRole("list", { name: "Vật phẩm mang theo" });
  await expect(
    items.getByText("Túi giấy của quầy", { exact: true }),
  ).toHaveCount(1);
  await expect(items.getByText("Vật phẩm nhiệm vụ")).toBeVisible();
  await page.screenshot({ path: info.outputPath("market-inventory.png") });
  await close(page);
  await page.reload();
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    "perspective",
  );
  await page.getByRole("button", { name: "Túi đồ và hộ chiếu" }).click();
  await expect(
    items.getByText("Túi giấy của quầy", { exact: true }),
  ).toHaveCount(1);
  await close(page);
  await nearby(page).click();
  await expect(
    page.getByRole("button", { name: "Túi giấy của quầy", exact: true }),
  ).toHaveCount(0);
  await close(page);
  const beforeHandoff = Number(
    await stage(page).getAttribute("data-game-sequence"),
  );
  await tapBadge(page, isMobile, { x: 8.6, y: 11.3 }, 84);
  await expect(page.getByRole("dialog")).toContainText(
    "Cảm ơn bạn đã mang chiếc túi giấy về quầy",
  );
  await expect
    .poll(async () =>
      Number(await stage(page).getAttribute("data-game-sequence")),
    )
    .toBeGreaterThanOrEqual(beforeHandoff + 2);
  await page.screenshot({ path: info.outputPath("market-pilot-return.png") });
  await close(page);
  await page.getByRole("button", { name: "Túi đồ và hộ chiếu" }).click();
  await expect(page.getByRole("dialog")).toContainText(
    "Bạn chưa có vật phẩm nào khác trong hành lý.",
  );
  await expect(items).toHaveCount(0);
  await close(page);
  await expect(stage(page)).toHaveAttribute("data-world", "market");
  await nearby(page).click();
  await expect(
    page.getByRole("button", { name: "Tiểu Hà", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Về ngõ Hutong", exact: true }),
  ).toBeVisible();
});

test("market fallback isometric navigation uses the live targets and keeps portal travel", async ({
  page,
}) => {
  await page.route("**/art/chibi/world/market.webp", (route) => route.abort());
  await boot(page);
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    "isometric",
  );
  await nearby(page).click();
  await page.getByRole("button", { name: "Tiểu Hà", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText(
    "tìm chiếc túi giấy gần lối đi",
  );
  await close(page);
  await nearby(page).click();
  await page
    .getByRole("button", { name: "Túi giấy của quầy", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toContainText(
    "Bạn đã nhặt được một chiếc túi giấy",
  );
  await close(page);
  await nearby(page).click();
  await page
    .getByRole("button", { name: "Về ngõ Hutong", exact: true })
    .click();
  await expect(stage(page)).toHaveAttribute("data-world", "hutong");
  await nearby(page).click();
  await expect(
    page.getByRole("button", { name: "Tiểu Hà", exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole("dialog", { name: "Tương tác quanh đây" })
    .getByRole("button", { name: "Đi chợ địa phương", exact: true })
    .click();
  await expect(stage(page)).toHaveAttribute("data-world", "market");
  await nearby(page).click();
  await page.getByRole("button", { name: "Tiểu Hà", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText("Cảm ơn bạn");
});

test("an authored rule reveals a card in the current market, survives reload and cleans up", async ({
  page,
  isMobile,
}, info) => {
  if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
  await boot(page);
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    "perspective",
  );
  await nearby(page).click();
  const card = page.getByRole("button", {
    name: "Thẻ thử trái cây",
    exact: true,
  });
  await expect(card).toHaveCount(0);
  await page
    .getByRole("button", { name: "Bàn thử vị trái cây", exact: true })
    .click();
  await expect(
    page.getByRole("dialog", { name: "Bàn thử vị trái cây", exact: true }),
  ).toBeVisible();
  await close(page);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await nearby(page).click();
  await expect(card).toBeVisible();
  await close(page);
  await page.reload();
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    "perspective",
  );
  await nearby(page).click();
  await expect(card).toBeVisible();
  await close(page);
  await stage(page).screenshot({
    path: info.outputPath("market-rule-card.png"),
  });
  await tapBadge(page, isMobile, { x: 11, y: 10.95 }, 43);
  await expect(
    page.getByRole("dialog", { name: "Thẻ thử trái cây", exact: true }),
  ).toContainText("một miếng trái cây");
  await close(page);
  await nearby(page).click();
  await expect(card).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Về ngõ Hutong", exact: true }),
  ).toBeVisible();
});

test("a market quest resumes after asking directions and grants one postcard only after the real portal", async ({
  page,
  isMobile,
}) => {
  if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
  await boot(page);
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    "perspective",
  );
  const quests = page.getByRole("button", { name: "Nhiệm vụ", exact: true });
  await quests.click();
  const local = page.getByRole("region", { name: "Nhiệm vụ quanh đây" });
  await local.getByRole("button", { name: "Nhận nhiệm vụ quanh đây" }).click();
  await expect(local).toContainText("Tôn Mỹ đường đến");
  await close(page);
  await nearby(page).click();
  await page.getByRole("button", { name: "Tôn Mỹ", exact: true }).click();
  await expect(
    page.getByRole("region", { name: "Chỉ dẫn nhiệm vụ" }),
  ).toContainText("Về ngõ Hutong");
  await close(page);
  await page.reload();
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    "perspective",
  );
  await quests.click();
  await expect(local).toContainText("Bạn hãy đi qua cổng được chỉ.");
  await close(page);
  await nearby(page).click();
  await page
    .getByRole("button", { name: "Về ngõ Hutong", exact: true })
    .click();
  await expect(stage(page)).toHaveAttribute("data-world", "hutong");
  await quests.click();
  await expect(local).toContainText("nhận một bưu thiếp khu phố");
  await close(page);
  await page.getByRole("button", { name: "Túi đồ và hộ chiếu" }).click();
  await expect(
    page.getByText("Bưu thiếp khu phố", { exact: true }),
  ).toHaveCount(1);
  await close(page);
  await page.reload();
  await expect(stage(page)).toHaveAttribute("data-world", "hutong");
  await page.getByRole("button", { name: "Túi đồ và hộ chiếu" }).click();
  await expect(
    page.getByText("Bưu thiếp khu phố", { exact: true }),
  ).toHaveCount(1);
});

test("recovery quest uses the genuine bag pickup and handoff, then awards one postcard", async ({
  page,
  isMobile,
}) => {
  if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
  await boot(page);
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    "perspective",
  );
  const quests = page.getByRole("button", { name: "Nhiệm vụ", exact: true });
  const helper = page.getByRole("button", { name: "Tiểu Hà", exact: true });
  await nearby(page).click();
  await helper.click();
  await expect(page.getByRole("dialog")).toContainText("tìm chiếc túi giấy");
  await close(page);
  await quests.click();
  const local = page.getByRole("region", { name: "Nhiệm vụ quanh đây" });
  await local.getByRole("button", { name: "Nhận nhiệm vụ quanh đây" }).click();
  await expect(local).toContainText("túi giấy");
  await close(page);
  await nearby(page).click();
  await helper.click();
  await expect(
    page.getByRole("region", { name: "Chỉ dẫn nhiệm vụ" }),
  ).toContainText("mang lại cho tôi");
  await close(page);
  await nearby(page).click();
  await page
    .getByRole("button", { name: "Túi giấy của quầy", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toContainText("Bạn đã nhặt được");
  await close(page);
  await page.reload();
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    "perspective",
  );
  await nearby(page).click();
  await helper.click();
  await expect(page.getByRole("dialog")).toContainText("Cảm ơn bạn");
  await close(page);
  await quests.click();
  await expect(local).toContainText("nhận một bưu thiếp khu phố");
  await close(page);
  await page.getByRole("button", { name: "Túi đồ và hộ chiếu" }).click();
  await expect(
    page.getByText("Bưu thiếp khu phố", { exact: true }),
  ).toHaveCount(1);
  await expect(
    page.getByText("Túi giấy của quầy", { exact: true }),
  ).toHaveCount(0);
});

test("conversation quest rewards only an existing successful dialogue branch", async ({
  page,
  isMobile,
}) => {
  if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
  await boot(page);
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    "perspective",
  );
  const quests = page.getByRole("button", { name: "Nhiệm vụ", exact: true });
  await quests.click();
  const local = page.getByRole("region", { name: "Nhiệm vụ quanh đây" });
  await local.getByRole("button", { name: "Nhận nhiệm vụ hội thoại" }).click();
  await expect(local).toContainText("hoàn thành cuộc hội thoại");
  await close(page);
  await nearby(page).click();
  await page.getByRole("button", { name: "Tôn Mỹ", exact: true }).click();
  const conversation = page.getByRole("region", { name: "Mua táo ở chợ" });
  await conversation.getByRole("button", { name: "Bắt đầu hội thoại" }).click();
  await conversation
    .getByRole("button", { name: /tôi muốn mua hai quả lê/i })
    .click();
  await expect(
    conversation.getByRole("button", { name: "Thử lại", exact: true }),
  ).toBeVisible();
  await conversation
    .getByRole("button", { name: "Thử lại", exact: true })
    .click();
  await conversation
    .getByRole("button", { name: /tôi muốn mua hai quả táo/i })
    .click();
  await conversation
    .getByRole("button", { name: /tổng giá của hai quả táo/i })
    .click();
  await expect(conversation).toContainText(
    "Bạn đã hỏi tổng giá của hai quả táo",
  );
  await close(page);
  await quests.click();
  await expect(local).toContainText("nhận một bưu thiếp khu phố");
  await close(page);
  await page.getByRole("button", { name: "Túi đồ và hộ chiếu" }).click();
  await expect(
    page.getByText("Bưu thiếp khu phố", { exact: true }),
  ).toHaveCount(1);
});

test("a purchase quest requires the correct quantity in a real inventory transaction", async ({
  page,
  isMobile,
}) => {
  if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
  await boot(page);
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    "perspective",
  );
  const quests = page.getByRole("button", { name: "Nhiệm vụ", exact: true });
  await quests.click();
  const local = page.getByRole("region", { name: "Nhiệm vụ quanh đây" });
  await local.getByRole("button", { name: "Nhận nhiệm vụ mua táo" }).click();
  await expect(local).toContainText("2 quả táo");
  await close(page);
  await nearby(page).click();
  await page.getByRole("button", { name: "Tôn Mỹ", exact: true }).click();
  await page.getByText("Mở quầy trái cây", { exact: true }).click();
  const buy = page.getByRole("button", { name: "Mua táo", exact: true });
  await buy.click();
  await expect(
    page.getByText("Bạn đã mua 1 quả táo và cất vào hành lý."),
  ).toBeVisible();
  await page.getByRole("combobox", { name: "Số quả táo" }).selectOption("2");
  await buy.click();
  await expect(
    page.getByText("Bạn đã mua 2 quả táo và cất vào hành lý."),
  ).toBeVisible();
  await close(page);
  await quests.click();
  await expect(local).toContainText("nhận một bưu thiếp khu phố");
  await close(page);
  await page.getByRole("button", { name: "Túi đồ và hộ chiếu" }).click();
  const items = page.getByRole("list", { name: "Vật phẩm mang theo" });
  await expect(items.filter({ hasText: "Quả táo" })).toContainText("3");
  await expect(
    items.getByText("Bưu thiếp khu phố", { exact: true }),
  ).toHaveCount(1);
  await expect(page.getByRole("dialog")).toContainText("294 CNY");
});

test("finding a resident requires the portal and meeting the right person", async ({
  page,
  isMobile,
}) => {
  if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
  await boot(page);
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    "perspective",
  );
  const quests = page.getByRole("button", { name: "Nhiệm vụ", exact: true });
  const local = page.getByRole("region", { name: "Nhiệm vụ quanh đây" });
  await quests.click();
  await local.getByRole("button", { name: "Nhận nhiệm vụ tìm người" }).click();
  await expect(local).toContainText("Cư dân Hutong");
  await close(page);
  await nearby(page).click();
  await page.getByRole("button", { name: "Tôn Mỹ", exact: true }).click();
  await expect(
    page.getByRole("region", { name: "Chỉ dẫn nhiệm vụ" }),
  ).toContainText("Cư dân Hutong");
  await close(page);
  await nearby(page).click();
  await page
    .getByRole("button", { name: "Về ngõ Hutong", exact: true })
    .click();
  await expect(stage(page)).toHaveAttribute("data-world", "hutong");
  await quests.click();
  await expect(local).toContainText(
    "Bạn hãy gặp người có vai trò được nêu trong chỉ dẫn.",
  );
  await expect(local).not.toContainText("nhận một bưu thiếp khu phố");
  await close(page);
  await nearby(page).click();
  await page.getByRole("button", { name: "Trần Tú", exact: true }).click();
  await expect(
    page.getByRole("dialog", { name: "Trần Tú", exact: true }),
  ).toBeVisible();
  await close(page);
  await quests.click();
  await expect(local).toContainText("nhận một bưu thiếp khu phố");
});

test("delivery transfers two apples only to the recipient after crossing the market portal", async ({
  page,
  isMobile,
}) => {
  if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
  await boot(page);
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    "perspective",
  );
  const quests = page.getByRole("button", { name: "Nhiệm vụ", exact: true });
  const local = page.getByRole("region", { name: "Nhiệm vụ quanh đây" });
  await quests.click();
  await local.getByRole("button", { name: "Nhận nhiệm vụ giao táo" }).click();
  await close(page);
  await nearby(page).click();
  await page.getByRole("button", { name: "Tôn Mỹ", exact: true }).click();
  await page.getByText("Mở quầy trái cây", { exact: true }).click();
  await page.getByRole("combobox", { name: "Số quả táo" }).selectOption("2");
  await page.getByRole("button", { name: "Mua táo", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Giao hai quả táo", exact: true }),
  ).toHaveCount(0);
  await close(page);
  await nearby(page).click();
  await page
    .getByRole("button", { name: "Về ngõ Hutong", exact: true })
    .click();
  await expect(stage(page)).toHaveAttribute("data-world", "hutong");
  await nearby(page).click();
  await page.getByRole("button", { name: "Trần Tú", exact: true }).click();
  // Capture the durable state at the boundary between the inventory transfer
  // and the journal update. Restore it below to model an interrupted save.
  await page.evaluate(() => {
    const journal = "lingotrip:rpg:market-route:beijing:v1";
    const stock = "lingotrip:rpg:inventory:beijing:v1";
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (
        this === localStorage &&
        key === stock &&
        value.includes("market-hutong-apple-delivery") &&
        !localStorage.getItem("test:delivery-inventory")
      ) {
        write.call(this, "test:delivery-inventory", value);
        write.call(
          this,
          "test:delivery-journal",
          localStorage.getItem(journal)!,
        );
      }
      write.call(this, key, value);
    };
  });
  await page
    .getByRole("button", { name: "Giao hai quả táo", exact: true })
    .click();
  await expect(
    page.getByText("Bạn đã giao hai quả táo cho Trần Tú."),
  ).toBeVisible();
  await close(page);
  await quests.click();
  await expect(local).toContainText("nhận một bưu thiếp khu phố");
  await close(page);
  await page.getByRole("button", { name: "Túi đồ và hộ chiếu" }).click();
  const items = page.getByRole("list", { name: "Vật phẩm mang theo" });
  await expect(
    items.getByText("Bưu thiếp khu phố", { exact: true }),
  ).toHaveCount(1);
  await expect(items.getByText("Quả táo", { exact: true })).toHaveCount(0);
  await page.evaluate(() => {
    const stock = localStorage.getItem("test:delivery-inventory");
    const journal = localStorage.getItem("test:delivery-journal");
    if (!stock || !journal || JSON.parse(journal).run.evidence.length !== 3)
      throw new Error("Expected transfer saved before quest completion");
    localStorage.setItem("lingotrip:rpg:inventory:beijing:v1", stock);
    localStorage.setItem("lingotrip:rpg:market-route:beijing:v1", journal);
  });
  await page.reload();
  await expect(stage(page)).toHaveAttribute("data-world", "hutong");
  await quests.click();
  await expect(local).toContainText("nhận một bưu thiếp khu phố");
  await close(page);
  await page.getByRole("button", { name: "Túi đồ và hộ chiếu" }).click();
  await expect(
    items.getByText("Bưu thiếp khu phố", { exact: true }),
  ).toHaveCount(1);
  await expect(items.getByText("Quả táo", { exact: true })).toHaveCount(0);
});

test("collects two different vouchers from the matching market stalls", async ({
  page,
  isMobile,
}) => {
  if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
  await boot(page);
  const quests = page.getByRole("button", { name: "Nhiệm vụ", exact: true });
  const local = page.getByRole("region", { name: "Nhiệm vụ quanh đây" });
  const collect = page.getByRole("button", { name: "Lấy phiếu dành sẵn" });
  async function openPoint(name: string) {
    await nearby(page).click();
    await page.getByRole("button", { name, exact: true }).click();
    await expect(page.getByRole("dialog", { name, exact: true })).toBeVisible();
  }
  await quests.click();
  await local
    .getByRole("button", { name: "Nhận nhiệm vụ thu gom phiếu" })
    .click();
  await close(page);
  await openPoint("Tôn Mỹ");
  await expect(
    page.getByRole("region", { name: "Chỉ dẫn nhiệm vụ" }),
  ).toContainText("phiếu thử trái cây");
  await close(page);
  await openPoint("Bàn đóng gói");
  await expect(collect).toHaveCount(0);
  await close(page);
  await openPoint("Bàn thử vị trái cây");
  await collect.click();
  await expect(
    page.getByText("Bạn đã cất một phiếu thử trái cây vào hành lý."),
  ).toBeVisible();
  await close(page);
  await page.reload();
  await expect(stage(page).locator("canvas")).toBeVisible();
  await openPoint("Bàn đóng gói");
  await collect.click();
  await expect(
    page.getByText("Bạn đã cất một phiếu đóng gói vào hành lý."),
  ).toBeVisible();
  await close(page);
  await quests.click();
  await expect(local).toContainText("nhận một bưu thiếp khu phố");
  await close(page);
  await page.getByRole("button", { name: "Túi đồ và hộ chiếu" }).click();
  const items = page.getByRole("list", { name: "Vật phẩm mang theo" });
  for (const name of [
    "Phiếu thử trái cây",
    "Phiếu đóng gói",
    "Bưu thiếp khu phố",
  ])
    await expect(items.getByText(name, { exact: true })).toHaveCount(1);
});

test("corrects the wrong meal only after inspecting the pickup tray", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(60_000);
  if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
  await boot(page, "restaurant");
  await expect(stage(page)).toHaveAttribute("data-world", "restaurant");
  await expect(nearby(page)).toBeEnabled({ timeout: 12_000 });
  async function openPoint(name: string) {
    await nearby(page).click();
    await page.getByRole("button", { name, exact: true }).click();
    // The physical pickup counter is across the new dining room from Cao Giai.
    await expect(page.getByRole("dialog", { name, exact: true })).toBeVisible({
      timeout: 10_000,
    });
  }
  const quests = page.getByRole("button", { name: "Nhiệm vụ", exact: true });
  const card = page.getByRole("region", { name: "Nhờ đổi món phục vụ nhầm" });
  const clue = page.getByRole("region", { name: "Chỉ dẫn nhiệm vụ" });
  await quests.click();
  await page
    .getByRole("button", { name: "Nhận nhiệm vụ sửa món nhầm" })
    .click();
  await close(page);
  await openPoint("Cao Giai");
  await expect(card).toHaveCount(0);
  await expect(clue).toContainText("một bát mì bò");
  await close(page);
  await openPoint("Thực đơn");
  await expect(clue).toHaveCount(0);
  await close(page);
  await openPoint("Quầy nhận món");
  await expect(clue).toContainText("một đĩa sủi cảo");
  await close(page);
  await page.reload();
  await expect(stage(page).locator("canvas")).toBeVisible();
  await openPoint("Cao Giai");
  const start = card.getByRole("button", { name: "Bắt đầu hội thoại" });
  await start.click();
  await card.getByRole("button", { name: /muốn thanh toán hóa đơn/ }).click();
  await expect(card).toContainText("Bạn chưa nói rõ món bị nhầm");
  await close(page);
  await openPoint("Cao Giai");
  await start.click();
  await card
    .getByRole("button", { name: /gọi một bát mì bò, không phải sủi cảo/ })
    .click();
  await expect(card).toContainText("Nhân viên đã xác nhận đổi món");
  await expect(card).toContainText("nhận một bưu thiếp khu phố");
  await close(page);
  await page.getByRole("button", { name: "Túi đồ và hộ chiếu" }).click();
  await expect(
    page
      .getByRole("list", { name: "Vật phẩm mang theo" })
      .getByText("Bưu thiếp khu phố", { exact: true }),
  ).toHaveCount(1);
});

test("decodes the Hutong note and follows it to the correct meeting point", async ({
  page,
  isMobile,
}) => {
  if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
  await boot(page, "hutong");
  async function openPoint(name: string) {
    await nearby(page).click();
    await page.getByRole("button", { name, exact: true }).click();
    await expect(page.getByRole("dialog", { name, exact: true })).toBeVisible();
  }
  const quests = page.getByRole("button", { name: "Nhiệm vụ", exact: true });
  const clue = page.getByRole("region", { name: "Lời nhắn tiếng Trung" });
  const local = page.getByRole("region", { name: "Nhiệm vụ quanh đây" });
  await quests.click();
  await page
    .getByRole("button", { name: "Nhận nhiệm vụ giải lời nhắn" })
    .click();
  await close(page);
  await openPoint("Trần Tú");
  await close(page);
  await openPoint("Bảng lời mời và cảm ơn");
  await expect(clue).toContainText("请在有门铃的门口等我。");
  await clue.getByRole("button", { name: /cạnh chậu cây/ }).click();
  await expect(clue).toContainText("không nhắc đến chậu cây");
  await clue.getByRole("button", { name: /trước cửa có chuông/ }).click();
  await expect(clue).toContainText("Bạn hãy tìm bảng số nhà có chuông cửa.");
  await close(page);
  await page.reload();
  await expect(stage(page).locator("canvas")).toBeVisible();
  await openPoint("Chậu cây sân nhà");
  await close(page);
  await quests.click();
  await expect(local).not.toContainText("nhận một bưu thiếp khu phố");
  await close(page);
  await openPoint("Bảng số nhà và chuông cửa");
  await close(page);
  await quests.click();
  await expect(local).toContainText("nhận một bưu thiếp khu phố");
});

test("returns the bag with the correct ribbon, not the lookalike", async ({
  page,
  isMobile,
}) => {
  if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
  await boot(page);
  const bags = page.getByRole("region", { name: "Hai túi giấy" });
  async function openPoint(name: string) {
    await nearby(page).click();
    await page.getByRole("button", { name, exact: true }).click();
    await expect(page.getByRole("dialog", { name, exact: true })).toBeVisible();
  }
  const quests = page.getByRole("button", { name: "Nhiệm vụ", exact: true });
  await quests.click();
  await page
    .getByRole("button", { name: "Nhận nhiệm vụ trả túi đúng chủ" })
    .click();
  await close(page);
  await openPoint("Tôn Mỹ");
  await expect(bags).toContainText("我的纸袋系着红丝带。");
  await expect(bags.getByRole("button")).toHaveCount(0);
  await close(page);
  await openPoint("Bàn đóng gói");
  await expect(bags.getByRole("listitem")).toHaveCount(2);
  await close(page);
  await page.reload();
  await expect(stage(page).locator("canvas")).toBeVisible();
  await openPoint("Tôn Mỹ");
  await bags.getByRole("button", { name: "Túi giấy buộc dây xanh" }).click();
  await expect(bags).toContainText("không phải túi của Tôn Mỹ");
  await bags.getByRole("button", { name: "Túi giấy buộc dây đỏ" }).click();
  await expect(bags).toContainText("Bạn đã trả đúng túi giấy cho Tôn Mỹ.");
  await expect(bags.getByRole("button")).toHaveCount(0);
  await close(page);
  await page.getByRole("button", { name: "Túi đồ và hộ chiếu" }).click();
  await expect(
    page
      .getByRole("list", { name: "Vật phẩm mang theo" })
      .getByText("Bưu thiếp khu phố", { exact: true }),
  ).toHaveCount(1);
});

test("gives the correct directions and takes the real exit to Dongzhimen station", async ({
  page,
  isMobile,
}) => {
  if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
  await boot(page, "dongcheng");
  const quests = page.getByRole("button", { name: "Nhiệm vụ", exact: true });
  const local = page.getByRole("region", { name: "Nhiệm vụ quanh đây" });
  const guide = page.getByRole("region", {
    name: "Chỉ đường đến ga Đông Trực Môn",
  });
  await quests.click();
  await page
    .getByRole("button", { name: "Nhận nhiệm vụ chỉ đường đến ga" })
    .click();
  await close(page);
  await nearby(page).click();
  await page.getByRole("button", { name: "Lý Văn", exact: true }).click();
  await expect(guide).toContainText("请问，去东直门地铁站怎么走？");
  await guide.getByRole("button", { name: /đi taxi đến sân bay/ }).click();
  await expect(guide).toContainText("không phải sân bay");
  await guide.getByRole("button", { name: /Chúng ta sẽ qua lối này/ }).click();
  await expect(guide).toContainText("Bạn đã chỉ đúng điểm đến.");
  await close(page);
  await page.reload();
  await expect(stage(page).locator("canvas")).toBeVisible();
  await nearby(page).click();
  await page
    .getByRole("button", { name: "Về ga Đông Trực Môn", exact: true })
    .click();
  await expect(stage(page)).toHaveAttribute("data-world", "dongzhimen");
  await quests.click();
  await expect(local).toContainText("Bạn hãy gặp Hà Bình tại ga.");
  await expect(local).not.toContainText("nhận một bưu thiếp khu phố");
  await close(page);
  await nearby(page).click();
  await page.getByRole("button", { name: "Hà Bình", exact: true }).click();
  await expect(
    page.getByRole("dialog", { name: "Hà Bình", exact: true }),
  ).toBeVisible();
  await close(page);
  await quests.click();
  await expect(local).toContainText("nhận một bưu thiếp khu phố");
});

test("reweighs an apple order to 500 grams and verifies it on the market scale", async ({
  page,
  isMobile,
}) => {
  if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
  await boot(page);
  const quests = page.getByRole("button", { name: "Nhiệm vụ", exact: true });
  const weight = page.getByRole("region", { name: "Cân lại túi táo" });
  async function openPoint(name: string) {
    await nearby(page).click();
    await page.getByRole("button", { name, exact: true }).click();
    await expect(page.getByRole("dialog", { name, exact: true })).toBeVisible();
  }
  await quests.click();
  await page.getByRole("button", { name: "Nhận nhiệm vụ cân lại táo" }).click();
  await close(page);
  await openPoint("Tôn Mỹ");
  await expect(weight).toHaveCount(0);
  await close(page);
  await openPoint("Cân ở quầy tính tiền");
  await expect(weight).toContainText("750 gam");
  await close(page);
  await openPoint("Tôn Mỹ");
  await weight.getByRole("button", { name: /250 gam táo/ }).click();
  await expect(weight).toContainText("半斤 là 250 gam");
  await weight.getByRole("button", { name: /nửa ki-lô-gam táo/ }).click();
  await expect(weight).toContainText("Tôn Mỹ đã cân lại");
  await close(page);
  await page.reload();
  await expect(stage(page).locator("canvas")).toBeVisible();
  await openPoint("Cân ở quầy tính tiền");
  await expect(weight).toContainText("500 gam");
  await close(page);
  await quests.click();
  await expect(
    page.getByRole("region", { name: "Nhiệm vụ quanh đây" }),
  ).toContainText("nhận một bưu thiếp khu phố");
});

test("packs a seeded market order only after identifying both product labels", async ({
  page,
  isMobile,
}) => {
  const nonce = isMobile ? 81 : 0;
  if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
  await page.addInitScript((nonce) => {
    const key = "lingotrip:rpg:market-route:beijing:v1";
    if (!localStorage.getItem(key))
      localStorage.setItem(
        key,
        JSON.stringify({
          version: 1,
          nonce,
          issued: [],
          quest: null,
          run: null,
        }),
      );
  }, nonce);
  await boot(page);
  const generated = beijingQuestCatalog.filter(
    (row) => row.kind === "pack-order",
  );
  const quest = chooseProceduralQuest(generated, "market-route-" + nonce, {
    experience: "beijing",
    world: "market",
  })!;
  const terms = quest.objectives.flatMap((step) =>
    step.kind === "answer" ? [marketOrderLabels.get(step.exerciseId)!] : [],
  );
  expect(terms).toHaveLength(2);
  const quests = page.getByRole("button", { name: "Nhiệm vụ", exact: true });
  const local = page.getByRole("region", { name: "Nhiệm vụ quanh đây" });
  const labels = page.getByRole("region", {
    name: "Đối chiếu nhãn trên phiếu",
  });
  async function openPoint(name: string) {
    await nearby(page).click();
    await page.getByRole("button", { name, exact: true }).click();
    await expect(page.getByRole("dialog", { name, exact: true })).toBeVisible();
  }
  await quests.click();
  await page.getByRole("button", { name: "Nhận phiếu chuẩn bị hàng" }).click();
  await expect(local.getByRole("list", { name: "Phiếu hàng" })).toContainText(
    terms[0].vi,
  );
  await expect(local.getByRole("list", { name: "Phiếu hàng" })).toContainText(
    terms[1].vi,
  );
  await close(page);
  await openPoint("Tôn Mỹ");
  await close(page);
  await openPoint("Bàn đóng gói");
  await expect(labels).toHaveCount(0);
  await close(page);
  for (const [index, term] of terms.entries()) {
    await openPoint(
      world.entities.find((entity) => entity.id === term.point)!.label!,
    );
    await expect(labels).toContainText(term.vi);
    const wrong = term.choices.find((item) => item.id !== term.id)!;
    await labels.getByRole("button", { name: wrong.zh, exact: true }).click();
    await expect(labels).toContainText("không khớp với món trên phiếu");
    await labels.getByRole("button", { name: term.zh, exact: true }).click();
    await expect(labels).toContainText("Bạn đã đối chiếu đúng món");
    await close(page);
    if (index === 0) {
      await page.reload();
      await expect(stage(page).locator("canvas")).toBeVisible();
    }
  }
  await quests.click();
  await expect(
    local.getByText("Bạn đã đối chiếu đủ hai món và bàn giao phiếu."),
  ).toHaveCount(0);
  await close(page);
  await openPoint("Bàn đóng gói");
  await close(page);
  await quests.click();
  await expect(
    local.getByText("Bạn đã đối chiếu đủ hai món và bàn giao phiếu."),
  ).toBeVisible();
});

test("the mixed-label event moves its parcel after the right answer and restores it at the new spot", async ({
  page,
  isMobile,
}) => {
  if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
  await boot(page);
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    "perspective",
  );
  const parcelLabel = "Túi hàng cần dán nhãn";
  const parcel = page.getByRole("button", { name: parcelLabel, exact: true });
  const question = page.getByRole("region", { name: "Câu hỏi của sự kiện" });
  await nearby(page).click();
  await expect(parcel).toHaveCount(0);
  await page
    .getByRole("button", { name: "Sạp gạo, muối và đường", exact: true })
    .click();
  await expect(
    page.getByRole("dialog", { name: "Sạp gạo, muối và đường", exact: true }),
  ).toBeVisible();
  await close(page);
  await nearby(page).click();
  await expect(parcel).toBeVisible();
  await parcel.click();
  await expect(question).toContainText("Tôn Mỹ muốn gửi một túi muối.");
  await question.getByRole("button", { name: "白糖", exact: true }).click();
  await expect(question).toContainText("白糖 là đường trắng.");
  await close(page);
  await page.reload();
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    "perspective",
  );
  await tapBadge(page, isMobile, { x: 4.75, y: 10.75 }, 43);
  await question.getByRole("button", { name: "盐", exact: true }).click();
  await expect(question).toContainText(
    "Túi đã được chuyển tới gần bàn đóng gói",
  );
  await close(page);
  await page.reload();
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    "perspective",
  );
  // On a narrow viewport, walk to the packing area before tapping its parcel.
  if (isMobile) {
    await nearby(page).click();
    await page
      .getByRole("button", { name: "Bàn đóng gói", exact: true })
      .click();
    await expect(
      page.getByRole("dialog", { name: "Bàn đóng gói", exact: true }),
    ).toBeVisible();
    await close(page);
  }
  // The moved parcel must be interactable at its new projected coordinates.
  await tapBadge(page, isMobile, { x: 11.75, y: 10.75 }, 43);
  await expect(
    page.getByRole("dialog", { name: parcelLabel, exact: true }),
  ).toContainText("Bạn đã bàn giao xong.");
  await close(page);
  await nearby(page).click();
  await expect(parcel).toHaveCount(0);
});

test("returns a dropped market slip at the packing desk and keeps one receipt after reload", async ({
  page,
  isMobile,
}) => {
  if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
  await boot(page);
  const slip = page.getByRole("button", {
    name: "Phiếu giao hàng bị rơi",
    exact: true,
  });
  const receipt = page
    .getByRole("list", { name: "Vật phẩm mang theo" })
    .getByText("Biên nhận giao phiếu", { exact: true });
  async function openPoint(name: string) {
    await nearby(page).click();
    await page.getByRole("button", { name, exact: true }).click();
    await expect(page.getByRole("dialog", { name, exact: true })).toBeVisible();
  }
  await openPoint("Cân ở quầy tính tiền");
  await close(page);
  await openPoint("Bàn đóng gói");
  await expect(
    page.getByRole("region", { name: "Chỉ dẫn nhiệm vụ" }),
  ).toHaveCount(0);
  await close(page);
  await openPoint("Phiếu giao hàng bị rơi");
  await expect(page.getByRole("dialog")).toContainText("请交到打包处。");
  await close(page);
  await page.reload();
  await expect(stage(page).locator("canvas")).toBeVisible();
  await nearby(page).click();
  await expect(slip).toHaveCount(0);
  await close(page);
  await openPoint("Bàn đóng gói");
  await expect(
    page.getByRole("region", { name: "Chỉ dẫn nhiệm vụ" }),
  ).toContainText("đã bàn giao phiếu và nhận một biên nhận");
  await close(page);
  await page.getByRole("button", { name: "Túi đồ và hộ chiếu" }).click();
  await expect(receipt).toHaveCount(1);
  await close(page);
  await page.reload();
  await expect(stage(page).locator("canvas")).toBeVisible();
  await openPoint("Bàn đóng gói");
  await expect(
    page.getByRole("region", { name: "Chỉ dẫn nhiệm vụ" }),
  ).toContainText("Có một túi hàng nằm nhầm khu.");
  await close(page);
  await page.getByRole("button", { name: "Túi đồ và hộ chiếu" }).click();
  await expect(receipt).toHaveCount(1);
});

async function marketPoint(page: Page, name: string) {
  await nearby(page).click();
  await page.getByRole("button", { name, exact: true }).click();
  return expect(page.getByRole("dialog", { name, exact: true })).toBeVisible();
}

test("market chain: tasting unlocks a refill and a polite invitation across reload", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(55000);
  if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
  await boot(page);
  await marketPoint(page, "Giỏ trái cây theo mùa");
  await expect(
    page.getByRole("region", { name: "Chỉ dẫn nhiệm vụ" }),
  ).toHaveCount(0);
  await close(page);
  await marketPoint(page, "Bàn thử vị trái cây");
  await close(page);
  await marketPoint(page, "Thẻ thử trái cây");
  await close(page);
  await marketPoint(page, "Giỏ trái cây theo mùa");
  await expect(
    page.getByRole("region", { name: "Chỉ dẫn nhiệm vụ" }),
  ).toContainText("đã hết mẫu");
  await close(page);
  await marketPoint(page, "Giỏ mẫu thử ở chợ");
  await close(page);
  await page.reload();
  await expect(stage(page).locator("canvas")).toBeVisible();
  await marketPoint(page, "Giỏ mẫu thử ở chợ");
  await expect(page.getByRole("dialog")).toContainText("bày mẫu mới lên quầy");
  await close(page);
  await marketPoint(page, "Bàn thử vị trái cây");
  await close(page);
  await marketPoint(page, "Lời mời thử trái cây");
  const choices = page.getByRole("region", { name: "Câu hỏi của sự kiện" });
  await choices
    .getByRole("button", { name: "请问，一共多少钱？", exact: true })
    .click();
  await expect(choices).toContainText("hỏi tổng giá");
  await choices
    .getByRole("button", { name: "好啊，谢谢您！", exact: true })
    .click();
  await expect(choices).toContainText("cách cảm ơn lịch sự");
});

test("market chain: confirmed labels unlock weight and price checks", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(55000);
  if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
  await boot(page);
  const choices = page.getByRole("region", { name: "Câu hỏi của sự kiện" });
  await marketPoint(page, "Sạp gạo, muối và đường");
  await close(page);
  await marketPoint(page, "Túi hàng cần dán nhãn");
  await choices.getByRole("button", { name: "盐", exact: true }).click();
  await close(page);
  await marketPoint(page, "Túi hàng cần dán nhãn");
  await close(page);
  await marketPoint(page, "Sạp rau củ");
  await close(page);
  await marketPoint(page, "Phiếu cân rau củ");
  await choices
    .getByRole("button", { name: "麻烦您重新称半公斤胡萝卜。", exact: true })
    .click();
  await close(page);
  await marketPoint(page, "Cân ở quầy tính tiền");
  await expect(
    page.getByRole("region", { name: "Chỉ dẫn nhiệm vụ" }),
  ).toContainText("500 gam cà rốt");
  await close(page);
  await marketPoint(page, "Sạp trái cây");
  await close(page);
  await marketPoint(page, "Phiếu số lượng cam");
  await expect(choices).toHaveCount(0);
  await close(page);
  await marketPoint(page, "Bảng giá cam");
  await expect(page.getByRole("dialog")).toContainText("Mỗi quả cam giá 6 tệ");
  await close(page);
  await marketPoint(page, "Phiếu số lượng cam");
  await choices
    .getByRole("button", { name: "一共二十块钱。", exact: true })
    .click();
  await expect(choices).toContainText("2 × 6 = 12 tệ");
  await choices
    .getByRole("button", { name: "一共十二块钱。", exact: true })
    .click();
  await expect(choices).toContainText("tổng cộng 12 tệ");
});

test("market chain: returning a slip and a misplaced parcel earns a single thank-you postcard", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(55000);
  if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
  await boot(page);
  await marketPoint(page, "Cân ở quầy tính tiền");
  await close(page);
  await marketPoint(page, "Phiếu giao hàng bị rơi");
  await close(page);
  await marketPoint(page, "Bàn đóng gói");
  await close(page);
  await marketPoint(page, "Bàn đóng gói");
  await close(page);
  await marketPoint(page, "Túi đường giao nhầm");
  await expect(page.getByRole("dialog")).toContainText(
    "xin giao tới sạp đồ khô",
  );
  await close(page);
  await marketPoint(page, "Tôn Mỹ");
  await expect(
    page.getByRole("region", { name: "Chỉ dẫn nhiệm vụ" }),
  ).toHaveCount(0);
  await close(page);
  await marketPoint(page, "Sạp gạo, muối và đường");
  await expect(
    page.getByRole("region", { name: "Chỉ dẫn nhiệm vụ" }),
  ).toContainText("trả về đúng sạp đồ khô");
  await close(page);
  await marketPoint(page, "Tôn Mỹ");
  await close(page);
  await marketPoint(page, "Bưu thiếp Tôn Mỹ để lại");
  await close(page);
  await page.reload();
  await expect(stage(page).locator("canvas")).toBeVisible();
  await page.getByRole("button", { name: "Túi đồ và hộ chiếu" }).click();
  const items = page.getByRole("list", { name: "Vật phẩm mang theo" });
  await expect(
    items.getByText("Bưu thiếp khu phố", { exact: true }),
  ).toHaveCount(1);
  await expect(
    items.getByText("Biên nhận giao phiếu", { exact: true }),
  ).toHaveCount(1);
});

test("an optional market event can be postponed without leaving the market", async ({
  page,
  isMobile,
}) => {
  if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
  await boot(page);
  await marketPoint(page, "Rổ hành, gừng và tỏi");
  await close(page);
  await page.getByRole("button", { name: "Nhiệm vụ", exact: true }).click();
  const event = page.getByRole("region", { name: "Sự kiện ở chợ" });
  await expect(event).toContainText("Chiếc ô gấp bị bỏ quên");
  await event.getByRole("button", { name: "Để sự kiện này sau" }).click();
  await expect(event).toHaveCount(0);
  await close(page);
  await nearby(page).click();
  await expect(
    page.getByRole("button", { name: "Túi đựng ô bị bỏ quên" }),
  ).toHaveCount(0);
});

test("market attendant walks without clicks and reacts to the tasting event", async ({
  page,
  isMobile,
}) => {
  if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
  await boot(page);
  const canvas = stage(page).locator("canvas");
  await expect(canvas).toHaveAttribute(
    "data-market-attendant-activity",
    "working",
  );
  const start = await canvas.getAttribute("data-market-attendant-position");
  await expect(canvas).toHaveAttribute(
    "data-market-attendant-activity",
    "walking",
  );
  await expect(canvas).not.toHaveAttribute(
    "data-market-attendant-position",
    start!,
  );
  await expect(canvas).toHaveAttribute(
    "data-market-attendant-activity",
    "resting",
  );
  await marketPoint(page, "Bàn thử vị trái cây");
  await expect(canvas).toHaveAttribute(
    "data-market-attendant-activity",
    "helping",
  );
  await close(page);
  await marketPoint(page, "Lâm An");
  await expect(
    page.getByRole("dialog", { name: "Lâm An", exact: true }),
  ).toContainText("Quầy thử trái cây vừa có thẻ mới.");
  await close(page);
  await nearby(page).click();
  await page
    .getByRole("button", { name: "Về ngõ Hutong", exact: true })
    .click();
  await expect(stage(page)).toHaveAttribute("data-world", "hutong");
  await expect(canvas).not.toHaveAttribute(
    "data-market-attendant-activity",
    /.+/,
  );
});

test("market NPC resumes its old position and stops advancing while outside the market", async ({
  page,
  isMobile,
}) => {
  if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
  await boot(page);
  const canvas = stage(page).locator("canvas");
  await expect(canvas).toHaveAttribute(
    "data-market-attendant-activity",
    "resting",
    { timeout: 12_000 },
  );
  await marketPoint(page, "Bàn thử vị trái cây");
  await expect(canvas).toHaveAttribute(
    "data-market-attendant-activity",
    "helping",
  );
  const at = await canvas.getAttribute("data-market-attendant-position");
  await page.reload();
  await expect(canvas).toHaveAttribute(
    "data-market-attendant-activity",
    "helping",
  );
  await expect(canvas).toHaveAttribute("data-market-attendant-position", at!);
  await nearby(page).click();
  await page
    .getByRole("button", { name: "Về ngõ Hutong", exact: true })
    .click();
  await expect(stage(page)).toHaveAttribute("data-world", "hutong");
  const key = "lingotrip:rpg:npc:beijing:market-attendant:v1";
  const saved = await page.evaluate((key) => localStorage.getItem(key), key);
  expect(saved).toBeTruthy();
  await nearby(page).click();
  expect(await page.evaluate((key) => localStorage.getItem(key), key)).toBe(
    saved,
  );
  await page
    .getByRole("button", { name: "Đi chợ địa phương", exact: true })
    .click();
  await expect(stage(page)).toHaveAttribute("data-world", "market");
  await expect(canvas).not.toHaveAttribute(
    "data-market-attendant-activity",
    "helping",
  );
  await expect(canvas).toHaveAttribute("data-market-attendant-position", at!);
});
