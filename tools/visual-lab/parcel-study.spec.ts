import { test, expect, type Locator, type Page } from "@playwright/test";
import { selectHUDOption } from "./hud-test-controls.ts";
async function work(page: Page, query = "") {
  await page.goto("/" + query);
  await selectHUDOption(page, "#style", "premium");
  await selectHUDOption(page, "#room", "workplace");
  const world = page.locator("#world");
  await expect(world).toHaveAttribute("data-room", "workplace");
  await expect(world).toHaveAttribute("data-ready", "true");
  return world;
}
async function action(page: Page, isMobile: boolean, name: string) {
  const touch = (button: Locator) => (isMobile ? button.tap() : button.click());
  await touch(page.getByRole("button", { name: "Quanh đây", exact: true }));
  await touch(page.getByRole("button", { name, exact: true }));
}
const expectedPos = { pickup: "4.700,4.150", carried: "4.700,4.530" };
test("parcel floor pickup, complete bounded carry and return to floor", async ({
  page,
  isMobile,
}, info) => {
  const world = await work(page, "?parcel-study=1");
  await expect(world).toHaveAttribute("data-parcel-contact", "floor");
  await action(page, isMobile, "Nhấc kiện hàng mẫu");
  await expect(world).toHaveAttribute("data-parcel-phase", "holding", {
    timeout: 15000,
  });
  await expect(world).toHaveAttribute("data-parcel-frame", "6");
  await expect(world).toHaveAttribute("data-parcel-contact", "attached");
  await expect(world).toHaveAttribute("data-position", expectedPos.pickup);
  await world
    .locator("canvas")
    .screenshot({ path: info.outputPath("parcel-held.png") });
  await action(page, isMobile, "Mang kiện hàng hai bước");
  await expect(world).toHaveAttribute("data-parcel-phase", "carried");
  await expect(world).toHaveAttribute("data-parcel-frame", "10");
  await expect(world).toHaveAttribute("data-position", expectedPos.carried);
  await world
    .locator("canvas")
    .screenshot({ path: info.outputPath("parcel-carried.png") });
  await action(page, isMobile, "Mang về và đặt kiện hàng xuống");
  await expect(world).toHaveAttribute("data-parcel-contact", "floor");
  await expect(world).not.toHaveAttribute("data-parcel-phase", /.+/);
  await expect(world).toHaveAttribute("data-position", expectedPos.pickup);
  await action(page, isMobile, "Thử gõ bàn phím tại bàn điều phối");
  await expect(world).toHaveAttribute("data-desk-action", /work|idle/, {
    timeout: 16000,
  });
});
test("default keeps parcel experiment off; reduced motion leaves position and parcel stable", async ({
  page,
  isMobile,
}) => {
  const world = await work(page);
  await expect(world).not.toHaveAttribute("data-parcel-contact", /.+/);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await work(page, "?parcel-study=1");
  const start = await world.getAttribute("data-position");
  await action(page, isMobile, "Nhấc kiện hàng mẫu");
  await expect(page.locator("#interaction")).toContainText(
    "Chế độ giảm chuyển động",
  );
  await expect(world).toHaveAttribute("data-position", start!);
  await expect(world).toHaveAttribute("data-parcel-contact", "floor");
  await expect(world).not.toHaveAttribute("data-parcel-phase", /.+/);
});

test("a style switch never puts the resting parcel on the player's feet", async ({
  page,
  isMobile,
}) => {
  const world = await work(page, "?parcel-study=1");
  await action(page, isMobile, "Nhấc kiện hàng mẫu");
  await expect(world).toHaveAttribute("data-parcel-phase", "holding");
  await action(page, isMobile, "Mang kiện hàng hai bước");
  await expect(world).toHaveAttribute("data-position", expectedPos.carried);
  await selectHUDOption(page, "#style", "cozy");
  await expect(world).toHaveAttribute("data-style", "cozy");
  await selectHUDOption(page, "#style", "premium");
  await expect(world).toHaveAttribute("data-style", "premium");
  await expect(world).toHaveAttribute("data-ready", "true");
  await expect(world).toHaveAttribute("data-position", expectedPos.carried);
  await expect(world).not.toHaveAttribute("data-parcel-contact", /.+/);
  await selectHUDOption(page, "#room", "street");
  await selectHUDOption(page, "#room", "workplace");
  await expect(world).toHaveAttribute("data-parcel-contact", "floor");
});
