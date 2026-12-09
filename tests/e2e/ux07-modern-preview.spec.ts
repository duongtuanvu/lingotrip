import { expect, test } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";

test("modern HUD is opt-in and keeps the market controls accessible", async ({
  page,
  isMobile,
}) => {
  const profile = fresh("market");
  profile.settings.reducedMotion = true;
  await page.addInitScript(
    (p) => localStorage.setItem("lingotrip:profile:v1", JSON.stringify(p)),
    profile,
  );
  const flags = "/?layered=market&marketLayout=polish&marketLight=aisle";
  await page.goto(flags);
  await expect(page.locator("main.app")).not.toHaveAttribute(
    "data-hud",
    "modern",
  );
  await page.goto(flags + "&hud=modern");
  const stage = page.getByRole("region", { name: "Thế giới trò chơi" });
  await expect(stage.locator("canvas")).toHaveAttribute(
    "data-market-actor-feet",
    /^[12]$/,
  );
  await expect(
    page.getByRole("heading", { name: "Chợ khu phố", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Bản đồ hành trình", exact: true }),
  ).toBeVisible();
  const nearby = page.getByRole("button", {
    name: "Tương tác quanh đây",
    exact: true,
  });
  await expect(nearby).toContainText("Quanh đây");
  expect(
    await nearby.evaluate((el) => el.getBoundingClientRect().height),
  ).toBeGreaterThanOrEqual(44);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  const dir = process.env.LINGOTRIP_HOTEL_EVIDENCE;
  if (dir)
    await page.screenshot({
      path: `${dir}/${isMobile ? "375" : "desktop"}-modern-market.jpg`,
      type: "jpeg",
      quality: 76,
    });
  await nearby.click();
  await expect(
    page.getByRole("dialog", { name: "Tương tác quanh đây" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Đóng", exact: true }).click();
  await expect(stage.locator("canvas")).toHaveAttribute(
    "data-renderer",
    "layered",
  );
});
