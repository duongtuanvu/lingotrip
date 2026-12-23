import { enterBeijingFromHome } from "./helpers/enter-public-world.ts";
import { expect, test } from "@playwright/test";

test("a fresh visitor opens Virtual World from the learning hub, saves a real profile, and can still play Travel", async ({
  page,
  browserName,
  context,
  isMobile,
}, info) => {
  test.setTimeout(90_000);
  await enterBeijingFromHome(page);
  await expect(
    page.getByRole("heading", { name: "Studio nhân vật" }),
  ).toBeVisible();
  const profile = page.getByRole("region", { name: "Tạo nhân vật" });
  await expect(
    profile.getByRole("button", { name: "Chơi chế độ Du lịch" }),
  ).toBeVisible();
  await page.getByLabel("Tên hiển thị").fill("Lữ khách Lâm");
  await page.getByLabel("Nghề nghiệp").selectOption("office");
  await page.getByLabel("Hoàn cảnh khởi đầu").selectOption("settling");
  await page.getByRole("button", { name: "Lưu nhân vật mới" }).click();
  await expect(page.getByRole("status")).toContainText("Đã lưu nhân vật");
  await page.getByRole("link", { name: "Vào LingoTrip Life" }).click();
  const stage = page.getByRole("region", { name: "Khu đi thử Life" });
  await expect(stage.locator("canvas")).toHaveAttribute(
    "data-scene",
    "beijing-life-office",
  );
  await enterBeijingFromHome(page);
  // Identity is in the in-game menu, never in a page header above the scene.
  await expect(
    page.getByRole("button", { name: "Bản đồ: Văn phòng Đông Thành" }),
  ).toBeVisible();
  await expect(page.locator(".life-walk-header")).toHaveCount(0);
  const menu = page.getByRole("button", { name: "Menu", exact: true });
  await menu.click();
  await expect(
    page.getByRole("dialog", { name: "Menu", exact: true }),
  ).toContainText("Lữ khách Lâm");
  await expect(stage.locator("canvas")).toHaveAttribute(
    "data-scene",
    "beijing-life-office",
  );
  await page.getByRole("button", { name: "Kế hoạch cuộc sống" }).click();
  await expect(
    page.getByRole("dialog", { name: "Kế hoạch cuộc sống" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Đóng kế hoạch" }).click();
  await expect(
    page.getByRole("button", { name: "Kế hoạch cuộc sống" }),
  ).toBeFocused();
  await expect(
    page.getByRole("dialog", { name: "Menu", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  if (browserName === "chromium" && isMobile)
    await page.screenshot({ path: info.outputPath("life-default-375.png") });
  const before = await page.evaluate(() =>
    localStorage.getItem("lingotrip:life:character:v1:china"),
  );
  await page.getByRole("link", { name: "Chơi chế độ Du lịch" }).click();
  await expect(page).toHaveURL(/\?mode=travel$/u);
  await expect(
    page.getByRole("heading", { name: "Sân bay Thủ đô Bắc Kinh" }),
  ).toBeVisible();
  expect(
    await page.evaluate(() =>
      localStorage.getItem("lingotrip:life:character:v1:china"),
    ),
  ).toBe(before);
  await page.goto("/?life=walk&destination=china");
  await expect(stage.locator("canvas")).toHaveAttribute(
    "data-scene",
    "beijing-life-office",
  );
  await expect(
    page.getByRole("button", { name: "Kế hoạch cuộc sống" }),
  ).toHaveCount(0);
  if (browserName === "chromium") {
    await enterBeijingFromHome(page);
    await expect(stage.locator("canvas")).toHaveAttribute(
      "data-scene",
      "beijing-life-office",
    );
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.reload();
    await expect
      .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller))
      .toBe(true);
    await context.setOffline(true);
    try {
      expect((await page.reload())?.fromServiceWorker()).toBe(true);
      await expect(stage.locator("canvas")).toHaveAttribute(
        "data-scene",
        "beijing-life-office",
      );
      await menu.click();
      await expect(
        page.getByRole("button", { name: "Kế hoạch cuộc sống" }),
      ).toBeVisible();
    } finally {
      await context.setOffline(false);
    }
  }
});
