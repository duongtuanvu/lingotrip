import { expect, test } from "@playwright/test";
import {
  canvas,
  capture,
  closeTo,
  entity,
  seed,
  stage,
  tap,
} from "../fixtures/ux08-tutorial-courtyard.ts";

test("tutorial courtyard retains Chị Lan, existing learning content and local movement saves", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(55_000);
  await seed(page, { x: 6.05, y: 7.35 });
  await page.goto("/?mode=travel");
  await expect(canvas(page)).toHaveAttribute("data-renderer", "layered");
  await capture(page, isMobile, "plaza");
  await tap(page, isMobile, entity("lan"), { x: 0, y: -30 });
  await expect(
    page.getByRole("dialog").getByRole("heading", { name: "Chị Lan" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Tiếp tục chuyến đi" }).click();
  await tap(page, isMobile, entity("intro-sign"), { x: 0, y: -32 });
  const dialog = page.getByRole("dialog", { name: "Bảng giới thiệu tên" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("combobox")).toBeVisible();
  await dialog.getByRole("combobox").selectOption({ label: "你 · bạn" });
  await expect(dialog).toContainText("Bạn tên là gì?");
  await page.getByRole("button", { name: "Đóng", exact: true }).click();
  const target = { x: 5.5, y: 6 };
  await tap(page, isMobile, target);
  await closeTo(page, target);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect
    .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller))
    .toBe(true);
  await page.context().setOffline(true);
  await page.reload();
  await expect(canvas(page)).toHaveAttribute("data-renderer", "layered", {
    timeout: 12000,
  });
  await closeTo(page, target);
  await capture(page, isMobile, "offline");
  await page.context().setOffline(false);
  await page.goto("/?tutorial=layered");
  await expect(canvas(page)).toHaveAttribute("data-renderer", "layered");
  await page.goto("/?tutorial=legacy");
  await expect(canvas(page)).toHaveAttribute("data-renderer", "perspective");
  await expect(stage(page)).toHaveAttribute("data-world", "courtyard");
  await expect(stage(page)).toHaveAttribute("data-position", "6.50,8.50");
  await expect(
    page.getByRole("button", { name: "Hồ sơ lữ khách" }),
  ).toContainText("An Nhiên");
});
