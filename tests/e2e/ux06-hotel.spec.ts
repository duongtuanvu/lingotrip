import { expect, test } from "@playwright/test";
import {
  hotelThreshold,
  hotelFixtureHeight,
  hotelInterior,
} from "../../apps/web/src/hotel-interior.ts";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import {
  surfaceCamera,
  surfaceProject,
  surfaceScale,
  worldSurface,
} from "../../apps/web/src/world-perspective.ts";
import { worldById } from "../../packages/core/content.ts";
import { fresh } from "../../packages/core/profile.ts";

test("the default lobby is entered through the street door and persists independently", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(55_000);
  const initial = fresh("dongcheng");
  initial.settings.reducedMotion = true;
  initial.position = { x: 11.35, y: 5.62 };
  await page.addInitScript((p) => {
    if (!localStorage.getItem("lingotrip:profile:v1"))
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(p));
  }, initial);
  await page.goto("/?dongcheng=legacy");
  await expect(page.locator("main.app")).toHaveAttribute("data-hud", "modern");
  const scene = page.getByRole("region", { name: "Thế giới trò chơi" });
  const canvas = scene.locator("canvas");
  await expect(canvas).toHaveAttribute("data-renderer", "perspective");
  const tap = async (x: number, y: number) =>
    isMobile ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);
  const view = (await canvas.boundingBox())!;
  const street = worldById.get("dongcheng")!;
  const surface = worldSurface("dongcheng")!;
  const cam = surfaceCamera(
    view.width,
    view.height,
    surface,
    surfaceProject(initial.position, street, surface).x,
  );
  const out = process.env.LINGOTRIP_HOTEL_EVIDENCE;
  if (out)
    await page.screenshot({
      path: `${out}/${isMobile ? "375" : "desktop"}-tower.jpg`,
      type: "jpeg",
      quality: 76,
    });
  const entry = surfaceProject(
    street.entities.find((e) => e.id === "to-hotel")!,
    street,
    surface,
  );
  await tap(
    view.x + view.width / 2 + (entry.x + 11 - cam.x) * cam.zoom,
    view.y +
      view.height / 2 +
      (entry.y - 53 * surfaceScale(entry.y, surface) - cam.y) * cam.zoom,
  );
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await expect(scene).toHaveAttribute("data-world", "hotel");
  await expect(scene).toHaveAttribute("data-position", "4.55,9.25");
  await expect(canvas).toHaveAttribute("data-market-actor-feet", /^[12]$/);
  await page.reload();
  await expect(scene).toHaveAttribute("data-position", "4.55,9.25");
  await expect(canvas).toHaveAttribute("data-market-actor-feet", /^[12]$/);
  if (out)
    await page.screenshot({
      path: `${out}/${isMobile ? "375" : "desktop"}-lobby.jpg`,
      type: "jpeg",
      quality: 76,
    });
  const center = async (name: string) =>
    Number(await canvas.getAttribute("data-camera-" + name));
  const tapProjected = async (point: { x: number; y: number }) => {
    const bounds = (await canvas.boundingBox())!;
    const z = await center("zoom");
    const x = bounds.x + bounds.width / 2 + (point.x - (await center("x"))) * z;
    const y =
      bounds.y + bounds.height / 2 + (point.y - (await center("y"))) * z;
    expect(x).toBeGreaterThan(bounds.x);
    expect(x).toBeLessThan(bounds.x + bounds.width);
    expect(y).toBeGreaterThan(bounds.y);
    expect(y).toBeLessThan(bounds.y + bounds.height);
    await tap(x, y);
  };
  const walkTo = async (spot: { x: number; y: number }) => {
    await tapProjected(layerProject(spot));
    await expect
      .poll(async () => {
        const [x, y] = (await scene.getAttribute("data-position"))!
          .split(",")
          .map(Number);
        return Math.hypot(x - spot.x, y - spot.y);
      })
      .toBeLessThan(0.18);
  };
  // Walk down the empty central aisle rather than relying on the nearby panel.
  await walkTo({ x: 4.55, y: 6.85 });
  if (out)
    await page.screenshot({
      path: `${out}/${isMobile ? "375" : "desktop"}-aisle.jpg`,
      type: "jpeg",
      quality: 78,
    });
  const lobby = hotelInterior(worldById.get("hotel")!);
  const lift = layerProject(
    lobby.entities.find((e) => e.id === "floor-directory")!,
  );
  await tapProjected({ x: lift.x, y: lift.y - 36 });
  await expect(
    page.getByRole("dialog", { name: "Bảng chỉ dẫn các tầng", exact: true }),
  ).toBeVisible();
  if (out)
    await page.screenshot({
      path: `${out}/${isMobile ? "375" : "desktop"}-lift.jpg`,
      type: "jpeg",
      quality: 76,
    });
  await page.getByRole("button", { name: "Đóng", exact: true }).click();
  // At 375px the bell is outside the lift's viewport. Walk toward reception first.
  await walkTo({ x: 3.7, y: 4.0 });
  const bell = layerProject(lobby.entities.find((e) => e.id === "wang")!);
  await tapProjected({ x: bell.x, y: bell.y - hotelFixtureHeight("wang") - 8 });
  await expect(page.getByRole("dialog", { name: "Vương Lệ" })).toBeVisible();
  if (out)
    await page.screenshot({
      path: `${out}/${isMobile ? "375" : "desktop"}-reception.jpg`,
      type: "jpeg",
      quality: 76,
    });
  await page.getByRole("button", { name: "Đóng", exact: true }).click();
  // Return along the aisle first. While fully zoomed in, an on-screen
  // point can still be obscured by the HUD or too far for the current shot.
  await walkTo({ x: 4.55, y: 5.8 });
  await walkTo({ x: 4.55, y: 8.75 });
  const exit = layerProject(hotelThreshold);
  await tapProjected({ x: exit.x + 32, y: exit.y - 7 });
  await expect(scene).toHaveAttribute("data-world", "dongcheng");
  await expect(canvas).toHaveAttribute("data-renderer", "perspective");
  await expect(scene).toHaveAttribute("data-position", "11.35,5.62");
  await page.reload();
  await expect(scene).toHaveAttribute("data-position", "11.35,5.62");
});

