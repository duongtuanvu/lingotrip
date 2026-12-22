import { expect, test, type Page } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { spatialInteriorMarkerTransform } from "../../apps/web/src/spatial-interior-minimap.ts";
import { fresh } from "../../packages/core/profile.ts";
import type { Point } from "../../packages/core/world.ts";

test.use({ serviceWorkers: "block" });

const fixtures = [
  {
    world: "hotel",
    start: { x: 4.55, y: 9.25 },
    end: { x: 4.55, y: 6.85 },
    viewBox: "0 0 12 11",
    footprint: "counter",
    portal: "to-guest-room",
    floors: 2,
    legacy: "/?hotel=legacy",
  },
  {
    world: "hotel-guest-room",
    start: { x: 4.8, y: 7.45 },
    end: { x: 4.8, y: 4.65 },
    viewBox: "0 0 10 9",
    footprint: "guest-room-bed",
    portal: "leave-guest-room",
    floors: 2,
  },
  {
    world: "dongzhimen",
    start: { x: 7.5, y: 4.45 },
    end: { x: 10.2, y: 5.6 },
    viewBox: "0 0 16 11",
    footprint: "card-gate",
    portal: "station-train-board",
    floors: 1,
    legacy: "/?station=legacy",
  },
  {
    world: "dongzhimen-train-vestibule",
    start: { x: 3.5, y: 4.42 },
    end: { x: 3.5, y: 3.58 },
    viewBox: "0 0 7 6",
    footprint: "station-train-gate",
    portal: "station-train-exit",
    floors: 1,
  },
];

async function walkInWorld(page: Page, isMobile: boolean, destination: Point) {
  const canvas = page
    .getByRole("region", { name: "Thế giới trò chơi" })
    .locator("canvas");
  await expect(canvas).toHaveAttribute("data-camera-zoom", /\d/u);
  const [cx, cy, zoom] = await canvas.evaluate((el) => [
    Number(el.dataset.cameraX),
    Number(el.dataset.cameraY),
    Number(el.dataset.cameraZoom),
  ]);
  const frame = (await canvas.boundingBox())!;
  const at = layerProject(destination);
  const x = frame.x + frame.width / 2 + (at.x - cx) * zoom;
  const y = frame.y + frame.height / 2 + (at.y - cy) * zoom;
  expect(
    await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.tagName,
      { x, y },
    ),
  ).toBe("CANVAS");
  if (isMobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

for (const fixture of fixtures) {
  test(
    fixture.world +
      " minimap maps real floor, follows physical movement and keeps journey map accessible",
    async ({ page, isMobile }, info) => {
      const profile = fresh(fixture.world);
      profile.position = fixture.start;
      profile.settings.reducedMotion = true;
      await page.addInitScript((p) => {
        if (!localStorage.getItem("lingotrip:profile:v1"))
          localStorage.setItem("lingotrip:profile:v1", JSON.stringify(p));
      }, profile);
      await page.goto("/?mode=travel");
      const stage = page.getByRole("region", { name: "Thế giới trò chơi" });
      const canvas = stage.locator("canvas");
      await expect(canvas).toHaveAttribute("data-scene", fixture.world);
      await expect(canvas).toHaveAttribute("data-renderer", "layered");
      const button = page.getByRole("button", {
        name: "Bản đồ hành trình",
        exact: true,
      });
      const map = button.locator("[data-spatial-interior-minimap]");
      const player = map.locator("[data-spatial-interior-player]");
      await expect(map).toHaveAttribute(
        "data-spatial-interior-minimap",
        fixture.world,
      );
      await expect(map).toHaveAttribute("viewBox", fixture.viewBox);
      await expect(map).toHaveAttribute("aria-hidden", "true");
      await expect(map.locator("[data-spatial-interior-walkable]")).toHaveCount(
        fixture.floors,
      );
      await expect(
        map.locator(`[data-spatial-interior-footprint="${fixture.footprint}"]`),
      ).toBeVisible();
      await expect(
        map.locator(`[data-spatial-interior-portal="${fixture.portal}"]`),
      ).toBeVisible();
      await expect(player).toHaveAttribute(
        "transform",
        spatialInteriorMarkerTransform(fixture.start),
      );
      if (fixture.world === "dongzhimen")
        await expect(
          map.locator("[data-spatial-interior-walkable]"),
        ).toHaveAttribute("y", "3.39");

      await walkInWorld(page, isMobile, fixture.end);
      await expect
        .poll(async () => {
          const transform = await player.getAttribute("transform");
          const point = transform?.match(/^translate\(([-\d.]+) ([-\d.]+)\)$/u);
          return point
            ? Math.hypot(
                Number(point[1]) - fixture.end.x,
                Number(point[2]) - fixture.end.y,
              )
            : 999;
        })
        .toBeLessThan(0.18);
      await expect(canvas).toHaveAttribute("data-player-pose", "idle");
      const evidence = process.env.LINGOTRIP_SPATIAL_MINIMAP_EVIDENCE;
      if (evidence)
        await page.screenshot({
          path: `${evidence}/${info.project.name}-${fixture.world}.jpg`,
          type: "jpeg",
          quality: 78,
        });

      await button.focus();
      await expect(button).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(
        page.getByRole("dialog", { name: "Bản đồ hành trình", exact: true }),
      ).toBeVisible();

      if (fixture.legacy) {
        await page.goto(fixture.legacy);
        await expect(canvas).toHaveAttribute("data-renderer", "perspective");
        await expect(button.locator("svg.mini")).toBeVisible();
        await expect(map).toHaveCount(0);
      }
    },
  );
}
