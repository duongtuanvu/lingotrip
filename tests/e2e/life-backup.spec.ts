import { expect, test } from "@playwright/test";
test("transfer a studio save to an empty device and archive a damaged profile", async ({
  page,
}) => {
  test.setTimeout(60000);
  const key = "lingotrip:life:character:v1:china";
  await page.goto("/?mode=life");
  await page.getByLabel("Tên hiển thị").fill("Minh An");
  await page.getByRole("button", { name: "Lưu nhân vật mới" }).click();
  await expect(
    page.getByRole("link", { name: "Vào LingoTrip Life" }),
  ).toBeVisible();
  await page.getByText(/Sao lưu và chuyển thiết bị/).click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Tải bản lưu Life" }).click();
  const file = await (await download).path();
  await page.evaluate((k) => localStorage.removeItem(k), key);
  await page.reload();
  await page.getByText(/Sao lưu và chuyển thiết bị/).click();
  await page.getByLabel("Chọn bản lưu Life").setInputFiles(file);
  await page.getByRole("button", { name: "Nhập bản lưu và vào game" }).click();
  await expect(page.locator(".life-walk-stage canvas")).toHaveAttribute(
    "data-scene",
    "pek-arrivals",
    { timeout: 15000 },
  );
  expect(
    await page.evaluate(
      (k) => JSON.parse(localStorage.getItem(k)!).character.name,
      key,
    ),
  ).toBe("Minh An");
  await page.evaluate((k) => localStorage.setItem(k, "bad-json"), key);
  await page.goto("/?mode=life");
  await page
    .getByRole("button", { name: "Lưu riêng hồ sơ lỗi và tạo lại" })
    .click();
  await expect(page.getByText(/Sao lưu và chuyển thiết bị/)).toBeVisible();
  expect(
    await page.evaluate(() =>
      Object.keys(localStorage)
        .filter((k) => k.startsWith("lingotrip:recovery:china:"))
        .map((k) => localStorage.getItem(k)),
    ),
  ).toEqual(["bad-json"]);
});
