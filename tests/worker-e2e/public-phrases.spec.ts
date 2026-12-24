import { test, expect } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";

for (const [scene, name, word, example, clip] of [
  ["courtyard", "Bảng giới thiệu tên", "public-you", "Bạn tên là gì?", "you"],
  [
    "station",
    "Biển phòng chờ nhà ga",
    "public-store",
    "một chai nước",
    "store",
  ],
  ["beihai", "Bảng quan sát động vật", "public-duck", "ba con vịt", ""],
  [
    "palace",
    "Tủ kính trưng bày",
    "public-display-case",
    "tủ trưng bày số 3",
    "",
  ],
]) {
  test("opens P2 content in " + scene, async ({ page }) => {
    await page.addInitScript(
      (p) => localStorage.setItem("lingotrip:profile:v1", JSON.stringify(p)),
      fresh(scene),
    );
    await page.goto("/?mode=travel");
    await expect(page.locator("canvas")).toHaveAttribute(
      "data-renderer",
      "layered",
    );
    await page.getByRole("button", { name: "Tương tác quanh đây" }).click();
    await page.getByRole("button", { name, exact: true }).click();
    await page
      .getByRole("combobox", { name: /Từ tại điểm này/ })
      .selectOption(word);
    const card = page.getByRole("region", { name: "Thẻ từ đã xuất bản" });
    await expect(card).toContainText(example);
    if (clip) {
      const audio = card.locator("audio");
      await expect(audio).toHaveAttribute(
        "src",
        "/audio/zh-cn/" + clip + ".mp3",
      );
      await audio.evaluate(async (el: HTMLAudioElement) => {
        el.muted = true;
        await el.play();
      });
    }
  });
}
