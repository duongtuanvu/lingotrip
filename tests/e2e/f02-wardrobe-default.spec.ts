import { expect, test, type Page } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";

async function wardrobe(page: Page) {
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

test("F02 saves real wardrobe choices, reopens offline and preserves the original trip", async ({
  page,
  context,
}) => {
  test.setTimeout(55_000);
  const original = { ...fresh("restaurant"), name: "Lữ khách cũ" };
  await page.addInitScript((profile) => {
    const key = "lingotrip:profile:v1";
    if (!localStorage.getItem(key))
      localStorage.setItem(key, JSON.stringify(profile));
  }, original);
  await page.goto("/?mode=travel");
  await expect
    .poll(
      () =>
        page.evaluate(
          async () =>
            (await navigator.serviceWorker.getRegistration())?.active?.state,
        ),
      { timeout: 25_000 },
    )
    .toBe("activated");
  await page.reload();
  let dialog = await wardrobe(page);
  await dialog.getByRole("radio", { name: "Chibi nữ" }).check();
  await dialog.getByLabel("Tên hiển thị").fill("Lữ khách An");
  await dialog.getByLabel("Kiểu tóc").selectOption("loose");
  await dialog
    .getByRole("combobox", { name: "Trang phục" })
    .selectOption("office");
  let portrait = dialog.locator('img[src$="/female-loose-office.webp"]');
  await expect
    .poll(() =>
      portrait.evaluate((image: HTMLImageElement) => image.naturalWidth),
    )
    .toBeGreaterThan(0);
  await dialog.getByRole("button", { name: "Lưu nhân vật mới" }).click();
  await expect(dialog.getByRole("status")).toContainText("Đã lưu nhân vật");
  await expect
    .poll(() => page.evaluate(() => navigator.serviceWorker.controller?.state))
    .toBe("activated");
  await context.setOffline(true);
  const response = await page.reload({ waitUntil: "domcontentloaded" });
  expect(response?.fromServiceWorker()).toBe(true);
  dialog = await wardrobe(page);
  await expect(dialog.getByLabel("Kiểu tóc")).toHaveValue("loose");
  await expect(
    dialog.getByRole("combobox", { name: "Trang phục" }),
  ).toHaveValue("office");
  portrait = dialog.locator('img[src$="/female-loose-office.webp"]');
  await expect
    .poll(() =>
      portrait.evaluate((image: HTMLImageElement) => image.naturalWidth),
    )
    .toBeGreaterThan(0);
  await dialog
    .getByRole("button", { name: "Quay lại hồ sơ chuyến đi" })
    .click();
  await expect(page.getByRole("dialog").getByLabel("Tên hiển thị")).toHaveValue(
    "Lữ khách cũ",
  );
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(await page.evaluate(() => window.innerWidth));
});
