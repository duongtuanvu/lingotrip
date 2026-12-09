import { expect, test } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";

test("airport floor preview preserves an airport-only local save, offline and on fallback", async ({
  page,
}) => {
  test.setTimeout(55_000);
  const profile = {
    ...fresh("pek-arrivals"),
    name: "An Nhiên",
    position: { x: 8.04, y: 5.6 },
    interactions: ["mei", "bags-info"],
    journey: { wallet: 321, passport: true as const, bag: true as const },
  };
  await page.addInitScript((p) => {
    if (!localStorage.getItem("lingotrip:profile:v1"))
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(p));
  }, profile);
  const mode = "/?airport=layered",
    stage = page.getByRole("region", { name: "Thế giới trò chơi" }),
    canvas = stage.locator("canvas");
  await page.goto(mode);
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await expect(stage).toHaveAttribute("data-position", "8.04,5.60");
  await expect(
    page.getByRole("button", { name: "Túi đồ và hộ chiếu" }),
  ).toContainText("321 CNY");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await expect
    .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller))
    .toBe(true);
  await page.context().setOffline(true);
  await page.reload();
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await expect(stage).toHaveAttribute("data-position", "8.04,5.60");
  await page.getByRole("button", { name: "Nhật ký", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText("2 cuộc gặp");
  await page.getByRole("button", { name: "Đóng", exact: true }).click();
  await page.context().setOffline(false);
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(canvas).toHaveAttribute("data-renderer", "perspective");
  await expect(stage).toHaveAttribute("data-world", "pek-arrivals");
  await expect(
    page.getByRole("button", { name: "Hồ sơ lữ khách" }),
  ).toContainText("An Nhiên");
});
