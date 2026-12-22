import { enterBeijingFromHome } from "./helpers/enter-public-world.ts";
import { test, expect } from "@playwright/test";
import { pickWorld3d } from "./helpers/world3d-input.ts";
import { board, enter, card } from "./helpers/life-object.ts";

test("Three.js follows the player, picks the sofa and opens its lesson", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(100000);
  await enter(page, "beijing-life-apartment", { x: 4.5, y: 6.4 });
  const game = board(page);
  await expect(game).toHaveAttribute("data-world3d", "beijing-life-apartment", {
    timeout: 30000,
  });
  await pickWorld3d(page, game, "life-home-sofa", isMobile);
  await expect(game).toHaveAttribute("data-career-action", "sit", {
    timeout: 30000,
  });
  await expect(card(page)).toContainText("沙发");
  await expect(card(page)).toContainText("我想坐在沙发上休息一下。");
  await card(page).getByRole("button", { name: "Đứng dậy" }).click();
  await expect(game).toHaveAttribute("data-career-action", "idle");
});

test("a new Life player can sit at the airport and read the bench lesson", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(90_000);
  await enterBeijingFromHome(page);
  await page.getByLabel("Tên hiển thị").fill("Minh");
  await page.getByLabel("Hoàn cảnh khởi đầu").selectOption("arrival");
  await page.getByRole("button", { name: "Lưu nhân vật mới" }).click();
  await page.getByRole("link", { name: "Vào LingoTrip Life" }).click();
  const game = board(page);
  await expect(game).toHaveAttribute("data-world3d", "pek-arrivals", {
    timeout: 30_000,
  });
  await pickWorld3d(page, game, "waiting-bench-2", isMobile);
  await expect(game).toHaveAttribute("data-career-action", "sit", {
    timeout: 20_000,
  });
  await expect(card(page)).toContainText("我们坐在长椅上休息一下吧。");
  await card(page).getByRole("button", { name: "Đứng dậy" }).click();
  await expect(game).toHaveAttribute("data-career-action", "idle");
});
