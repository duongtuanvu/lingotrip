import { expect, test } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";

test("layered market completes the bag recovery with one reward and saved inventory", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(55_000);
  if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
  const p = fresh("market");
  p.settings.reducedMotion = true;
  await page.addInitScript((value) => {
    if (!localStorage.getItem("lingotrip:profile:v1"))
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(value));
  }, p);
  await page.goto("/?map-actions=off");
  const stage = page.getByRole("region", { name: "Thế giới trò chơi" });
  const canvas = stage.locator("canvas");
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  const nearby = page.getByRole("button", { name: "Tương tác quanh đây" });
  const close = () =>
    page.getByRole("button", { name: "Đóng", exact: true }).click();
  const visit = async (name: string) => {
    await nearby.click();
    await page.getByRole("button", { name, exact: true }).click();
    await expect(page.getByRole("dialog", { name, exact: true })).toBeVisible();
  };
  const quests = page.getByRole("button", { name: "Nhiệm vụ", exact: true });
  const local = page.getByRole("region", { name: "Nhiệm vụ quanh đây" });
  await visit("Tiểu Hà");
  await expect(page.getByRole("dialog")).toContainText("tìm chiếc túi giấy");
  await close();
  await quests.click();
  await local.getByRole("button", { name: "Nhận nhiệm vụ quanh đây" }).click();
  await expect(local).toContainText("túi giấy");
  await close();
  await visit("Tiểu Hà");
  await expect(
    page.getByRole("region", { name: "Chỉ dẫn nhiệm vụ" }),
  ).toContainText("mang lại cho tôi");
  await close();
  await visit("Túi giấy của quầy");
  await expect(page.getByRole("dialog")).toContainText("Bạn đã nhặt được");
  await close();

  await page.reload();
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await visit("Tiểu Hà");
  await expect(page.getByRole("dialog")).toContainText("Cảm ơn bạn");
  await close();
  await quests.click();
  await expect(local).toContainText("nhận một bưu thiếp khu phố");
  await close();
  await page.getByRole("button", { name: "Túi đồ và hộ chiếu" }).click();
  await expect(
    page.getByText("Bưu thiếp khu phố", { exact: true }),
  ).toHaveCount(1);
  await expect(
    page.getByText("Túi giấy của quầy", { exact: true }),
  ).toHaveCount(0);
  await close();
  await expect(stage).toHaveAttribute("data-world", "market");
});

test("layered market debits actual purchases and grants the quantity quest once", async ({
  page,
  isMobile,
}) => {
  if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
  const p = fresh("market");
  p.settings.reducedMotion = true;
  await page.addInitScript((value) => {
    if (!localStorage.getItem("lingotrip:profile:v1"))
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(value));
  }, p);
  await page.goto("/?map-actions=off");
  const canvas = page
    .getByRole("region", { name: "Thế giới trò chơi" })
    .locator("canvas");
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  const quests = page.getByRole("button", { name: "Nhiệm vụ", exact: true });
  const close = () =>
    page.getByRole("button", { name: "Đóng", exact: true }).click();
  const local = page.getByRole("region", { name: "Nhiệm vụ quanh đây" });
  await quests.click();
  await local.getByRole("button", { name: "Nhận nhiệm vụ mua táo" }).click();
  await expect(local).toContainText("2 quả táo");
  await close();
  await page.getByRole("button", { name: "Tương tác quanh đây" }).click();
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
  await close();
  await quests.click();
  await expect(local).toContainText("nhận một bưu thiếp khu phố");
  await close();
  await page.getByRole("button", { name: "Túi đồ và hộ chiếu" }).click();
  const items = page.getByRole("list", { name: "Vật phẩm mang theo" });
  await expect(items.filter({ hasText: "Quả táo" })).toContainText("3");
  await expect(
    items.getByText("Bưu thiếp khu phố", { exact: true }),
  ).toHaveCount(1);
  await expect(page.getByRole("dialog")).toContainText("294 CNY");
  await close();

  await page.reload();
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await page.getByRole("button", { name: "Túi đồ và hộ chiếu" }).click();
  await expect(
    items.getByText("Bưu thiếp khu phố", { exact: true }),
  ).toHaveCount(1);
  await expect(page.getByRole("dialog")).toContainText("294 CNY");
});
