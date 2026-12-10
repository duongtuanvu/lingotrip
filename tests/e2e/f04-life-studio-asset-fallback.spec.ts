import { expect, test } from "@playwright/test";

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
  ).toHaveValue("front");
});
