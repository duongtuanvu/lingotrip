import { expect, type Page } from "@playwright/test";
import { worldById } from "../../packages/core/content.ts";
import { fresh } from "../../packages/core/profile.ts";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { londonCafeInterior } from "../../apps/web/src/london-cafe-interior.ts";

export const map = londonCafeInterior(worldById.get("london-cafe")!);
export const fixture = (id: string) => map.entities.find((e) => e.id === id)!;
export const stage = (p: Page) =>
  p.getByRole("region", { name: "Thế giới trò chơi" });
export async function tap(
  page: Page,
  mobile: boolean,
  point: { x: number; y: number },
  raise = 0,
  side = 0,
) {
  const canvas = stage(page).locator("canvas"),
    bounds = (await canvas.boundingBox())!;
  const base = layerProject(point),
    get = async (n: string) =>
      Number(await canvas.getAttribute("data-camera-" + n));
  const z = await get("zoom");
  const x =
    bounds.x + bounds.width / 2 + (base.x + side - (await get("x"))) * z;
  const y =
    bounds.y + bounds.height / 2 + (base.y - raise - (await get("y"))) * z;
  expect(x).toBeGreaterThan(bounds.x);
  expect(x).toBeLessThan(bounds.x + bounds.width);
  expect(y).toBeGreaterThan(bounds.y);
  expect(y).toBeLessThan(bounds.y + bounds.height);
  if (mobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}
export async function walk(
  page: Page,
  mobile: boolean,
  p: { x: number; y: number },
) {
  await tap(page, mobile, p);
  await expect
    .poll(
      async () => {
        const [x, y] = (await stage(page).getAttribute("data-position"))!
          .split(",")
          .map(Number);
        return Math.hypot(x - p.x, y - p.y);
      },
      { timeout: 8000 },
    )
    .toBeLessThan(0.18);
}
export const close = (p: Page) =>
  p.getByRole("button", { name: "Đóng", exact: true }).click();
export async function seed(
  page: Page,
  world: string,
  p?: { x: number; y: number },
) {
  const base = fresh(world);
  await page.addInitScript(
    (profile) => {
      if (!localStorage.getItem("lingotrip:experience:v1"))
        localStorage.setItem("lingotrip:experience:v1", "london");
      if (!localStorage.getItem("lingotrip:profile:v1:london"))
        localStorage.setItem(
          "lingotrip:profile:v1:london",
          JSON.stringify(profile),
        );
    },
    {
      ...base,
      position: p ?? base.position,
      settings: { ...base.settings, reducedMotion: true },
    },
  );
}
