import { test, expect } from "@playwright/test";
import { board, enter, card } from "./helpers/life-object.ts";
import { world3d } from "./helpers/world-view.ts";

test.use({ storageState: world3d });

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
  const box = await game.boundingBox();
  if (!box) throw Error("Missing game canvas");
  const hits = JSON.parse((await game.getAttribute("data-world-hits")) || "{}");
  if (!hits["life-home-sofa"]) {
    const x = box.x + box.width * 0.67,
      y = box.y + box.height * 0.53;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 85, y, { steps: 5 });
    await page.mouse.up();
    await expect
      .poll(
        async () =>
          JSON.parse((await game.getAttribute("data-world-hits")) || "{}")[
            "life-home-sofa"
          ],
      )
      .toBeDefined();
  }
  const [x, y] = JSON.parse((await game.getAttribute("data-world-hits"))!)[
    "life-home-sofa"
  ];
  if (isMobile) await page.touchscreen.tap(box.x + x, box.y + y);
  else await page.mouse.click(box.x + x, box.y + y);
  await expect(game).toHaveAttribute("data-career-action", "sit", {
    timeout: 30000,
  });
  await expect(card(page)).toContainText("沙发");
  await expect(card(page)).toContainText("我想坐在沙发上休息一下。");
  await card(page).getByRole("button", { name: "Đứng dậy" }).click();
  await expect(game).toHaveAttribute("data-career-action", "idle");
});
