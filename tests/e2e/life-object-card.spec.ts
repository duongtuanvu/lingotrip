import { test, expect } from "@playwright/test";
import { board, card, enter } from "./helpers/life-object.ts";
import { tapObject, world3d } from "./helpers/world-view.ts";

test.use({ storageState: world3d });

for (const [world, position, id, term, sentence] of [
  [
    "beijing-life-apartment",
    { x: 4.5, y: 6.4 },
    "life-home-sofa",
    "沙发",
    "我想坐在沙发上休息一下。",
  ],
  [
    "pek-arrivals",
    { x: 10.72, y: 6.02 },
    "waiting-area",
    "座位",
    "这个座位有人吗？",
  ],
  [
    "london-tube",
    { x: 8.7, y: 4.85 },
    "tube-bench",
    "bench",
    "Let's wait for the train on this bench.",
  ],
] as const) {
  test("Life sits and teaches at " + id, async ({ page, isMobile }, info) => {
    await enter(page, world, position);
    await tapObject(page, isMobile, id);
    await expect(board(page)).toHaveAttribute("data-physical-seat", id, {
      timeout: 30000,
    });
    await expect(board(page)).toHaveAttribute(
      "data-physical-seat-texture",
      world === "london-tube"
        ? "pilot-seat-male-pose"
        : "pilot-seat-female-pose",
    );
    await expect(board(page)).toHaveAttribute("data-career-action", "sit", {
      timeout: 15000,
    });
    await expect(card(page)).toContainText(term);
    await expect(card(page)).toContainText(sentence);
    await expect(
      card(page).getByRole("button", { name: "Nghe câu", exact: true }),
    ).toBeVisible();
    await page.screenshot({ path: info.outputPath("seat.jpg") });
    await card(page).getByRole("button", { name: "Thu gọn thẻ học" }).click();
    const parked = await page
      .locator(".life-walk-stage")
      .getAttribute("data-position");
    await card(page).getByRole("button", { name: "Đứng dậy" }).click();
    await expect(board(page)).not.toHaveAttribute("data-physical-seat", /.+/);
    await expect(card(page)).toHaveCount(0);
    expect(
      await page.locator(".life-walk-stage").getAttribute("data-position"),
    ).toBe(parked);
    expect(
      await page.evaluate(() => localStorage.getItem("lingotrip:profile:v1")),
    ).toBeNull();
  });
}
test("Life shows a lesson and toggles the actual bedside lamp", async ({
  page,
  isMobile,
}) => {
  await enter(page, "hotel-guest-room", { x: 1.68, y: 3.72 });
  await tapObject(page, isMobile, "guest-room-lamp");
  await expect(card(page)).toContainText("台灯");
  await card(page).getByRole("button", { name: "Bật đèn" }).click();
  await expect(board(page)).toHaveAttribute("data-practice-lamp", "on");
  await card(page).getByRole("button", { name: "Tắt đèn" }).click();
  await expect(board(page)).not.toHaveAttribute("data-practice-lamp", /.+/);
  await card(page).getByRole("button", { name: "Đóng thẻ học" }).click();
  await expect(card(page)).toHaveCount(0);
});
test("Life restaurant uses its dedicated seat and order dock", async ({
  page,
  isMobile,
}) => {
  await enter(page, "restaurant", { x: 2.41, y: 3.49 });
  await tapObject(page, isMobile, "restaurant-seat-1");
  await expect(board(page)).toHaveAttribute(
    "data-pilot-seat",
    "restaurant-seat-1",
  );
  const meal = page.locator(".pilot-meal-overlay");
  await expect(meal).toContainText("这个座位有人吗？");
  await expect(card(page)).toHaveCount(0);
  await meal.getByRole("button", { name: "Đứng dậy" }).click();
  await expect(meal).toHaveCount(0);
});

test("Life can leave the sofa by moving, then inspect the table", async ({
  page,
  isMobile,
}) => {
  await enter(page, "beijing-life-apartment", { x: 4.5, y: 6.4 });
  await tapObject(page, isMobile, "life-home-sofa");
  await expect(board(page)).toHaveAttribute(
    "data-physical-seat",
    "life-home-sofa",
    { timeout: 10000 },
  );
  await page.keyboard.down("ArrowDown");
  await expect(card(page)).toHaveCount(0);
  await expect(board(page)).not.toHaveAttribute("data-physical-seat", /.+/);
  await page.keyboard.up("ArrowDown");
  await tapObject(page, isMobile, "life-home-table");
  await expect(card(page)).toContainText("茶几", { timeout: 10000 });
  await expect(card(page)).not.toContainText("沙发");
});
