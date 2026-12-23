import { test, expect } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";

for (const [world, label, id, sentence, clip] of [
  ["pek-arrivals", "Biển khu chờ", "journey-wait", "chờ 30 phút", ""],
  [
    "dongzhimen",
    "Sơ đồ tuyến metro",
    "journey-station",
    "hai lối ra",
    "station",
  ],
  ["dongcheng", "Hộp thư trên phố", "journey-mailbox", "thùng thư", ""],
  [
    "hutong",
    "Bảng lời mời và cảm ơn",
    "journey-thank-you",
    "Cảm ơn anh/chị",
    "thanks",
  ],
]) {
  test("opens the expanded journey card in " + world, async ({ page }) => {
    await page.addInitScript(
      (p) => localStorage.setItem("lingotrip:profile:v1", JSON.stringify(p)),
      fresh(world),
    );
    await page.goto("/?mode=travel");
    await expect(page.locator("canvas")).toHaveAttribute(
      "data-renderer",
      "layered",
    );
    await page.getByRole("button", { name: "Tương tác quanh đây" }).click();
    await page.getByRole("button", { name: label, exact: true }).click();
    await page
      .getByRole("combobox", { name: /Từ tại điểm này/ })
      .selectOption(id);
    const card = page.getByRole("region", { name: "Thẻ từ đã xuất bản" });
    await expect(card).toContainText(sentence);
    if (clip) {
      const asset = card.locator("audio");
      await expect(asset).toHaveAttribute(
        "src",
        "/audio/zh-cn/" + clip + ".mp3",
      );
      const seconds = await asset.evaluate(async (el: HTMLAudioElement) => {
        el.muted = true;
        await el.play();
        return el.duration;
      });
      expect(seconds).toBeGreaterThan(0.5);
    }
  });
}
