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
  await page.goto("/?mode=travel");
  const touch = info.project.name === "mobile";
  const nearby = page.getByRole("button", { name: "Tương tác quanh đây" });
  await (touch ? nearby.tap() : nearby.click());
  const target = page.getByRole("button", { name: "Tôn Mỹ", exact: true });
  await (touch ? target.tap() : target.click());
  const dialog = page.getByRole("dialog");
  const card = dialog.getByRole("region", { name: "Mua táo ở chợ" });
  const start = card.getByRole("button", { name: "Bắt đầu hội thoại" });
  await expect(start).toBeInViewport({ ratio: 1 });
  await page.screenshot({
    path: info.outputPath("market-conversation-intro.png"),
  });
  const cap = () =>
    dialog.evaluate((dock) =>
      Number.parseFloat(getComputedStyle(dock).maxHeight),
    );
  const compactCap = await cap();
  const viewport = page.viewportSize();
  expect(viewport?.width).toBe(touch ? 375 : 1280);
  expect(compactCap).toBeCloseTo(Math.min(viewport!.height * 0.48, 360), 0);
  if (touch) {
    const bounds = await start.boundingBox();
    if (!bounds) throw new Error("Missing market conversation start bounds");
    await page.touchscreen.tap(
      bounds.x + bounds.width / 2,
      bounds.y + bounds.height / 2,
    );
  } else {
    await expect(
      dialog.getByRole("button", { name: "Đóng", exact: true }),
    ).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(start).toBeFocused();
    await page.keyboard.press("Enter");
  }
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
  const shop = dialog.getByText("Mở quầy trái cây", { exact: true });
  await (touch ? shop.tap() : shop.click());
  await expect(
    dialog.getByRole("combobox", { name: "Số quả táo" }),
  ).toBeVisible();
  const vocabulary = dialog.getByRole("button", { name: /^Từ vựng/ });
  await (touch ? vocabulary.tap() : vocabulary.click());
  await expect(card).toHaveCount(0);
  const talk = dialog.getByRole("button", { name: "Hội thoại", exact: true });
  await (touch ? talk.tap() : talk.click());
  await expect(start).toBeVisible();
});

test("shows the start action without scrolling at 320px", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "mobile", "320px touch-specific coverage");
  await page.setViewportSize({ width: 320, height: 640 });
  await page.addInitScript(
    (profile) =>
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(profile)),
    fresh("market"),
  );
  await page.goto("/?mode=travel");
  await page.getByRole("button", { name: "Tương tác quanh đây" }).tap();
  await page.getByRole("button", { name: "Tôn Mỹ", exact: true }).tap();
  const dialog = page.getByRole("dialog");
  const card = dialog.getByRole("region", { name: "Mua táo ở chợ" });
  const start = card.getByRole("button", { name: "Bắt đầu hội thoại" });
  await expect(start).toBeInViewport({ ratio: 1 });
  await page.screenshot({
    path: info.outputPath("market-conversation-intro-320.png"),
  });
  const bounds = await start.boundingBox();
  if (!bounds) throw new Error("Missing market conversation start bounds");
  await page.touchscreen.tap(
    bounds.x + bounds.width / 2,
    bounds.y + bounds.height / 2,
  );
  await expect(
    card.getByRole("heading", { name: "Đến lượt bạn trả lời" }),
  ).toBeFocused();
});
