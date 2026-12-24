import { expect, test, type Page } from "@playwright/test";
import { hotelGuestRoomLobbyLanding } from "../../apps/web/src/hotel-interior.ts";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { fresh } from "../../packages/core/profile.ts";
import type { Point } from "../../packages/core/world.ts";

const widths = {
  portrait: { width: 768, height: 1024 },
  landscape: { width: 1024, height: 768 },
};
const stage = (page: Page) =>
  page.getByRole("region", { name: "Thế giới trò chơi" });
const canvas = (page: Page) => stage(page).locator("canvas");

async function ready(page: Page, world: string) {
  await expect(stage(page)).toHaveAttribute("data-world", world);
  await expect(canvas(page)).toHaveAttribute("data-scene", world);
  await expect(canvas(page)).toHaveAttribute("data-renderer", "layered");
  await expect(canvas(page)).toHaveAttribute("data-camera-zoom", /\d/u);
}

async function touchWorld(page: Page, target: Point, lift = 0) {
  const game = canvas(page);
  const frame = (await game.boundingBox())!;
  const [cameraX, cameraY, zoom] = await game.evaluate((node) => [
    Number(node.dataset.cameraX),
    Number(node.dataset.cameraY),
    Number(node.dataset.cameraZoom),
  ]);
  const at = layerProject(target);
  const x = frame.x + frame.width / 2 + (at.x - cameraX) * zoom;
  const y = frame.y + frame.height / 2 + (at.y - lift - cameraY) * zoom;
  expect(
    await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.tagName,
      { x, y },
    ),
  ).toBe("CANVAS");
  await page.touchscreen.tap(x, y);
}

const mapControl = (page: Page) =>
  page.getByRole("button", { name: "Bản đồ hành trình", exact: true });

async function assertVisibleWorld(page: Page, world: string) {
  const mini = mapControl(page).locator(
    `[data-spatial-interior-minimap="${world}"]`,
  );
  for (const target of [canvas(page), mini, mapControl(page)]) {
    await expect(target).toBeInViewport({ ratio: 0.98 });
  }
  const viewport = page.viewportSize()!;
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    ),
  ).toBeLessThanOrEqual(1);
  const box = (await canvas(page).boundingBox())!;
  expect(box.width).toBeGreaterThan(viewport.width * 0.5);
  expect(box.height).toBeGreaterThan(viewport.height * 0.35);
  await expect(
    mini.locator("[data-spatial-interior-walkable]").first(),
  ).toBeVisible();
  await expect(mini.locator("[data-spatial-interior-player]")).toBeVisible();
}

test.describe("Emulated touch tablet, Beijing hotel", () => {
  test.skip(({ isMobile }) => isMobile, "Dedicated tablet contexts run once");

  for (const [orientation, viewport] of Object.entries(widths)) {
    test(`${orientation}: real doorway, movement and spatial HUD`, async ({
      browser,
      baseURL,
    }, info) => {
      test.setTimeout(45_000);
      const context = await browser.newContext({
        baseURL,
        viewport,
        hasTouch: true,
        isMobile: true,
        deviceScaleFactor: 1,
        serviceWorkers: "block",
      });
      try {
        const page = await context.newPage();
        const guest = fresh("hotel");
        guest.position = { ...hotelGuestRoomLobbyLanding };
        guest.settings.reducedMotion = true;
        await page.addInitScript((profile) => {
          if (!localStorage.getItem("lingotrip:profile:v1"))
            localStorage.setItem(
              "lingotrip:profile:v1",
              JSON.stringify(profile),
            );
        }, guest);
        await page.goto("/?mode=travel");
        await ready(page, "hotel");
        await assertVisibleWorld(page, "hotel");
        await touchWorld(page, { x: 0.23, y: 0.7 }, 35);
        await ready(page, "hotel-guest-room");
        await expect(stage(page)).toHaveAttribute("data-position", "4.80,7.45");
        await assertVisibleWorld(page, "hotel-guest-room");

        const end = { x: 4.8, y: 4.65 };
        await touchWorld(page, end);
        await expect
          .poll(async () => {
            const [x, y] = (await stage(page).getAttribute("data-position"))!
              .split(",")
              .map(Number);
            return Math.hypot(x - end.x, y - end.y);
          })
          .toBeLessThan(0.18);
        await expect(canvas(page)).toHaveAttribute("data-player-pose", "idle");
        const evidence = process.env.LINGOTRIP_TABLET_EVIDENCE;
        if (evidence)
          await page.screenshot({
            path: `${evidence}/${info.project.name}-${orientation}-hotel.jpg`,
            type: "jpeg",
            quality: 78,
          });

        const position = await stage(page).getAttribute("data-position");
        if (orientation === "portrait") {
          await page.setViewportSize(widths.landscape);
          await assertVisibleWorld(page, "hotel-guest-room");
          await expect(stage(page)).toHaveAttribute("data-position", position!);
          await expect(canvas(page)).toHaveAttribute(
            "data-scene",
            "hotel-guest-room",
          );
        }

        await mapControl(page).focus();
        await expect(mapControl(page)).toBeFocused();
        await page.keyboard.press("Enter");
        await expect(
          page.getByRole("dialog", { name: "Bản đồ hành trình", exact: true }),
        ).toBeVisible();
      } finally {
        await context.close();
      }
    });
  }
});
