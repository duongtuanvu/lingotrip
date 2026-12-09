import { expect, test } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { fresh } from "../../packages/core/profile.ts";
import type { Point } from "../../packages/core/world.ts";

const mid = { x: 9, y: 10.25 };
const east = { x: 11, y: 8.25 };
const downRight = { x: 11, y: 10.25 };
const downLeft = { x: 9, y: 11.7 };
const north = { x: 7.75, y: 9 };
const route = [
  ["side-right", east, /^side:/],
  ["side-left", mid, /^side:/],
  ["front-diagonal-right", downRight, /^front-diag:/],
  ["rear-diagonal-left", mid, /^rear-diag:/],
  ["back", north, null],
  ["front", mid, null],
  ["front-diagonal-left", downLeft, /^front-diag:/],
  ["rear-diagonal-right", mid, /^rear-diag:/],
] as const;
const key = "lingotrip:preview:beijing:market-floor-position:v1";

for (const [avatar, frontRow] of [
  ["traveler-female", 2],
  ["traveler-male", 0],
] as const) {
  test(`all eight market movement directions finish at the intended point: ${avatar}`, async ({
    page,
    isMobile,
  }) => {
    test.setTimeout(80_000);
    const profile = fresh("market");
    profile.avatar = avatar;
    await page.addInitScript(
      ({ profile, mid, key }) => {
        localStorage.setItem("lingotrip:profile:v1", JSON.stringify(profile));
        localStorage.setItem(
          key,
          JSON.stringify({ version: 1, position: mid }),
        );
      },
      { profile, mid, key },
    );
    await page.goto(
      "/?layered=market&marketLayout=polish&walkLab=side&plantFeet=2",
    );
    const canvas = page
      .getByRole("region", { name: "Thế giới trò chơi" })
      .locator("canvas");
    await expect(canvas).toHaveAttribute("data-camera-zoom", /\d/);
    async function tap(target: Point) {
      const [sx, sy, z] = await canvas.evaluate((el) => {
        const d = (el as HTMLCanvasElement).dataset;
        return [Number(d.cameraX), Number(d.cameraY), Number(d.cameraZoom)];
      });
      const box = (await canvas.boundingBox())!,
        at = layerProject(target);
      const x = box.x + box.width / 2 + (at.x - sx) * z,
        y = box.y + box.height / 2 + (at.y - sy) * z;
      if (isMobile) await page.touchscreen.tap(x, y);
      else await page.mouse.click(x, y);
    }
    const report: { heading: string; frames: string[] }[] = [];
    for (const [heading, target, prefix] of route) {
      // Do not tap through the tail of the prior camera easing.
      await canvas.evaluate(
        (element) =>
          new Promise<void>((resolve) => {
            const el = element as HTMLCanvasElement;
            let stable = 0,
              last = "";
            const sample = () => {
              const frame = [
                el.dataset.cameraX,
                el.dataset.cameraY,
                el.dataset.cameraZoom,
              ].join(",");
              stable = frame === last ? stable + 1 : 0;
              last = frame;
              if (stable >= 7) resolve();
              else requestAnimationFrame(sample);
            };
            requestAnimationFrame(sample);
          }),
      );
      const monitor = await canvas.evaluateHandle((element) => {
        const el = element as HTMLCanvasElement;
        const samples = new Set<string>();
        const observer = new MutationObserver(() => {
          if (
            el.dataset.playerPose &&
            el.dataset.facing &&
            el.dataset.playerPose !== "idle"
          )
            samples.add(el.dataset.facing + "/" + el.dataset.playerPose);
        });
        observer.observe(el, {
          attributes: true,
          attributeFilter: ["data-player-pose", "data-facing"],
        });
        return { samples, observer };
      });
      await tap(target);
      await expect(canvas).toHaveAttribute("data-facing", heading);
      await expect
        .poll(() =>
          page.evaluate(
            ({ target, key }) => {
              const p = JSON.parse(
                localStorage.getItem(key) ?? "null",
              )?.position;
              return p ? Math.hypot(p.x - target.x, p.y - target.y) : 100;
            },
            { target, key },
          ),
        )
        .toBeLessThan(0.12);
      await expect(canvas).toHaveAttribute("data-player-pose", "idle");
      const frames = await monitor.evaluate(({ samples, observer }) => {
        observer.disconnect();
        return [...samples];
      });
      const expected =
        prefix ?? new RegExp(`^${frontRow + (heading === "back" ? 1 : 0)}:`);
      const correct = frames
        .filter((s) => s.startsWith(heading + "/"))
        .map((s) => s.slice(heading.length + 1))
        .filter((s) => expected.test(s));
      expect(correct.length, heading).toBeGreaterThanOrEqual(3);
      report.push({ heading, frames: correct });
      await monitor.dispose();
    }
    if (process.env.LINGOTRIP_GAIT_EVIDENCE === "1")
      console.log(
        JSON.stringify({
          avatar,
          viewport: isMobile ? "375" : "desktop",
          report,
        }),
      );
  });
}
