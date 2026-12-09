import { expect, test } from "@playwright/test";
import {
  layerCamera,
  layerProject,
} from "../../apps/web/src/layered-market.ts";
import { worldById } from "../../packages/core/content.ts";
import { fresh } from "../../packages/core/profile.ts";

for (const scenario of ["traveler", "classic", "atlas-unavailable"] as const) {
  test(`POLISH00: market movement with ${scenario}`, async ({
    page,
    isMobile,
  }) => {
    const profile = fresh("market");
    profile.avatar = scenario === "classic" ? "player-moss" : "traveler-female";
    profile.position = { x: 3.05, y: 3.55 };
    await page.addInitScript((seed) => {
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(seed));
    }, profile);
    const atlasRequests: number[] = [];
    page.on("response", (response) => {
      if (response.url().endsWith("/travelers-walk-v1.webp"))
        atlasRequests.push(response.status());
    });
    if (scenario === "atlas-unavailable")
      await page.route("**/travelers-walk-v1.webp", (route) =>
        route.fulfill({
          status: 404,
          body: "Audit fixture: asset unavailable",
        }),
      );

    await page.goto("/?layered=market");
    const canvas = page
      .getByRole("region", { name: "Thế giới trò chơi" })
      .locator("canvas");
    await expect(canvas).toHaveAttribute("data-renderer", "layered");
    await expect(canvas).toHaveAttribute("data-player-depth", /\d/);
    const phases = await canvas.evaluateHandle((node) => {
      const seen = new Set<string>();
      new MutationObserver(() => {
        const pose = node.getAttribute("data-player-pose");
        if (pose && /^\d:\d$/.test(pose)) seen.add(pose);
      }).observe(node, { attributeFilter: ["data-player-pose"] });
      return seen;
    });
    const box = (await canvas.boundingBox())!;
    const { zoom } = layerCamera(
      worldById.get("market")!,
      box,
      layerProject(profile.position),
    );
    const cx = Number(await canvas.getAttribute("data-camera-x"));
    const cy = Number(await canvas.getAttribute("data-camera-y"));
    const before = Number(await canvas.getAttribute("data-player-depth"));
    const destination = layerProject({ x: 4.7, y: 6.11 });
    const x = box.x + box.width / 2 + (destination.x - cx) * zoom;
    const y = box.y + box.height / 2 + (destination.y - cy) * zoom;
    if (isMobile) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
    await expect
      .poll(async () => Number(await canvas.getAttribute("data-player-depth")))
      .toBeGreaterThan(before + 30);
    if (scenario === "traveler") {
      await expect
        .poll(() => phases.evaluate((seen) => seen.size))
        .toBeGreaterThanOrEqual(2);
      expect(atlasRequests).toContain(200);
    } else if (scenario === "atlas-unavailable") {
      await expect(canvas).toHaveAttribute("data-player-pose", "idle");
      expect(atlasRequests).toContain(404);
    }
    // Preserve the diagnostic evidence, not a regression assertion that fixes
    // must continue to exhibit the classic avatar baseline.
    console.log(
      JSON.stringify({
        scenario,
        mobile: isMobile,
        atlasRequests,
        animatedFrames: await phases.evaluate((seen) => [...seen]),
      }),
    );
  });
}
