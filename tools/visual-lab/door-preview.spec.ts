import { expect, test } from "@playwright/test";
import { project } from "../../packages/core/world.ts";

import { selectHUDOption } from "./hud-test-controls.ts";

for (const mode of ["no-preference", "reduce"] as const) {
  test(`actual apartment door reaches street; hinge animation mode ${mode}`, async ({
    page,
    isMobile,
  }) => {
    await page.emulateMedia({ reducedMotion: mode });
    await page.goto("/");
    await selectHUDOption(page, "#style", "premium");
    await selectHUDOption(page, "#room", "apartment");
    const host = page.locator("#world");
    await expect(host).toHaveAttribute("data-room", "apartment");
    await expect(host).toHaveAttribute("data-door-frame", "0");
    await page.evaluate(async () => {
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      );
      const host = document.querySelector<HTMLElement>("#world")!;
      const frames: string[] = [];
      (window as Window & { doorFrameEvidence?: string[] }).doorFrameEvidence =
        frames;
      const watch = new MutationObserver(() => {
        const frame = host.dataset.doorFrame;
        if (frame !== undefined) frames.push(frame);
      });
      watch.observe(host, {
        attributes: true,
        attributeFilter: ["data-door-frame"],
      });
    });

    const canvas = await host.locator("canvas").boundingBox();
    if (!canvas) throw new Error("canvas missing");
    const pose = project({ x: 6.2, y: 0.12 });
    const camera = (await host.getAttribute("data-camera"))!
      .split(",")
      .map(Number);
    const zoom = Number(await host.getAttribute("data-camera-zoom"));
    const x = canvas.x + canvas.width / 2 + (pose.x - camera[0]) * zoom;
    const y = canvas.y + canvas.height / 2 + (pose.y - 41 - camera[1]) * zoom;
    if (isMobile) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
    await expect(host).toHaveAttribute("data-room", "street");
    await expect(host).toHaveAttribute("data-position", "7.250,5.250");
    const frames = await page.evaluate(
      () =>
        (window as Window & { doorFrameEvidence?: string[] })
          .doorFrameEvidence ?? [],
    );
    if (mode === "no-preference")
      expect([...new Set(frames)]).toEqual(["0", "1", "2", "3", "4", "5"]);
    else expect(frames).toEqual([]);
  });
}
