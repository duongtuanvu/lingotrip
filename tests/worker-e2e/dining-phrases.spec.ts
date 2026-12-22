import { test, expect } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";

for (const [scene, label, first, selected, sentence] of [
  [
    "restaurant",
    "Bàn đũa và khăn giấy",
    "kuàizi",
    "dining-takeaway",
    "phần sủi cảo này mang đi",
  ],
  ["market", "Sạp trái cây", "xiāngjiāo", "dining-grape", "một chùm nho"],
]) {
  test("opens dining and market content in " + scene, async ({ page }) => {
    await page.addInitScript((profile) => {
      if (!localStorage.getItem("lingotrip:profile:v1"))
        localStorage.setItem("lingotrip:profile:v1", JSON.stringify(profile));
    }, fresh(scene));
    await page.goto("/?mode=travel");
    await expect(page.locator("canvas")).toHaveAttribute(
      "data-renderer",
      "layered",
    );
    await page.getByRole("button", { name: "Tương tác quanh đây" }).click();
    await page.getByRole("button", { name: label, exact: true }).click();
    const card = page.getByRole("region", { name: "Thẻ từ đã xuất bản" });
    await expect(card).toContainText(first);
    await page
      .getByRole("combobox", { name: /Từ tại điểm này/ })
      .selectOption(selected);
    await expect(card).toContainText(sentence);
  });
}
