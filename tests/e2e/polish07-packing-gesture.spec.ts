import { expect, test } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";

test.use({ serviceWorkers: "block" });

for (const mode of ["normal", "reduced", "missing"] as const) {
  test(`packing gesture respects its work window and ${mode} mode`, async ({
    page,
    isMobile,
  }) => {
    const profile = fresh("market");
    profile.settings.reducedMotion = mode === "reduced";
    await page.addInitScript((profile) => {
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(profile));
      localStorage.setItem(
        "lingotrip:preview:beijing:market-floor-position:v1",
        JSON.stringify({ version: 1, position: { x: 17.05, y: 14.8 } }),
      );
    }, profile);
    if (mode === "missing")
      await page.route("**/market-attendant-packing-v1.webp", (route) =>
        route.fulfill({ status: 404 }),
      );
    const response = page.waitForResponse((r) =>
      r.url().endsWith("/market-attendant-packing-v1.webp"),
    );
    await page.goto("/?layered=market&marketLayout=polish");
    expect((await response).status()).toBe(mode === "missing" ? 404 : 200);
    const canvas = page
      .getByRole("region", { name: "Thế giới trò chơi" })
      .locator("canvas");
    await expect(canvas).toHaveAttribute(
      "data-market-attendant-activity",
      "working",
    );
    const position = await canvas.getAttribute(
      "data-market-attendant-position",
    );
    if (mode === "normal") {
      await expect(canvas).toHaveAttribute(
        "data-market-attendant-pose",
        /^pack:[01]$/,
      );
      await expect(canvas).toHaveAttribute(
        "data-market-attendant-pose",
        /^pack:[23]$/,
      );
      await expect(canvas).toHaveAttribute(
        "data-market-attendant-position",
        position!,
      );
      const out = process.env.LINGOTRIP_PACKING_EVIDENCE;
      if (out)
        await page.screenshot({
          path: `${out}/${isMobile ? "375" : "desktop"}-market-packing.jpg`,
          type: "jpeg",
          quality: 76,
        });
    } else {
      await expect(canvas).toHaveAttribute(
        "data-market-attendant-pose",
        "idle",
      );
    }
    await expect(canvas).toHaveAttribute(
      "data-market-attendant-activity",
      "walking",
    );
    await expect(canvas).toHaveAttribute(
      "data-market-attendant-pose",
      mode === "reduced" ? "idle" : /^[01]:[0-3]$/,
    );
    await expect(canvas).not.toHaveAttribute(
      "data-market-attendant-position",
      position!,
    );
    await expect(canvas).toHaveAttribute(
      "data-market-attendant-activity",
      "resting",
    );
    await expect(canvas).toHaveAttribute("data-market-attendant-pose", "idle");
  });
}
