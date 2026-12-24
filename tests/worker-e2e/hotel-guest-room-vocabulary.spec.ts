import { expect, test } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";

test("hotel guest room links the bed to live curriculum without persisting a released card", async ({
  page,
}) => {
  const profile = fresh("hotel-guest-room");
  profile.settings.reducedMotion = true;
  await page.addInitScript((seed) => {
    if (!localStorage.getItem("lingotrip:profile:v1"))
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(seed));
  }, profile);
  await page.goto("/?mode=travel");
  const world = page.getByRole("region", { name: "Thế giới trò chơi" });
  await expect(world).toHaveAttribute("data-world", "hotel-guest-room");
  await world.getByRole("button", { name: "Tương tác quanh đây" }).click();
  const list = page.getByRole("dialog", { name: "Tương tác quanh đây" });
  const fetched = page.waitForResponse((response) => {
    const url = new URL(response.url());
    return (
      url.pathname === "/api/v1/language/zh-Hans-CN/hotel-guest-room" &&
      url.searchParams.get("point") === "guest-room-bed"
    );
  });
  await list.getByRole("button", { name: /Giường/i }).click();
  const response = await fetched;
  expect(response.ok()).toBe(true);
  expect(response.headers()["cache-control"]).toMatch(/no-store/);
  const dialog = page.getByRole("dialog", { name: /Giường/i });
  await expect(dialog.getByText("床", { exact: true })).toBeVisible();
  await expect(
    dialog.getByText("chuáng", { exact: true }).first(),
  ).toBeVisible();
});
