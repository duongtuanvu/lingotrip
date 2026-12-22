import { expect, test, type Page } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";

async function openMarket(page: Page) {
  const profile = fresh("market");
  profile.settings.reducedMotion = true;
  await page.addInitScript((profile) => {
    if (!localStorage.getItem("lingotrip:profile:v1"))
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(profile));
  }, profile);
  await page.goto("/?mode=travel");
}

test("the gameplay toolbar and conversation stay reachable on narrow screens", async ({
  page,
  isMobile,
}, info) => {
  test.setTimeout(90_000);
  const capture = isMobile && process.env.LINGOTRIP_UI_EVIDENCE;
  const widths = isMobile
    ? [
        { width: 320, height: 568 },
        { width: 375, height: 812 },
      ]
    : [{ width: 1280, height: 900 }];
  await page.setViewportSize(widths[0]);
  await openMarket(page);
  const scene = page.getByRole("region", { name: "Thế giới trò chơi" });
  const canvas = scene.locator("canvas");
  const primary = page.getByRole("button", { name: "Tương tác quanh đây" });
  for (const size of widths) {
    await page.setViewportSize(size);
    await expect(canvas).toHaveAttribute("data-renderer", "layered");
    await expect(canvas).toHaveAttribute("data-market-layout", "polish");
    await expect(primary).toHaveText("Quanh đây");
    await expect(primary).toBeEnabled();
    const box = await primary.boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(44);
    expect(box!.width).toBeGreaterThanOrEqual(44);
    expect(box!.y + box!.height).toBeLessThanOrEqual(size.height);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(size.width);
    if (isMobile) {
      const worldBox = (await canvas.boundingBox())!;
      expect(box!.y).toBeGreaterThanOrEqual(worldBox.y + worldBox.height);
    }
    if (capture && size.width === 375)
      await page.screenshot({
        path: capture + "/lingotrip-ui-375-gameplay.png",
      });
    await primary.click();
    const nearby = page.getByRole("dialog", { name: "Tương tác quanh đây" });
    const sections = nearby.locator(".nearby-section");
    await expect(sections.first()).toHaveAccessibleName("Nhân vật");
    const npc = nearby.getByRole("button", { name: "Tôn Mỹ", exact: true });
    await expect(npc).toContainText("Nói chuyện");
    if (capture && size.width === 375)
      await page.screenshot({ path: capture + "/lingotrip-ui-375-nearby.png" });
    await npc.click();
    const dialog = page.getByRole("dialog", { name: "Tôn Mỹ", exact: true });
    await expect(dialog).toBeVisible({ timeout: 30_000 });
    const talk = dialog.getByRole("button", { name: "Bắt đầu hội thoại" });
    await expect(talk).toBeVisible();
    await talk.click();
    await expect(
      dialog.getByRole("heading", { name: "Đến lượt bạn trả lời" }),
    ).toBeVisible();
    if (capture && size.width === 375)
      await page.screenshot({ path: capture + "/lingotrip-ui-375-dialog.png" });
    expect(await dialog.evaluate((el) => el.scrollWidth)).toBeLessThanOrEqual(
      (await dialog.boundingBox())!.width,
    );
    await dialog.getByRole("button", { name: "Đóng" }).click();
    await expect(dialog).toHaveCount(0);
  }
  await info.attach("viewport", {
    body: JSON.stringify(widths),
    contentType: "application/json",
  });
});
