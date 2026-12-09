import { expect, test } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { designMarketFloor } from "../../apps/web/src/market-floor-plan.ts";
import { worldById } from "../../packages/core/content.ts";
import { fresh } from "../../packages/core/profile.ts";

test.use({ serviceWorkers: "block" });

for (const missing of [false, true]) {
  test(`Tôn Mỹ keeps her dialogue ${missing ? "after an asset failure" : "when the player taps the new vendor sprite"}`, async ({
    page,
    isMobile,
  }) => {
    const point = designMarketFloor(worldById.get("market")!).entities.find(
      (e) => e.id === "sun",
    )!;
    const profile = fresh("market");
    await page.addInitScript((profile) => {
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(profile));
      localStorage.setItem(
        "lingotrip:preview:beijing:market-floor-position:v1",
        JSON.stringify({ version: 1, position: { x: 9, y: 9.5 } }),
      );
    }, profile);
    if (missing)
      await page.route("**/market-fruit-vendor-v1.webp", (route) =>
        route.fulfill({ status: 404 }),
      );
    const asset = page.waitForResponse((r) =>
      r.url().endsWith("/market-fruit-vendor-v1.webp"),
    );
    await page.goto("/?layered=market&marketLayout=polish");
    expect((await asset).status()).toBe(missing ? 404 : 200);
    const canvas = page
      .getByRole("region", { name: "Thế giới trò chơi" })
      .locator("canvas");
    await expect(canvas).toHaveAttribute(
      "data-market-vendor-texture",
      missing ? /^(?!market-fruit-vendor-v1$).+/ : "market-fruit-vendor-v1",
    );
    if (missing) {
      await page
        .getByRole("button", { name: "Tương tác quanh đây", exact: true })
        .click();
      const nearby = page.getByRole("dialog", { name: "Tương tác quanh đây" });
      await nearby.getByRole("button", { name: "Tôn Mỹ", exact: true }).click();
    } else {
      const box = (await canvas.boundingBox())!;
      const camera = async (k: string) =>
        Number(await canvas.getAttribute("data-camera-" + k));
      const p = layerProject(point),
        zoom = await camera("zoom");
      const x = box.x + box.width / 2 + (p.x - (await camera("x"))) * zoom;
      const y =
        box.y + box.height / 2 + (p.y - 43 - (await camera("y"))) * zoom;
      const out = process.env.LINGOTRIP_VENDOR_EVIDENCE;
      if (out)
        await page.screenshot({
          path: `${out}/${isMobile ? "375" : "desktop"}-market-vendor.jpg`,
          type: "jpeg",
          quality: 77,
        });
      if (isMobile) await page.touchscreen.tap(x, y);
      else await page.mouse.click(x, y);
    }
    const dialog = page.getByRole("dialog", { name: "Tôn Mỹ", exact: true });
    await expect(dialog).toBeVisible();
    if (missing) {
      await expect(
        dialog.locator(".clay-portrait.dialog-avatar"),
      ).toBeVisible();
    } else {
      const portrait = dialog.locator("img.dialog-avatar");
      await expect(portrait).toHaveAttribute(
        "src",
        /market-fruit-vendor-v1\.webp$/,
      );
      await expect
        .poll(() =>
          portrait.evaluate((img) => (img as HTMLImageElement).naturalWidth),
        )
        .toBeGreaterThan(0);
    }
    await expect(
      dialog.getByRole("button", { name: "Bắt đầu hội thoại" }),
    ).toBeVisible();
    await dialog.getByRole("button", { name: "Bắt đầu hội thoại" }).click();
    await expect(
      dialog.getByRole("heading", { name: "Đến lượt bạn trả lời" }),
    ).toBeVisible();
  });
}
