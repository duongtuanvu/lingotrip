import { expect, test } from "@playwright/test";
import {
  hotelThreshold,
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

test("the opt-in lobby is entered through the street door and persists independently", async ({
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
  await page.goto("/?interior=hotel&hud=modern");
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
  // Walk down the empty central aisle rather than relying on the nearby panel.
  const aisle = { x: 4.55, y: 6.85 };
  await tapProjected(layerProject(aisle));
  await expect
    .poll(async () => {
      const [x, y] = (await scene.getAttribute("data-position"))!
        .split(",")
        .map(Number);
      return Math.hypot(x - aisle.x, y - aisle.y);
    })
    .toBeLessThan(0.18);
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
  await page
    .getByRole("button", { name: "Tương tác quanh đây", exact: true })
    .click();
  await page.getByRole("button", { name: "Vương Lệ", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Vương Lệ" })).toBeVisible();
  if (out)
    await page.screenshot({
      path: `${out}/${isMobile ? "375" : "desktop"}-reception.jpg`,
      type: "jpeg",
      quality: 76,
    });
  await page.getByRole("button", { name: "Đóng", exact: true }).click();
  const bounds = (await canvas.boundingBox())!;
  const read = async (key: string) =>
    Number(await canvas.getAttribute("data-camera-" + key));
  const cx = await read("x"),
    cy = await read("y"),
    zoom = await read("zoom");
  const exit = layerProject(hotelThreshold);
  const x = bounds.x + bounds.width / 2 + (exit.x - cx + 32) * zoom;
  const y = bounds.y + bounds.height / 2 + (exit.y - cy - 7) * zoom;
  // The player is beside reception after dialogue: return closer via the walkable floor before clicking the real door.
  if (
    x < bounds.x + 3 ||
    x > bounds.x + bounds.width - 3 ||
    y < bounds.y + 3 ||
    y > bounds.y + bounds.height - 3
  ) {
    await page
      .getByRole("button", { name: "Tương tác quanh đây", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Về phố Đông Thành", exact: true })
      .click();
  } else await tap(x, y);
  await expect(scene).toHaveAttribute("data-world", "dongcheng");
  await expect(canvas).toHaveAttribute("data-renderer", "perspective");
  await expect(scene).toHaveAttribute("data-position", "11.35,5.62");
  await page.reload();
  await expect(scene).toHaveAttribute("data-position", "11.35,5.62");
});
