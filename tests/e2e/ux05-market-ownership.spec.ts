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
  await page.goto("/?mode=travel");
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-market-layout",
    "polish",
  );
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    "layered",
  );
}
test("layered market collects two different vouchers from the matching market stalls", async ({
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
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    "layered",
  );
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

test("layered market returns the bag with the correct ribbon, not the lookalike", async ({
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
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    "layered",
  );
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