test("layered-only hotel save survives an offline reload, with a legacy fallback", async ({
  page,
}) => {
  const profile = {
    ...fresh("hotel"),
    name: "An Nhiên",
    journey: { wallet: 321, passport: true as const, bag: true as const },
    position: { x: 6.1, y: 5.55 },
    interactions: ["wang", "lobby-seats"],
  };
  await page.addInitScript((p) => {
    if (!localStorage.getItem("lingotrip:profile:v1"))
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(p));
  }, profile);
  await page.goto("/?mode=travel");
  const stage = page.getByRole("region", { name: "Thế giới trò chơi" });
  const canvas = stage.locator("canvas");
  const savedName = page.getByRole("button", { name: "Hồ sơ lữ khách" });
  await expect(stage).toHaveAttribute("data-position", "6.10,5.55");
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await expect(savedName).toContainText("An Nhiên");
  await expect(
    page.getByRole("button", { name: "Túi đồ và hộ chiếu" }),
  ).toContainText("321 CNY");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  // A reload takes control once the installed worker is active.
  await page.reload();
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await expect
    .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller))
    .toBe(true);
  await page.context().setOffline(true);
  await page.reload();
  await expect(stage).toHaveAttribute("data-position", "6.10,5.55");
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await expect(savedName).toContainText("An Nhiên");
  await page.getByRole("button", { name: "Nhật ký", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText("2 cuộc gặp");
  await page.getByRole("button", { name: "Đóng", exact: true }).click();
  await page.context().setOffline(false);
  await page.goto("/?hotel=legacy");
  await expect(stage).toHaveAttribute("data-world", "hotel");
  await expect(canvas).toHaveAttribute("data-renderer", "perspective");
  await expect(savedName).toContainText("An Nhiên");
});
