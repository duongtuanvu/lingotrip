import { test, expect, type Locator, type Page } from "@playwright/test";
import { selectHUDOption } from "./hud-test-controls.ts";
async function enter(page: Page, flags: string) {
  await page.goto("/" + flags);
  await selectHUDOption(page, "#style", "premium");
  await selectHUDOption(page, "#room", "workplace");
  const world = page.locator("#world");
  await expect(world).toHaveAttribute("data-room", "workplace");
  await expect(world).toHaveAttribute("data-ready", "true");
  return world;
}
async function command(page: Page, touch: boolean, name: string) {
  const press = (l: Locator) => (touch ? l.tap() : l.click());
  await press(page.getByRole("button", { name: "Quanh đây", exact: true }));
  await press(page.getByRole("button", { name, exact: true }));
}
test("flagged authored handset is assembled without moving actor and releases to normal play", async ({
  page,
  isMobile,
}, info) => {
  const world = await enter(page, "?phone-study=1&parcel-study=1");
  const p = await world.getAttribute("data-position");
  await page.evaluate(() => {
    const host = document.querySelector<HTMLElement>("#world")!;
    const frames: string[] = [];
    (window as Window & { phoneStudyFrames?: string[] }).phoneStudyFrames =
      frames;
    new MutationObserver(() => {
      if (host.dataset.phoneFrame) frames.push(host.dataset.phoneFrame);
    }).observe(host, {
      attributes: true,
      attributeFilter: ["data-phone-frame"],
    });
  });
  await command(page, isMobile, "Mở điện thoại mẫu");
  await expect(world).toHaveAttribute("data-phone-phase", "reading");
  await expect(world).toHaveAttribute("data-phone-frame", "2");
  await expect(world).toHaveAttribute("data-position", p!);
  await world
    .locator("canvas")
    .screenshot({ path: info.outputPath("phone-read.png") });
  await command(page, isMobile, "Nhấc kiện hàng mẫu");
  await expect(world).not.toHaveAttribute("data-parcel-phase", /.+/);
  await command(page, isMobile, "Thử gõ bàn phím tại bàn điều phối");
  await expect(world).not.toHaveAttribute("data-desk-action", /.+/);
  await world.focus();
  await page.keyboard.press("ArrowRight");
  await expect(world).toHaveAttribute("data-position", p!);
  await command(page, isMobile, "Đóng điện thoại mẫu");
  await expect(world).not.toHaveAttribute("data-phone-phase", /.+/);
  await expect(world).toHaveAttribute("data-position", p!);
  expect(
    await page.evaluate(
      () =>
        (window as Window & { phoneStudyFrames?: string[] }).phoneStudyFrames,
    ),
  ).toEqual(["0", "1", "2", "3", "2", "4", "5"]);
  await command(page, isMobile, "Thử gõ bàn phím tại bàn điều phối");
  await expect(world).toHaveAttribute("data-desk-action", /work|idle/, {
    timeout: 14000,
  });
});
test("idle default excludes four-room phone experiment; reduced-motion open is static and re-entry clean", async ({
  page,
  isMobile,
}, info) => {
  const requests: string[] = [];
  page.on("request", (r) => requests.push(r.url()));
  const world = await enter(page, "");
  await expect(
    page.locator("#object-actions").getByText("Mở điện thoại mẫu"),
  ).toHaveCount(0);
  expect(requests.filter((r) => r.includes("study-phone-"))).toEqual([]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await enter(page, "?phone-study=1");
  const p = await world.getAttribute("data-position");
  await command(page, isMobile, "Mở điện thoại mẫu");
  await expect(world).toHaveAttribute("data-phone-phase", "reading");
  await expect(world).toHaveAttribute("data-phone-frame", "2");
  await expect(world).toHaveAttribute("data-position", p!);
  await world
    .locator("canvas")
    .screenshot({ path: info.outputPath("phone-static.png") });
  await command(page, isMobile, "Đóng điện thoại mẫu");
  await expect(world).not.toHaveAttribute("data-phone-phase", /.+/);
  await command(page, isMobile, "Mở điện thoại mẫu");
  await selectHUDOption(page, "#room", "street");
  await expect(world).toHaveAttribute("data-room", "street");
  await expect(world).not.toHaveAttribute("data-phone-frame", /.+/);
  await selectHUDOption(page, "#room", "workplace");
  await expect(world).toHaveAttribute("data-room", "workplace");
  await expect(world).not.toHaveAttribute("data-phone-phase", /.+/);
  await expect(
    page.locator("#object-actions").getByText("Mở điện thoại mẫu"),
  ).toHaveCount(1);
  expect(requests.filter((r) => r.includes("study-phone-")).length).toBe(3);
  expect(
    await page.evaluate(() => [localStorage.length, sessionStorage.length]),
  ).toEqual([0, 0]);
});
