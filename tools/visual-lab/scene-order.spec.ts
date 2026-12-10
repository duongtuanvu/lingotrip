import { expect, test } from "@playwright/test";

test("preserves the last room selection when a palette is still loading textures", async ({
  page,
}) => {
  await page.goto("/");
  const host = page.locator("#world");
  await expect(host).toHaveAttribute("data-ready", "true");
  await expect(host).toHaveAttribute("data-room", "street");
  const settings = page.getByRole("region", { name: "Cài đặt cảnh" });
  await page.getByRole("button", { name: "Cài đặt", exact: true }).click();
  await expect(settings).toBeVisible();
  let sawPending = false;
  let release: (() => void) | undefined;
  const delay = new Promise<void>((done) => {
    release = done;
  });
  await page.route("**/assets/male-*.webp", async (route) => {
    sawPending = true;
    await delay;
    await route.continue();
  });
  try {
    await settings.locator("#style").selectOption("premium");
    await expect.poll(() => sawPending).toBe(true);
    await settings.locator("#room").selectOption("apartment");
    await expect(host).toHaveAttribute("data-ready", "false");
  } finally {
    release?.();
  }
  await expect(host).toHaveAttribute("data-ready", "true");
  await settings.getByRole("button", { name: "Đóng cài đặt" }).click();
  await expect(host).toHaveAttribute("data-room", "apartment");
  await expect(host).toHaveAttribute("data-style", "premium");
  await expect(host).toHaveAttribute("data-position", "5.750,4.750");
  await expect(host).toHaveAttribute(
    "data-rendered-assets",
    /trial-apartment-sofa/,
  );
});
