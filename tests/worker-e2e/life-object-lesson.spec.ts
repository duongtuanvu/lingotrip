import { test, expect } from "@playwright/test";
import { card, enter, touch } from "../e2e/helpers/life-object.ts";

for (const [world, position, at, term, example, next] of [
  [
    "pek-arrivals",
    { x: 9.55, y: 4.99 },
    { x: 9.55, y: 4.04 },
    "行李",
    "我的行李在这里。",
    "这个行李箱是我的。",
  ],
  [
    "london-tube",
    { x: 0.78, y: 6.4 },
    { x: 0.78, y: 5.45 },
    "single ticket",
    "I need a single ticket for this journey.",
    "We need two return tickets for our trip.",
  ],
] as const) {
  test(
    "Life reads the published object lesson in " + world,
    async ({ page, isMobile }) => {
      await enter(page, world, position);
      await touch(page, isMobile, at, 24);
      await expect(card(page)).toContainText(term, { timeout: 12000 });
      await expect(card(page)).toContainText(example);
      await card(page).getByRole("button", { name: "Từ tiếp theo" }).click();
      await expect(card(page)).toContainText(next);
      await expect(card(page)).not.toContainText(example);
      if (world === "london-tube") {
        await card(page).getByText("Lấy vé một chiều (mô phỏng)").click();
        await card(page)
          .getByRole("button", { name: "Chọn 1 vé một chiều" })
          .click();
        await card(page)
          .getByRole("button", { name: "Nhận vé từ khe trả vé" })
          .click();
        await expect(card(page)).toContainText("Bạn đã nhận 1 vé minh họa.");
      }
      await page.keyboard.down("ArrowRight");
      try {
        await expect(card(page)).toHaveCount(0);
      } finally {
        await page.keyboard.up("ArrowRight");
      }
    },
  );
}
