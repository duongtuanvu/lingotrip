import { expect, test } from "@playwright/test";
import { lifeWardrobeArt } from "../../apps/web/src/life-wardrobe-art.ts";

// These tests cover legacy sprite-sheet fallback on devices without the 3D model.
test.beforeEach(async ({ page }) => {
  await page.route("**/art/career/avatar.bin", (route) => route.abort());
});

test.use({ serviceWorkers: "block" });

test("a failed angle keeps portrait, selection and save usable", async ({
  page,
}) => {
  await page.route(
    "**/art/life-wardrobe-walk/female-loose-office.webp",
    (route) => route.fulfill({ status: 404 }),
  );
  await page.goto("/?life=create");
  const studio = page.getByRole("region", { name: "Tạo nhân vật" });
  await studio.getByRole("textbox", { name: "Tên hiển thị" }).fill("Lan Chi");
  await studio
    .getByRole("combobox", { name: "Kiểu tóc" })
    .selectOption("loose");
  await studio
    .getByRole("combobox", { name: "Trang phục" })
    .selectOption("office");
  await studio
    .getByRole("combobox", { name: "Góc xem nhân vật" })
    .selectOption("back");
  await expect(studio.getByText(/Chưa tải được góc xem này/)).toBeVisible();
  await expect(
    studio.locator('img[src$="/female-loose-office.webp"]'),
  ).toBeVisible();
  await expect(
    studio.getByRole("combobox", { name: "Trang phục" }),
  ).toHaveValue("office");
  await studio.getByRole("button", { name: "Lưu nhân vật mới" }).click();
  await expect(studio.getByRole("status")).toContainText("Đã lưu");
  await page.reload();
  await expect(studio.getByRole("combobox", { name: "Kiểu tóc" })).toHaveValue(
    "loose",
  );
  await expect(
    studio.getByRole("combobox", { name: "Góc xem nhân vật" }),
  ).toHaveValue("game-front");
});

test("a decodable but wrongly sized walk sheet cannot replace the portrait", async ({
  page,
}) => {
  const target = lifeWardrobeArt("traveler-male", "swept", "casual");
  let substituted = false;
  await page.route(`**${target.url}`, async (route) => {
    const portrait = await route.fetch({
      url: new URL(
        "/art/life-wardrobe/male-swept-casual.webp",
        route.request().url(),
      ).href,
    });
    substituted = true;
    await route.fulfill({ response: portrait });
  });
  await page.goto("/?life=create");
  const studio = page.getByRole("region", { name: "Tạo nhân vật" });
  await studio.getByRole("radio", { name: "Chibi nam" }).check();
  const view = studio.getByRole("combobox", { name: "Góc xem nhân vật" });
  await view.selectOption("side");
  await expect(studio.getByText(/Chưa tải được góc xem này/)).toBeVisible();
  expect(substituted).toBe(true);
  await expect(studio.locator("[data-wardrobe-atlas]")).toHaveCount(0);
  await expect(
    studio.locator('img[src$="/life-wardrobe/male-swept-casual.webp"]'),
  ).toBeVisible();
  await studio
    .getByRole("combobox", { name: "Trang phục" })
    .selectOption("office");
  await expect(view).toHaveValue("side");
  const viewAfterChange = studio
    .getByRole("img")
    .and(studio.locator('[data-wardrobe-atlas="male-swept-office"]'));
  await expect(viewAfterChange).toBeVisible();
  await viewAfterChange
    .locator("img")
    .evaluate((img: HTMLImageElement) => img.decode());
  await expect(studio.getByText(/Chưa tải được góc xem này/)).toHaveCount(0);
});
