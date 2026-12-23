import { test, expect } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";

for (const [scene, point, word, example] of [
  ["restaurant", "Khay gia vị", "daily-soy-sauce", "một đĩa nhỏ nước tương"],
  ["market", "Bàn đóng gói", "daily-box-unit", "Hai hộp dâu tây"],
  ["convenience", "Quầy trả hàng", "daily-return", "trả lại món hàng này"],
  ["hotel", "Xe đẩy đồ vải", "daily-bed-sheet", "một tấm ga trải giường sạch"],
]) {
  test("plays the everyday lesson in " + scene, async ({ page }, info) => {
    await page.addInitScript(
      (p) => localStorage.setItem("lingotrip:profile:v1", JSON.stringify(p)),
      fresh(scene),
    );
    await page.goto("/?mode=travel");
    await expect(page.locator("canvas")).toHaveAttribute(
      "data-renderer",
      "layered",
    );
    await page.getByRole("button", { name: "Tương tác quanh đây" }).click();
    await page.getByRole("button", { name: point, exact: true }).click();
    await page
      .getByRole("combobox", { name: /Từ tại điểm này/ })
      .selectOption(word);
    await expect(
      page.getByRole("region", { name: "Thẻ từ đã xuất bản" }),
    ).toContainText(example);
    await page.screenshot({ path: info.outputPath(scene + ".png") });
  });
}
