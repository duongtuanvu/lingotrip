import { expect, type Locator, type Page } from "@playwright/test";

async function useSettings(page: Page, act: (panel: Locator) => Promise<void>) {
  const toggle = page.getByRole("button", { name: "Cài đặt", exact: true });
  const panel = page.getByRole("region", { name: "Cài đặt cảnh", exact: true });
  if ((await toggle.getAttribute("aria-expanded")) !== "true")
    await toggle.click();
  await expect(panel).toBeVisible();
  await act(panel);
  await panel.getByRole("button", { name: "Đóng cài đặt" }).click();
  await expect(panel).toBeHidden();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
}

export async function selectHUDOption(
  page: Page,
  selector: string,
  value: string,
) {
  await useSettings(page, async (panel) => {
    const control = panel.locator(selector);
    await control.selectOption(value);
    await expect(control).toHaveValue(value);
  });
}

export async function resetHUDPosition(page: Page) {
  await useSettings(page, async (panel) => {
    await panel.getByRole("button", { name: "Về điểm bắt đầu" }).click();
  });
}
