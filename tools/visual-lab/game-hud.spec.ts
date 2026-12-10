import { expect, test, type Locator, type Page } from "@playwright/test";

type Viewport = { width: number; height: number };
const viewportCases: {
  title: string;
  size: Viewport;
  touch: boolean;
}[] = [
  { title: "desktop", size: { width: 1280, height: 720 }, touch: false },
  { title: "mobile-375", size: { width: 375, height: 812 }, touch: true },
  { title: "mobile-320", size: { width: 320, height: 568 }, touch: true },
  { title: "tablet-portrait", size: { width: 768, height: 1024 }, touch: true },
  {
    title: "tablet-landscape",
    size: { width: 1024, height: 768 },
    touch: true,
  },
  { title: "landscape", size: { width: 568, height: 320 }, touch: true },
];

for (const { title, size, touch } of viewportCases) {
  test.describe(title, () => {
    test.use({ viewport: size, hasTouch: touch, isMobile: touch });
    test("keeps the playable canvas dominant and the real controls reachable", async ({
      page,
    }, info) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("./");
      const world = page.locator("#world");
      await expect(world).toHaveAttribute("data-ready", "true");
      const settings = page.getByRole("button", {
        name: "Cài đặt",
        exact: true,
      });
      const nearby = page.getByRole("button", {
        name: "Quanh đây",
        exact: true,
      });
      const studio = page.getByRole("link", { name: "Mở Studio nhân vật" });
      const panel = page.getByRole("region", { name: "Cài đặt cảnh" });
      const nearbyPanel = page.getByRole("region", {
        name: "Đồ vật trong cảnh",
      });
      expect(await fitsPage(page)).toBe(true);
      for (const el of [settings, nearby, studio]) {
        const b = (await el.boundingBox())!;
        expect(b.height).toBeGreaterThanOrEqual(44);
        expect(b.x).toBeGreaterThanOrEqual(0);
        expect(b.x + b.width).toBeLessThanOrEqual(size.width + 1);
      }
      const canvas = (await page.locator("canvas").boundingBox())!;
      expect(canvas.width).toBeGreaterThanOrEqual(size.width - 1);
      expect(canvas.height).toBeGreaterThanOrEqual(size.height * 0.68);
      await expect(panel).toBeHidden();
      await expect(nearbyPanel).toBeHidden();
      await page.screenshot({ path: info.outputPath("hud-closed.png") });

      if (touch) await settings.tap();
      else {
        await settings.focus();
        await expect(settings).toBeFocused();
        await page.keyboard.press("Enter");
      }
      await expect(panel).toBeVisible();
      await expect(settings).toHaveAttribute("aria-expanded", "true");
      await expect(
        page.getByRole("button", { name: "Đóng cài đặt" }),
      ).toBeFocused();
      const box = (await panel.boundingBox())!;
      expect(box.height).toBeLessThan(canvas.height * 0.58);
      expect(box.x).toBeGreaterThan(0);
      expect(box.x + box.width).toBeLessThanOrEqual(size.width);
      expect(await fitsPage(page)).toBe(true);

      for (const label of [
        "Không gian",
        "Màu mẫu",
        "Ánh sáng",
        "Mức thu phóng",
        "Theo nhân vật",
      ]) {
        const item = panel.getByRole("combobox", { name: label });
        await item.scrollIntoViewIfNeeded();
        await expect(item).toBeInViewport({ ratio: 0.99 });
      }
      await panel
        .getByRole("combobox", { name: "Màu mẫu" })
        .selectOption("premium");
      await expect(world).toHaveAttribute("data-ready", "true");
      await expect(world).toHaveAttribute("data-style", "premium");
      await panel
        .getByRole("combobox", { name: "Ánh sáng" })
        .selectOption("evening");
      await expect(world).toHaveAttribute("data-lighting", "evening");
      await panel
        .getByRole("combobox", { name: "Không gian" })
        .selectOption("apartment");
      await expect(world).toHaveAttribute("data-ready", "true");
      await expect(world).toHaveAttribute("data-room", "apartment");
      await panel
        .getByRole("button", { name: "Về điểm bắt đầu" })
        .scrollIntoViewIfNeeded();
      await expect(
        panel.getByRole("button", { name: "Về điểm bắt đầu" }),
      ).toBeInViewport({ ratio: 0.99 });
      await page.screenshot({ path: info.outputPath("hud-settings.png") });
      const beforeClose = await world.getAttribute("data-position");

      if (touch)
        await panel.getByRole("button", { name: "Đóng cài đặt" }).tap();
      else await page.keyboard.press("Escape");
      await expect(settings).toBeFocused();
      await expect(settings).toHaveAttribute("aria-expanded", "false");
      await expect(panel).toBeHidden();
      await page.evaluate(async () => {
        for (let i = 0; i < 5; i++)
          await new Promise<void>((resolve) =>
            requestAnimationFrame(() => resolve()),
          );
      });
      await expect(world).toHaveAttribute("data-position", beforeClose!);
      await page.screenshot({ path: info.outputPath("hud-premium.png") });

      await activate(nearby, touch);
      await expect(nearbyPanel).toBeVisible();
      const object = nearbyPanel.locator("#object-actions button").first();
      await object.scrollIntoViewIfNeeded();
      await expect(object).toBeInViewport({ ratio: 0.99 });
      await activate(object, touch);
      await expect(nearbyPanel).toBeHidden();
      await expect(nearby).toHaveAttribute("aria-expanded", "false");
      await expect(nearby).toBeFocused();
      expect(await fitsPage(page)).toBe(true);

      await activate(studio, touch);
      await expect(page).toHaveURL(/studio\.html$/);
      await expect(
        page.getByRole("heading", { name: "Studio nhân vật" }),
      ).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Phát thử bước đi" }),
      ).toBeDisabled();
      await activate(page.getByText("Nữ", { exact: true }), touch);
      await expect(
        page.getByRole("combobox", { name: "Góc nhìn" }),
      ).toBeVisible();
      await expect(
        page.getByRole("combobox", { name: "Biểu cảm" }),
      ).toBeVisible();
    });
  });
}

async function activate(el: Locator, touch: boolean) {
  if (touch) await el.tap();
  else await el.click();
}
async function fitsPage(page: Page) {
  return page.evaluate(() => {
    const root = document.documentElement;
    return (
      root.scrollWidth <= innerWidth + 1 &&
      root.scrollHeight <= innerHeight + 1 &&
      document.body.scrollWidth <= innerWidth + 1 &&
      document.body.scrollHeight <= innerHeight + 1
    );
  });
}
