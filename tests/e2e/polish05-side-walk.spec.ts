import { expect, test } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { fresh } from "../../packages/core/profile.ts";

for (const reducedMotion of [false, true]) {
  test(`side gait uses ${reducedMotion ? "steady reduced-motion poses" : "real side frames and mirrors for reversal"}`, async ({
    page,
    isMobile,
  }) => {
    const profile = fresh("market");
    profile.avatar = "traveler-female";
    profile.settings.reducedMotion = reducedMotion;
    const start = { x: 9, y: 10.25 };
    const rightGoal = { x: 11, y: 8.25 };
    await page.addInitScript(
      ({ seed, point }) => {
        localStorage.setItem("lingotrip:profile:v1", JSON.stringify(seed));
        const key = "lingotrip:preview:beijing:market-floor-position:v1";
        if (!localStorage.getItem(key))
          localStorage.setItem(
            key,
            JSON.stringify({ version: 1, position: point }),
          );
      },
      { seed: profile, point: start },
    );
    const decoded = page.waitForResponse(
      (r) => r.url().endsWith("female-side-walk-v1.webp") && r.ok(),
    );
    await page.goto("/?layered=market&marketLayout=polish&walkLab=side");
    await decoded;
    const canvas = page
      .getByRole("region", { name: "Thế giới trò chơi" })
      .locator("canvas");
    await expect(canvas).toHaveAttribute("data-walk-lab", "side");
    await expect(canvas).toHaveAttribute("data-player-depth", /\d/);
    const seen = await canvas.evaluateHandle((node) => {
      const frames = new Set<string>();
      new MutationObserver(() => {
        const frame = node.getAttribute("data-player-pose");
        const direction = node.getAttribute("data-facing");
        if (frame?.startsWith("side:")) frames.add(direction + "/" + frame);
      }).observe(node, {
        attributes: true,
        attributeFilter: ["data-player-pose", "data-facing"],
      });
      return frames;
    });
    const click = async (at: { x: number; y: number }) => {
      const p = layerProject(at),
        box = (await canvas.boundingBox())!;
      const cx = Number(await canvas.getAttribute("data-camera-x"));
      const cy = Number(await canvas.getAttribute("data-camera-y"));
      const zoom = Number(await canvas.getAttribute("data-camera-zoom"));
      const x = box.x + box.width / 2 + (p.x - cx) * zoom;
      const y = box.y + box.height / 2 + (p.y - cy) * zoom;
      if (isMobile) await page.touchscreen.tap(x, y);
      else await page.mouse.click(x, y);
    };
    const position = () =>
      page.evaluate(
        () =>
          JSON.parse(
            localStorage.getItem(
              "lingotrip:preview:beijing:market-floor-position:v1",
            ) ?? "null",
          )?.position?.x,
      );
    await click(rightGoal);
    const out = process.env.LINGOTRIP_WALK_PILOT_EVIDENCE;
    if (!reducedMotion && out) {
      await expect(canvas).toHaveAttribute("data-facing", "side-right");
      await page.screenshot({
        path: `${out}/${isMobile ? "375" : "desktop"}-side-walk.jpg`,
        type: "jpeg",
        quality: 75,
      });
    }
    await expect.poll(position).toBeGreaterThan(10.9);
    await expect(canvas).toHaveAttribute("data-player-pose", "idle");
    await click(start);
    await expect.poll(position).toBeLessThan(9.1);
    await expect(canvas).toHaveAttribute("data-player-pose", "idle");
    const frames = await seen.evaluate((data) => [...data]);
    if (reducedMotion) expect(frames).toEqual([]);
    else {
      expect(
        frames.filter((f) => f.startsWith("side-right/")).length,
      ).toBeGreaterThanOrEqual(4);
      expect(
        frames.filter((f) => f.startsWith("side-left/")).length,
      ).toBeGreaterThanOrEqual(4);
    }
  });
}
