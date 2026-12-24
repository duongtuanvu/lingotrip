import { test, expect } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";

for (const [scene, object, choice, words] of [
  [
    "station",
    "Thẻ giường nằm trên tàu",
    "final-travel-berth",
    "hai chỗ giường nằm trống",
  ],
  [
    "convenience",
    "Kệ đồ vệ sinh cá nhân",
    "final-travel-toothpaste",
    "một tuýp kem đánh răng",
  ],
  [
    "palace",
    "Bàn minh họa nghề thủ công",
    "final-travel-craftsmanship",
    "kỹ thuật làm đồ gốm",
  ],
]) {
  test("walks to the final P2 lesson in " + scene, async ({ page }) => {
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
    await page.getByRole("button", { name: object, exact: true }).click();
    await page
      .getByRole("combobox", { name: /Từ tại điểm này/ })
      .selectOption(choice);
    await expect(
      page.getByRole("region", { name: "Thẻ từ đã xuất bản" }),
    ).toContainText(words);
  });
}
