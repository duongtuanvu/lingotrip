import { expect, test } from "@playwright/test";
import { world3d } from "./helpers/world-view.ts";

test.use({ storageState: world3d });

test("a fresh visitor opens Life at the root, saves a real profile, and can still play Travel", async ({
  page,
  browserName,
  context,
  isMobile,
}, info) => {
  test.setTimeout(90_000);
  await page.goto("/");
  await expect(page).toHaveURL(/\/$/u);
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
  await page.goto("/");
  await expect(page).toHaveURL(/\/$/u);
  if (isMobile) {
    // The compact HUD hides the header to keep the map clear.
    await expect(
      page.getByRole("button", { name: "Bản đồ: Văn phòng Đông Thành" }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () =>
          JSON.parse(localStorage.getItem("lingotrip:life:character:v1:china")!)
            .character.name,
      ),
    ).toBe("Lữ khách Lâm");
  } else
    await expect(
      page.getByRole("heading", { name: "Lữ khách Lâm" }),
    ).toBeVisible();
  await expect(stage.locator("canvas")).toHaveAttribute(
    "data-scene",
    "beijing-life-office",
  );
  await page.getByRole("button", { name: "Kế hoạch cuộc sống" }).click();
  await expect(
    page.getByRole("dialog", { name: "Kế hoạch cuộc sống" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Đóng kế hoạch" }).click();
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
    await page.goto("/");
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
      await expect(
        page.getByRole("button", { name: "Kế hoạch cuộc sống" }),
      ).toBeVisible();
    } finally {
      await context.setOffline(false);
    }
  }
});
