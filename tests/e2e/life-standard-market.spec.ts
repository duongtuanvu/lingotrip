import { test, expect } from "@playwright/test";
import { tapObject, world3d } from "./helpers/world-view.ts";

test.use({ storageState: world3d });

test("a shared link resumes logistics, allows buying eggs and keeps the same market on reload", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(60000);
  await page.goto("/");
  await page.getByLabel("Tên hiển thị").fill("An");
  await page.getByRole("button", { name: "Lưu nhân vật mới" }).click();
  await expect(
    page.getByRole("link", { name: "Vào LingoTrip Life" }),
  ).toBeVisible();
  await page.evaluate(() =>
    localStorage.setItem(
      "lingotrip:life:walk:v1:china",
      JSON.stringify({
        version: 1,
        walk: { world: "market", position: { x: 10.15, y: 4.75 } },
      }),
    ),
  );
  await page.goto("/?utm_source=facebook&fbclid=test");
  const board = page.locator(".life-walk-stage canvas");
  await expect(board).toHaveAttribute("data-scene", "market");
  await expect(board).toHaveAttribute("data-life-fresh-egg-badge", /,/);
  await tapObject(page, isMobile, "market-egg-tray");
  const shop = page.getByRole("region", {
    name: "Mua thực phẩm ở chợ",
    exact: true,
  });
  await expect(shop).toBeVisible({ timeout: 10000 });
  await shop.getByLabel("Số quả trứng gà", { exact: true }).fill("2");
  await shop.getByRole("button", { name: "Thêm vào giỏ" }).click();
  await expect(
    shop.getByRole("list", { name: "Các món trong giỏ" }),
  ).toContainText("2 quả trứng gà");
  await page.goto("/");
  await expect(board).toHaveAttribute("data-life-fresh-egg-badge", /,/);
  await expect(board).toHaveAttribute("data-life-fresh-meat-badge", /,/);
});
