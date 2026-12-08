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

test("switches cards at the same hotspot and searches saved words after reload", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("canvas")).toBeVisible();
  await page.getByRole("button", { name: "Tương tác quanh đây" }).click();
  await page
    .getByRole("button", { name: "Biển nhận hành lý", exact: true })
    .click();
  const card = page.getByRole("region", { name: "Thẻ từ tiếng Trung" });
  await expect(card.getByText("xíngli", { exact: true })).toBeVisible();
  await page
    .getByRole("combobox", { name: /Từ tại điểm này/ })
    .selectOption("flight");
  await expect(card.getByText("hángbān", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Lưu từ", exact: true }).click();
  await page.getByRole("button", { name: "Tiếp tục chuyến đi" }).click();
  await page.reload();
  await page.getByRole("button", { name: "Sổ từ", exact: true }).click();
  const search = page.getByRole("searchbox", { name: "Tìm từ đã gặp" });
  await search.fill("chuyen bay");
  await expect(
    page.getByRole("button", { name: /航班.*chuyến bay/ }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /行李.*hành lý/ })).toHaveCount(
    0,
  );
  await search.fill("hangban");
  await expect(
    page.getByRole("button", { name: /航班.*chuyến bay/ }),
  ).toBeVisible();
  await search.fill("护照");
  await expect(page.getByRole("status")).toContainText("Không có từ khớp");
});
