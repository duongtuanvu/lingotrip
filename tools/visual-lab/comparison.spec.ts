import { selectHUDOption } from "./hud-test-controls.ts";
import { expect, test } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";

test("loads three different original actor textures on the same room geometry", async ({
  page,
  isMobile,
}) => {
  const actorUrls = new Set<string>();
  page.on("response", (response) => {
    if (/\/assets\/male-[^/]+\.webp$/u.test(response.url()) && response.ok())
      actorUrls.add(response.url());
  });
  await page.goto("/");
  const host = page.locator("#world");
  await selectHUDOption(page, "#room", "apartment");
  await expect(host).toHaveAttribute("data-floorplan", "apartment-cutaway-v2");
  const position = await host.getAttribute("data-position");
  for (const [index, key] of ["cozy", "premium", "urban"].entries()) {
    await selectHUDOption(page, "#style", key);
    await expect(host).toHaveAttribute("data-style", key);
    await expect(host).toHaveAttribute("data-position", position!);
    await expect(host).toHaveAttribute(
      "data-rendered-assets",
      /adult-player,trial-apartment-sofa/,
    );
    await expect.poll(() => actorUrls.size).toBe(index + 1);
    const path = process.env.VISUAL_LAB_COMPARE_EVIDENCE;
    if (path) {
      await mkdir(path, { recursive: true });
      await host.screenshot({
        path: join(path, `${isMobile ? "touch-375" : "desktop"}-${key}.png`),
      });
    }
  }
});
