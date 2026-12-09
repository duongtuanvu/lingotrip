import { expect, test } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";

test("the opt-in layered market moves the camera on both axes and preserves a dynamic event and the legacy portal", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(55_000);
  if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
  const profile = fresh("market");
  profile.settings.reducedMotion = true;
  await page.addInitScript((value) => {
    if (!localStorage.getItem("lingotrip:profile:v1"))
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(value));
  }, profile);
  await page.goto("/?layered=market");
  const stage = page.getByRole("region", { name: "Thế giới trò chơi" });
  const canvas = stage.locator("canvas");
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  const beforeX = await canvas.getAttribute("data-camera-x");
  const beforeY = await canvas.getAttribute("data-camera-y");
  const out = process.env.LINGOTRIP_LAYER_EVIDENCE;
  const who = isMobile ? "375" : "desktop";
  if (out)
    await page.screenshot({
      path: out + "/" + who + "-start.jpg",
      type: "jpeg",
      quality: 65,
    });
  const nearby = page.getByRole("button", { name: "Tương tác quanh đây" });
  async function visit(name: string) {
    await nearby.click();
    await page.getByRole("button", { name, exact: true }).click();
    return expect(
      page.getByRole("dialog", { name, exact: true }),
    ).toBeVisible();
  }
  const close = () =>
    page.getByRole("button", { name: "Đóng", exact: true }).click();
  await visit("Bàn thử vị trái cây");
  await close();
  await expect(canvas).not.toHaveAttribute("data-camera-x", beforeX!);
  await expect(canvas).not.toHaveAttribute("data-camera-y", beforeY!);
  if (out)
    await page.screenshot({
      path: out + "/" + who + "-other-aisle.jpg",
      type: "jpeg",
      quality: 65,
    });
  await visit("Thẻ thử trái cây");
  await expect(page.getByRole("dialog")).toContainText("một miếng trái cây");
  await close();
  await nearby.click();
  await page
    .getByRole("button", { name: "Về ngõ Hutong", exact: true })
    .click();
  await expect(stage).toHaveAttribute("data-world", "hutong");
  await expect(canvas).toHaveAttribute("data-renderer", "perspective");
  await nearby.click();
  await page
    .getByRole("button", { name: "Đi chợ địa phương", exact: true })
    .click();
  await expect(stage).toHaveAttribute("data-world", "market");
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await page.goto("/");
  await expect(canvas).toHaveAttribute("data-renderer", "perspective");
});
