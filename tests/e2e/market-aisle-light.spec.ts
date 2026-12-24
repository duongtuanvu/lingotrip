import { writeFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { fresh } from "../../packages/core/profile.ts";

test("the lighting pilot preserves the painted market route and input", async ({
  page,
  isMobile,
}, info) => {
  test.setTimeout(75_000);
  const profile = fresh("market");
  profile.settings.reducedMotion = true;
  const origin = { x: 9, y: 10.25 };
  const dest = layerProject({ x: 7.75, y: 9 });
  await page.addInitScript(
    ({ profile, origin }) => {
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(profile));
      localStorage.setItem(
        "lingotrip:preview:beijing:market-floor-position:v1",
        JSON.stringify({ version: 1, position: origin }),
      );
    },
    { profile, origin },
  );

  const lab =
    "/?layered=market&marketLayout=polish&lightTrace=1&visual-style=classic";
  const canvas = page
    .getByRole("region", { name: "Thế giới trò chơi" })
    .locator("canvas");
  const groundEvidence = process.env.LINGOTRIP_GROUND_EVIDENCE;
  const evidence = groundEvidence || process.env.LINGOTRIP_LIGHT_EVIDENCE;
  const samples = [];
  let captured = false;
  for (const mode of evidence
    ? ["before", "after", "after", "before", "before", "after"]
    : ["before", "after"]) {
    await page.goto(
      lab +
        (mode === "after" || groundEvidence ? "&marketLight=aisle" : "") +
        (mode === "before" && groundEvidence ? "&marketGround=previous" : ""),
    );
    await expect(canvas).toHaveAttribute("data-market-layout", "polish");
    await expect(canvas).toHaveAttribute("data-camera-zoom", /\d/);
    if (mode === "after")
      await expect(canvas).toHaveAttribute("data-market-aisle-light", "baked");
    else if (!groundEvidence)
      await expect(canvas).not.toHaveAttribute("data-market-aisle-light", /.+/);
    if (mode === "after") {
      await expect(canvas).toHaveAttribute(
        "data-market-ground-contact",
        "sprite-feet",
      );
      const supports = Number(
        await canvas.getAttribute("data-market-ground-supports"),
      );
      expect(supports).toBeGreaterThanOrEqual(30);
    } else {
      await expect(canvas).not.toHaveAttribute(
        "data-market-ground-contact",
        /.+/,
      );
    }

    if (evidence) {
      const capture = !captured || samples.length === 1;
      const screen = isMobile ? "375px" : "desktop";
      if (capture)
        await page.screenshot({ path: `${evidence}/${screen}-${mode}.png` });
      captured = true;
      const frames = await page.evaluate(
        () =>
          new Promise<number[]>((resolve) => {
            const times: number[] = [];
            let first: number | undefined;
            let previous: number | undefined;
            function step(timestamp: number) {
              first ??= timestamp;
              if (previous !== undefined) times.push(timestamp - previous);
              previous = timestamp;
              if (timestamp - first < 2200) requestAnimationFrame(step);
              else resolve(times);
            }
            requestAnimationFrame(step);
          }),
      );
      frames.sort((a, b) => a - b);
      samples.push({
        mode,
        frames: frames.length,
        fps: (1000 * frames.length) / frames.reduce((a, b) => a + b, 0),
        p95ms: frames[Math.floor(frames.length * 0.95)],
      });
    }

    const box = (await canvas.boundingBox())!;
    const camera = async (key: string) =>
      Number(await canvas.getAttribute(`data-camera-${key}`));
    const zoom = await camera("zoom");
    const x = box.x + box.width / 2 + (dest.x - (await camera("x"))) * zoom;
    const y = box.y + box.height / 2 + (dest.y - (await camera("y"))) * zoom;
    if (isMobile) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
    await expect
      .poll(async () => {
        const trace = (await canvas.getAttribute("data-player-shadow-trace"))
          ?.split(",")
          .map(Number);
        return trace
          ? Math.hypot(trace[0] - dest.x, trace[1] - dest.y)
          : Infinity;
      })
      .toBeLessThan(2);
    await expect(canvas).toHaveAttribute("data-player-pose", "idle");
  }
  if (evidence)
    await writeFile(
      `${evidence}/${info.project.name}-frames.json`,
      JSON.stringify(samples, null, 2),
    );

  await page.goto("/?layered=market&marketLight=aisle");
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await expect(canvas).not.toHaveAttribute("data-market-aisle-light", /.+/);
  await expect(canvas).not.toHaveAttribute("data-market-ground-contact", /.+/);
});
