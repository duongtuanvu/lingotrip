import { selectHUDOption } from "./hud-test-controls.ts";
import { expect, test } from "@playwright/test";
import { project } from "../../packages/core/world.ts";
import { previewCamera, rooms } from "./rooms.ts";

test("a real sofa opens a compact lesson; temporary vocabulary resets on reload", async ({
  page,
  isMobile,
}, testInfo) => {
  await page.goto("/");
  await selectHUDOption(page, "#style", "premium");
  await selectHUDOption(page, "#room", "apartment");
  const host = page.locator("#world");
  const dock = page.getByRole("region", { name: "Học từ qua vật thể" });
  await expect(host).toHaveAttribute("data-floorplan", "apartment-cutaway-v2");
  await expect(dock).not.toBeVisible();
  const activate = async () => {
    const bounds = (await host.locator("canvas").boundingBox())!;
    const cam = previewCamera(rooms.apartment, bounds.width, bounds.height);
    const p = project({ x: 2.5, y: 0.15 });
    const x = bounds.x + bounds.width / 2 + (p.x - cam.x) * cam.zoom;
    const y = bounds.y + bounds.height / 2 + (p.y - 28 - cam.y) * cam.zoom;
    if (isMobile) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
  };
  await activate();
  await expect(dock).toBeVisible({ timeout: 12_000 });
  await expect(page.getByRole("status")).toContainText("đứng cạnh ghế sofa");
  await dock.getByRole("button", { name: "书桌" }).click();
  await expect(dock).toContainText("Chưa đúng");
  await dock.getByRole("button", { name: "沙发" }).click();
  await expect(dock).toContainText("Đúng rồi");
  await expect(dock.locator("p").first()).toHaveCSS("color", "rgb(24, 60, 54)");
  const save = dock.getByRole("button", { name: "Lưu từ vào phiên xem thử" });
  await save.click();
  await expect(dock.getByRole("button", { pressed: true })).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(page.viewportSize()!.width);
  await page.screenshot({ path: testInfo.outputPath("context-dock.png") });
  if (isMobile) await dock.getByRole("button", { name: "Đóng" }).tap();
  else await page.keyboard.press("Escape");
  await expect(dock).not.toBeVisible();
  await expect(host).toBeFocused();
  await page.reload();
  await selectHUDOption(page, "#room", "apartment");
  await expect(host).toHaveAttribute("data-floorplan", "apartment-cutaway-v2");
  await activate();
  await dock.getByRole("button", { name: "沙发" }).click({ timeout: 12_000 });
  await expect(save).toHaveAttribute("aria-pressed", "false");
  expect(
    await page.evaluate(() => [localStorage.length, sessionStorage.length]),
  ).toEqual([0, 0]);
});

test("café counter offers its local matched pronunciation on demand", async ({
  page,
}) => {
  await page.goto("/");
  await selectHUDOption(page, "#style", "premium");
  await selectHUDOption(page, "#room", "cafe");
  const host = page.locator("#world");
  await expect(host).toHaveAttribute("data-ready", "true");
  await page.getByRole("button", { name: "Quanh đây", exact: true }).click();
  await page.getByRole("button", { name: "Đến gần: Quầy gọi món" }).click();
  const dock = page.getByRole("region", { name: "Học từ qua vật thể" });
  await dock
    .getByRole("button", { name: "茶", exact: true })
    .click({ timeout: 12_000 });
  const begun = page.waitForResponse(
    (r) => r.url().includes("/assets/tea-") && r.ok(),
  );
  // Vite may inline short audio; both forms must start genuine local playback.
  const src = await dock.locator("audio").getAttribute("src");
  const localFetch = src?.startsWith("data:")
    ? begun.catch(() => undefined)
    : begun;
  await dock.getByRole("button", { name: "Nghe phát âm" }).click();
  if (!src?.startsWith("data:")) await localFetch;
  await expect(dock).toContainText("Đang phát từ 茶");
  await expect
    .poll(() =>
      dock.locator("audio").evaluate((a) => (a as HTMLAudioElement).duration),
    )
    .toBeGreaterThan(0.8);
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("button", { name: "Quanh đây", exact: true }),
  ).toBeFocused();
});
