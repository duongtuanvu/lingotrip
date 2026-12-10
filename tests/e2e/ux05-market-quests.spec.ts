import { expect, test, type Page } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";

const stage = (page: Page) =>
  page.getByRole("region", { name: "Thế giới trò chơi" });
const nearby = (page: Page) =>
  page.getByRole("button", { name: "Tương tác quanh đây" });
const close = (page: Page) =>
  page.getByRole("button", { name: "Đóng", exact: true }).click();
async function boot(page: Page) {
  const p = fresh("market");
  p.settings.reducedMotion = true;
  await page.addInitScript((data) => {
    if (!localStorage.getItem("lingotrip:profile:v1"))
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(data));
  }, p);
  await page.goto("/?map-actions=off");
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-market-layout",
    "polish",
  );
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    "layered",
  );
}
test("layered market: conversation quest rewards only an existing successful dialogue branch", async ({
  page,
  isMobile,
}) => {
  if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
  await boot(page);
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    "layered",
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

test("layered market: finding a resident requires the portal and meeting the right person", async ({
  page,
  isMobile,
}) => {
  if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
  await boot(page);
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    "layered",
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

test("layered market: delivery transfers two apples only to the recipient after crossing the market portal", async ({
  page,
  isMobile,
}) => {
  if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
  await boot(page);
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    "layered",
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

test("layered market: an optional market event can be postponed without leaving the market", async ({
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

async function marketPoint(page: Page, name: string) {
  await nearby(page).click();
  await page.getByRole("button", { name, exact: true }).click();
  await expect(page.getByRole("dialog", { name, exact: true })).toBeVisible();
}
