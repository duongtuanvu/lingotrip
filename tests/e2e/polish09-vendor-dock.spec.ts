import { expect, test } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";

test("the vendor dock preserves the world, choices, close control and focus", async ({
  page,
  isMobile,
}) => {
  const profile = fresh("market");
  await page.addInitScript((profile) => {
    localStorage.setItem("lingotrip:profile:v1", JSON.stringify(profile));
    localStorage.setItem(
      "lingotrip:preview:beijing:market-floor-position:v1",
      JSON.stringify({ version: 1, position: { x: 9, y: 9.5 } }),
    );
  }, profile);
  await page.goto("/?layered=market&marketLayout=polish");
  const discover = page.getByRole("button", {
    name: "Tương tác quanh đây",
    exact: true,
  });
  const canvas = page
    .getByRole("region", { name: "Thế giới trò chơi" })
    .locator("canvas");
  await discover.click();
  await page
    .getByRole("dialog", { name: "Tương tác quanh đây" })
    .getByRole("button", { name: "Tôn Mỹ", exact: true })
    .click();
  const dock = page.getByRole("dialog", { name: "Tôn Mỹ", exact: true });
  await expect(dock).toHaveClass(/\bdialog-vendor-dock\b/);
  await expect(dock).toBeVisible();
  const panel = (await dock.boundingBox())!;
  const world = (await canvas.boundingBox())!;
  expect(panel.y).toBeGreaterThan(world.y + world.height * 0.45);
  expect(panel.height).toBeLessThanOrEqual(
    Math.min(page.viewportSize()!.height * 0.48, 360) + 1,
  );
  expect(
    await dock.evaluate(
      (el) => getComputedStyle(el, "::backdrop").backdropFilter,
    ),
  ).toBe("none");
  expect(await dock.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
  const out = process.env.LINGOTRIP_DOCK_EVIDENCE;
  if (out)
    await page.screenshot({
      path: `${out}/${isMobile ? "375" : "desktop"}-vendor-dock.jpg`,
      type: "jpeg",
      quality: 77,
    });
  await dock.getByRole("button", { name: "Bắt đầu hội thoại" }).click();
  const turn = dock.getByRole("heading", { name: "Đến lượt bạn trả lời" });
  await expect(turn).toBeFocused();
  await dock.getByRole("button", { name: /tôi muốn mua hai quả táo/i }).click();
  await dock
    .getByRole("button", { name: /tổng giá của hai quả táo này/i })
    .click();
  await expect(
    dock.getByRole("heading", { name: "Bạn đã hỏi tổng giá của hai quả táo" }),
  ).toBeFocused();
  await dock.evaluate((element) => {
    element.scrollTop = element.scrollHeight;
  });
  const close = dock.getByRole("button", { name: "Đóng", exact: true });
  const [closeBox, dockBox] = await Promise.all([
    close.boundingBox(),
    dock.boundingBox(),
  ]);
  expect(closeBox!.y).toBeGreaterThanOrEqual(dockBox!.y);
  expect(closeBox!.y).toBeLessThan(dockBox!.y + 72);
  if (isMobile) await close.click();
  else await page.keyboard.press("Escape");
  await expect(dock).toHaveCount(0);
  await expect(discover).toBeFocused();

  await page.goto("/?layered=market");
  await discover.click();
  await page
    .getByRole("dialog", { name: "Tương tác quanh đây" })
    .getByRole("button", { name: "Tôn Mỹ", exact: true })
    .click();
  await expect(dock).not.toHaveClass(/\bdialog-vendor-dock\b/);
});
