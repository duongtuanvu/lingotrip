import { expect, test } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";

test("reloading a long guest journey preserves the name and every encounter", async ({
  page,
}) => {
  const profile = {
    ...fresh("palace"),
    name: "An Nhiên",
    avatar: "player-moss" as const,
    interactions: Array.from({ length: 150 }, (_, i) => "palace-point-" + i),
  };
  await page.addInitScript((value) => {
    if (!localStorage.getItem("lingotrip:profile:v1"))
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(value));
  }, profile);
  await page.goto("/?mode=travel");
  await expect(
    page.getByRole("button", { name: "Hồ sơ lữ khách" }),
  ).toContainText("An Nhiên");
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Hồ sơ lữ khách" }),
  ).toContainText("An Nhiên");
  await page.getByRole("button", { name: "Nhật ký", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText(
    "150 cuộc gặp hoặc vật thể đã khám phá.",
  );
});
