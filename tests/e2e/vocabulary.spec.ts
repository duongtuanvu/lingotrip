import { test, expect } from "@playwright/test";
test("learns a luggage word from a world object, saves it and reviews after reload", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("canvas")).toBeVisible();
  await page.getByRole("button", { name: "Tương tác quanh đây" }).click();
  await page
    .getByRole("button", { name: "Biển nhận hành lý", exact: true })
    .click();
  await expect(
    page.getByRole("region", { name: "Thẻ từ tiếng Trung" }),
  ).toContainText("行李");
  await expect(page.getByText("xíngli", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Lưu từ", exact: true }).click();
  await page.getByRole("button", { name: "Tiếp tục chuyến đi" }).click();
  await page.reload();
  await page.getByRole("button", { name: "Sổ từ", exact: true }).click();
  await page
    .getByRole("combobox", { name: "Lọc từ đã gặp" })
    .selectOption("saved");
  await page.getByRole("button", { name: /行李.*hành lý/ }).click();
  await page.getByRole("button", { name: "Luyện tự đọc" }).click();
  await expect(page.getByText("Không thu âm", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Đã nhớ", exact: true }).click();
  await page.getByRole("button", { name: "Về danh sách" }).click();
  await page
    .getByRole("combobox", { name: "Lọc từ đã gặp" })
    .selectOption("mastered");
  await expect(
    page.getByRole("button", { name: /行李.*hành lý/ }),
  ).toBeVisible();
});
