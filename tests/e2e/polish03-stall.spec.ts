import { expect, test } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";

// Intercept actual network reads without an installed offline cache masking a 404.
test.use({ serviceWorkers: "block" });

const preview = "/?layered=market&marketLayout=polish&visual-style=classic";
for (const missing of [false, true]) {
  test(`market uses ${missing ? "a safe stall fallback" : "real WebP art with stable draw depth"}`, async ({
    page,
    isMobile,
  }) => {
    const profile = fresh("market");
    profile.settings.reducedMotion = true;
    await page.addInitScript((seed) => {
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(seed));
      const key = "lingotrip:preview:beijing:market-floor-position:v1";
      if (!localStorage.getItem(key))
        localStorage.setItem(
          key,
          JSON.stringify({ version: 1, position: { x: 5.25, y: 9.75 } }),
        );
    }, profile);
    if (missing)
      await page.route("**/art/market/produce-display-v1.webp", (route) =>
        route.fulfill({ status: 404, body: "missing-art fixture" }),
      );
    await page.goto(preview);
    const canvas = page
      .getByRole("region", { name: "Thế giới trò chơi" })
      .locator("canvas");
    await expect(canvas).toHaveAttribute(
      "data-market-produce-texture",
      missing ? "marketstall" : "market-produce-display-v1",
    );
    const front = Number(await canvas.getAttribute("data-front-stall-depth"));
    expect(front).toBeCloseTo(308);
    await expect
      .poll(async () => Number(await canvas.getAttribute("data-player-depth")))
      .toBeGreaterThan(front);
    const out = process.env.LINGOTRIP_MARKET_ART_EVIDENCE;
    if (!missing && out)
      await page.screenshot({
        path: out + (isMobile ? "/375-stall.jpg" : "/desktop-stall.jpg"),
        type: "jpeg",
        quality: 78,
      });

    await page.evaluate(() =>
      localStorage.setItem(
        "lingotrip:preview:beijing:market-floor-position:v1",
        JSON.stringify({ version: 1, position: { x: 6.75, y: 5.75 } }),
      ),
    );
    await page.reload();
    await expect(canvas).toHaveAttribute(
      "data-market-produce-texture",
      missing ? "marketstall" : "market-produce-display-v1",
    );
    await expect
      .poll(async () => Number(await canvas.getAttribute("data-player-depth")))
      .toBeLessThan(front - 20);

    await page.goto("/?layered=market");
    await expect(canvas).toHaveAttribute("data-renderer", "layered");
    await expect(canvas).not.toHaveAttribute(
      "data-market-produce-texture",
      /.+/,
    );
  });
}
