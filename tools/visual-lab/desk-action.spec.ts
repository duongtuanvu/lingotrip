import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { project, type Point } from "../../packages/core/world.ts";
import { deskComposition } from "./desk-action.ts";
import { rooms } from "./rooms.ts";

import { selectHUDOption } from "./hud-test-controls.ts";

for (const reduced of [false, true]) {
  test(`runs a reachable calibrated desk action (${reduced ? "reduced motion" : "all seven poses"})`, async ({
    page,
    baseURL,
    isMobile,
  }) => {
    await page.emulateMedia({
      reducedMotion: reduced ? "reduce" : "no-preference",
    });
    const external: string[] = [];
    page.on("request", (request) => {
      if (
        /^https?:/u.test(request.url()) &&
        new URL(request.url()).origin !== new URL(baseURL!).origin
      )
        external.push(request.url());
    });
    await page.goto("/");
    const host = page.locator("#world");
    await selectHUDOption(page, "#style", "premium");
    await expect(host).toHaveAttribute("data-style", "premium");
    await selectHUDOption(page, "#room", "workplace");
    await expect(host).toHaveAttribute(
      "data-floorplan",
      "workplace-logistics-v1",
    );
    await expect(host).toHaveAttribute("data-ready", "true");

    const desk = rooms.workplace.props.find(
      (prop) => prop.workplaceKind === "desk",
    )!;
    const { feet } = deskComposition(desk.visualAnchor!);
    const trace = await host.evaluateHandle((el) => {
      const poses: string[] = [];
      const watcher = new MutationObserver(() => {
        const pose = el.getAttribute("data-desk-pose");
        if (pose !== null && poses.at(-1) !== pose) poses.push(pose);
      });
      watcher.observe(el, {
        attributes: true,
        attributeFilter: ["data-desk-pose"],
      });
      return { poses, watcher };
    });
    const nearby = page.getByRole("button", {
      name: "Quanh đây",
      exact: true,
    });
    await nearby.click();
    const open = page.getByRole("button", { name: /Thử gõ bàn phím/ });
    await expect(open).toBeVisible();
    if (isMobile) await open.tap();
    else {
      await open.focus();
      await open.press("Enter");
    }
    await expect(host).toHaveAttribute(
      "data-desk-action",
      reduced ? "still" : "work",
      { timeout: 9_000 },
    );
    const baseline = `${feet.x.toFixed(3)},${feet.y.toFixed(3)}`;
    await expect(host).toHaveAttribute("data-position", baseline);
    if (reduced) {
      await expect(host).toHaveAttribute("data-desk-pose", "3");
    } else {
      await expect(host).toHaveAttribute("data-desk-action", "idle");
      await expect(host).toHaveAttribute("data-position", baseline);
    }
    const observed = await trace.evaluate(({ watcher, poses }) => {
      watcher.disconnect();
      return poses;
    });
    await trace.dispose();
    expect(observed).toEqual(
      reduced ? ["3"] : ["0", "1", "2", "3", "4", "5", "6", "idle"],
    );

    async function tap(at: Point, z = 0) {
      const canvas = host.locator("canvas");
      await canvas.scrollIntoViewIfNeeded();
      const bounds = await canvas.boundingBox();
      if (!bounds) throw new Error("No canvas");
      const rawZoom = await host.getAttribute("data-camera-zoom");
      const rawCenter = await host.getAttribute("data-camera");
      const zoom = Number(rawZoom);
      const [cx, cy] = rawCenter!.split(",").map(Number);
      const p = project(at);
      const x = bounds.x + bounds.width / 2 + (p.x - cx) * zoom;
      const y = bounds.y + bounds.height / 2 + (p.y - z - cy) * zoom;
      if (isMobile) await page.touchscreen.tap(x, y);
      else await page.mouse.click(x, y);
    }
    await tap(desk.visualAnchor!, 34);
    await expect(host).toHaveAttribute(
      "data-desk-action",
      reduced ? "still" : "work",
    );
    await expect(host).toHaveAttribute("data-position", baseline);
    if (reduced && process.env.VISUAL_LAB_EVIDENCE_DIR) {
      const dir = process.env.VISUAL_LAB_EVIDENCE_DIR;
      await mkdir(dir, { recursive: true });
      await host.screenshot({
        path: join(dir, `${isMobile ? "touch-375" : "desktop"}-desk-pose.png`),
      });
    }
    await tap({ x: 4.5, y: 2.3 });
    await expect(host).not.toHaveAttribute("data-desk-action", /./u);
    await expect(host).not.toHaveAttribute("data-position", baseline);

    await nearby.click();
    await open.click();
    await expect(host).toHaveAttribute(
      "data-desk-action",
      reduced ? "still" : "work",
    );
    await selectHUDOption(page, "#room", "cafe");
    await expect(host).toHaveAttribute("data-room", "cafe");
    await expect(host).not.toHaveAttribute("data-desk-action", /./u);
    await expect(open).toHaveCount(0);
    await selectHUDOption(page, "#room", "workplace");
    await expect(host).toHaveAttribute("data-room", "workplace");
    await expect(host).not.toHaveAttribute("data-desk-action", /./u);
    expect(
      await page.evaluate(async () => [
        localStorage.length,
        sessionStorage.length,
        (await navigator.serviceWorker.getRegistrations()).length,
      ]),
    ).toEqual([0, 0, 0]);
    expect(external).toEqual([]);
  });
}
