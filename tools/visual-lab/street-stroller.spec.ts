import { expect, test } from "@playwright/test";
import { canStand } from "../../packages/core/world.ts";
import { selectHUDOption } from "./hud-test-controls.ts";
import { roomGeometry, rooms } from "./rooms.ts";

test("street pedestrian walks in both actual directions and pauses without changing the player", async ({
  page,
}, info) => {
  await page.goto("/");
  const world = page.locator("#world");
  await expect(world).toHaveAttribute("data-ready", "true");
  const player = await world.getAttribute("data-position");
  const frames = await world.evaluateHandle((e) => {
    const observations: { at: string; frame: string }[] = [];
    const observer = new MutationObserver(() => {
      const at = e.getAttribute("data-street-pedestrian");
      const frame = e.getAttribute("data-street-pedestrian-frame");
      if (at && frame && observations.at(-1)?.at !== at)
        observations.push({ at, frame });
    });
    observer.observe(e, {
      attributeFilter: ["data-street-pedestrian"],
      attributes: true,
    });
    return { observations, observer };
  });
  await expect(world).toHaveAttribute(
    "data-street-pedestrian-frame",
    /^se:[0-5]$/,
  );
  await page.screenshot({
    path: info.outputPath("street-pedestrian-outbound.png"),
  });
  await expect(world).toHaveAttribute(
    "data-street-pedestrian-frame",
    /^nw:[0-5]$/,
  );
  await page.screenshot({
    path: info.outputPath("street-pedestrian-return.png"),
  });
  const track = await frames.evaluate(({ observations, observer }) => {
    observer.disconnect();
    return observations;
  });
  await frames.dispose();
  expect(track.length).toBeGreaterThan(15);
  const geometry = roomGeometry(rooms.street);
  for (const { at } of track) {
    const [x, y] = at.split(",").map(Number);
    expect(canStand(geometry, { x, y })).toBe(true);
  }
  expect(
    new Set(track.filter((p) => p.frame.startsWith("se:")).map((p) => p.frame))
      .size,
  ).toBeGreaterThan(3);
  await selectHUDOption(page, "#street-motion", "off");
  await expect(world).toHaveAttribute("data-street-pedestrian-frame", /:6$/);
  const paused = await world.getAttribute("data-street-pedestrian");
  await page.waitForTimeout(400);
  await expect(world).toHaveAttribute("data-street-pedestrian", paused!);
  await expect(world).toHaveAttribute("data-position", player!);
  await selectHUDOption(page, "#street-motion", "on");
  await expect(world).not.toHaveAttribute("data-street-pedestrian", paused!);
  await selectHUDOption(page, "#room", "store");
  await expect(world).toHaveAttribute("data-room", "store");
  await expect(world).not.toHaveAttribute("data-street-pedestrian");
});

test("reduced motion retains the authentic idle portrait, not a sliding still", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const world = page.locator("#world");
  await expect(world).toHaveAttribute("data-ready", "true");
  await expect(world).toHaveAttribute("data-street-pedestrian-frame", "se:6");
  const at = await world.getAttribute("data-street-pedestrian");
  await page.waitForTimeout(1600);
  await expect(world).toHaveAttribute("data-street-pedestrian-frame", "se:6");
  await expect(world).toHaveAttribute("data-street-pedestrian", at!);
});
