import { expect, test } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";

for (const [world, prop, note, theme] of [
  ["restaurant", "Quầy nhận món", "một bát mì bò", "dining"],
  ["hotel", "Chỗ ngồi chờ ở sảnh", "đã đặt một phòng", "interior"],
  ["convenience", "Khay hóa đơn", "đổi hoặc trả một chai nước", "interior"],
] as const) {
  test("opens the new interior prop in " + world, async ({ page }, info) => {
    if (info.project.name === "mobile")
      await page.setViewportSize({ width: 320, height: 640 });
    await page.addInitScript(
      (p) => localStorage.setItem("lingotrip:profile:v1", JSON.stringify(p)),
      fresh(world),
    );
    await page.goto("/?mode=travel");
    const stage = page.getByRole("region", { name: "Thế giới trò chơi" });
    await expect(stage).toHaveAttribute("data-atmosphere", theme);
    await expect(stage.locator("canvas")).toHaveAttribute(
      "data-renderer",
      "layered",
    );
    await stage.screenshot({ path: info.outputPath(world + "-scene.png") });
    await page.getByRole("button", { name: "Tương tác quanh đây" }).click();
    await page.getByRole("button", { name: prop, exact: true }).click();
    const dialog = page.getByRole("dialog", { name: prop, exact: true });
    await expect(dialog).toContainText(note);
    await page.screenshot({ path: info.outputPath(world + ".png") });
  });
}

test("street ambience stays off on load, then plays locally and pauses in a dialog", async ({
  page,
}) => {
  await page.addInitScript(
    (p) => localStorage.setItem("lingotrip:profile:v1", JSON.stringify(p)),
    fresh("dongcheng"),
  );
  const ambientRequests: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/audio/ambience/"))
      ambientRequests.push(request.url());
  });
  await page.goto("/?mode=travel");
  const stage = page.getByRole("region", { name: "Thế giới trò chơi" });
  await expect(stage.locator("canvas")).toHaveAttribute(
    "data-renderer",
    "layered",
  );
  const toggle = page.getByRole("button", { name: "Âm nền", exact: true });
  const audio = page.locator("audio[data-ambient-audio]");
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await expect(audio).toHaveCount(0);
  expect(ambientRequests).toHaveLength(0);
  await toggle.click();
  await expect
    .poll(() => audio.evaluate((el: HTMLAudioElement) => el.duration))
    .toBeGreaterThan(10);
  await expect
    .poll(() => audio.evaluate((el: HTMLAudioElement) => el.paused))
    .toBe(false);
  await page.getByRole("button", { name: "Tương tác quanh đây" }).click();
  await expect
    .poll(() => audio.evaluate((el: HTMLAudioElement) => el.paused))
    .toBe(true);
  await page.getByRole("button", { name: "Đóng", exact: true }).click();
  await expect
    .poll(() => audio.evaluate((el: HTMLAudioElement) => el.paused))
    .toBe(false);
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
});
