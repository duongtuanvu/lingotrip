import { expect, test } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";

test("keeps both market replies in reach while ordinary dialogue stays compact", async ({
  page,
}, info) => {
  await page.addInitScript(
    (profile) =>
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(profile)),
    fresh("market"),
  );
  await page.goto("/");
  const touch = info.project.name === "mobile";
  const nearby = page.getByRole("button", { name: "Tương tác quanh đây" });
  await (touch ? nearby.tap() : nearby.click());
  const target = page.getByRole("button", { name: "Tôn Mỹ", exact: true });
  await (touch ? target.tap() : target.click());
  const dialog = page.getByRole("dialog");
  const card = dialog.getByRole("region", { name: "Mua táo ở chợ" });
  const start = card.getByRole("button", { name: "Bắt đầu hội thoại" });
  await expect(start).toBeVisible();
  const cap = () =>
    dialog.evaluate((dock) =>
      Number.parseFloat(getComputedStyle(dock).maxHeight),
    );
  const compactCap = await cap();
  const viewport = page.viewportSize();
  expect(viewport?.width).toBe(touch ? 375 : 1280);
  expect(compactCap).toBeCloseTo(Math.min(viewport!.height * 0.48, 360), 0);
  await (touch ? start.tap() : start.click());
  const buy = card.getByRole("button", { name: /mua hai quả táo/i });
  await (touch ? buy.tap() : buy.click());
  const heading = card.getByRole("heading", { name: "Đến lượt bạn trả lời" });
  await expect(heading).toBeFocused();
  const first = card.getByRole("button", {
    name: /tổng giá của hai quả táo này/i,
  });
  const second = card.getByRole("button", { name: /hai quả táo này vào túi/i });
  await expect(first).toBeInViewport({ ratio: 1 });
  await expect(second).toBeInViewport({ ratio: 1 });
  await expect(
    dialog.getByRole("button", { name: "Đóng", exact: true }),
  ).toBeInViewport({ ratio: 1 });
  expect(await cap()).toBeGreaterThan(compactCap);
  await page.screenshot({ path: info.outputPath("market-reply-options.png") });
  if (touch) {
    await second.tap();
  } else {
    await page.keyboard.press("Tab");
    await expect(first).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(second).toBeFocused();
    await page.keyboard.press("Enter");
  }
  await expect(card.getByRole("heading")).toHaveText(
    "Bạn đã nhờ người bán cho táo vào túi",
  );
  expect(await cap()).toBe(compactCap);
});
