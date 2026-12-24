import { expect, test } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";

test("F01 creates a separate character, reloads it and keeps the old journey", async ({
  page,
}) => {
  const seed = {
    ...fresh("market"),
    name: "Khách cũ",
    interactions: ["fruit-crate"],
  };
  await page.addInitScript((value) => {
    if (!localStorage.getItem("lingotrip:profile:v1"))
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(value));
  }, seed);
  async function creator() {
    await page.getByRole("button", { name: "Hồ sơ lữ khách" }).click();
    await page
      .getByRole("button", { name: "Tạo nhân vật cho hành trình mới" })
      .click();
    const dialog = page.getByRole("dialog", {
      name: "Tạo nhân vật",
      exact: true,
    });
    await expect(dialog).toBeVisible();
    return dialog;
  }
  await page.goto("/?mode=travel");
  let dialog = await creator();
  await dialog.getByLabel("Tên hiển thị").fill("Minh An");
  await dialog.getByRole("radio", { name: "Chibi nam" }).check();
  await dialog.getByLabel("Nghề nghiệp").selectOption("hospitality");
  await dialog.getByLabel("Hoàn cảnh khởi đầu").selectOption("settling");
  await dialog.getByLabel("Mục tiêu").selectOption("friends");
  await dialog.getByRole("button", { name: "Lưu nhân vật mới" }).click();
  await expect(dialog.getByRole("status")).toHaveText(
    "Đã lưu nhân vật trên thiết bị này.",
  );
  await page.reload();
  dialog = await creator();
  await expect(dialog.getByLabel("Tên hiển thị")).toHaveValue("Minh An");
  await expect(dialog.getByRole("radio", { name: "Chibi nam" })).toBeChecked();
  await expect(dialog.getByLabel("Nghề nghiệp")).toHaveValue("hospitality");
  await dialog.getByLabel("Nơi sinh sống").selectOption("uk");
  await dialog.getByLabel("Tên hiển thị").fill("Mai Anh");
  await dialog.getByRole("button", { name: "Lưu nhân vật mới" }).click();
  await expect(dialog.getByRole("status")).toHaveText(
    "Đã lưu nhân vật trên thiết bị này.",
  );
  await dialog.getByLabel("Nơi sinh sống").selectOption("china");
  await expect(dialog.getByLabel("Tên hiển thị")).toHaveValue("Minh An");
  await dialog
    .getByRole("button", { name: "Quay lại hồ sơ chuyến đi" })
    .click();
  const previous = page.getByRole("dialog", { name: "Lữ khách của bạn" });
  await expect(previous.getByLabel("Tên hiển thị")).toHaveValue("Khách cũ");
  const old = await page.evaluate(() => {
    const row = JSON.parse(localStorage.getItem("lingotrip:profile:v1")!);
    return row.profile ?? row;
  });
  expect(old.avatar).toBe(seed.avatar);
  expect(old.interactions).toContain("fruit-crate");
  expect(old.world).toBe(seed.world);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(await page.evaluate(() => innerWidth));
});
