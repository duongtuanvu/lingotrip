import { expect, test } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";

test("a walk chosen while the next place is still loading starts when it is ready", async ({
  page,
}) => {
  test.setTimeout(45_000);
  await page.addInitScript((profile) => {
    if (!localStorage.getItem("lingotrip:profile:v1"))
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(profile));
  }, fresh("hutong"));
  await page.goto("/?mode=travel");
  const stage = page.getByRole("region", { name: "Thế giới trò chơi" });
  await expect(stage.locator("canvas")).toHaveAttribute("data-scene", "hutong");
  // A slow connection: the market art arrives well after the doorway.
  await page.route("**/art/**", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 700));
    await route.continue();
  });
  const near = page.getByRole("button", { name: "Tương tác quanh đây" });
  await near.click();
  await page
    .getByRole("button", { name: "Đi chợ địa phương", exact: true })
    .click();
  await expect(stage).toHaveAttribute("data-world", "market", {
    timeout: 12_000,
  });
  await near.click();
  await page.getByRole("button", { name: "Tôn Mỹ", exact: true }).click();
  await expect(
    page.getByRole("dialog").getByRole("heading", { name: "Tôn Mỹ" }),
  ).toBeVisible({ timeout: 15_000 });
});
