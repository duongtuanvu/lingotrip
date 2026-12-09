import { expect, type Page } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";
import { worldById } from "../../packages/core/content.ts";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { tutorialCourtyard } from "../../apps/web/src/tutorial-courtyard.ts";

export const stage = (page: Page) =>
  page.getByRole("region", { name: "Thế giới trò chơi" });
export const canvas = (page: Page) => stage(page).locator("canvas");
const layout = tutorialCourtyard(worldById.get("courtyard")!);
export const entity = (id: string) => layout.entities.find((p) => p.id === id)!;

export async function seed(page: Page, position: { x: number; y: number }) {
  const profile = { ...fresh("courtyard"), name: "An Nhiên", position };
  profile.settings.reducedMotion = true;
  await page.addInitScript((p) => {
    if (!localStorage.getItem("lingotrip:profile:v1"))
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(p));
  }, profile);
}
export async function tap(
  page: Page,
  mobile: boolean,
  point: { x: number; y: number },
  offset = { x: 0, y: 0 },
) {
  const view = canvas(page);
  await view.scrollIntoViewIfNeeded();
  const b = (await view.boundingBox())!,
    p = layerProject(point);
  const [cx, cy, z] = await Promise.all(
    ["x", "y", "zoom"].map(async (a) =>
      Number(await view.getAttribute("data-camera-" + a)),
    ),
  );
  const x = b.x + b.width / 2 + (p.x + offset.x - cx) * z,
    y = b.y + b.height / 2 + (p.y + offset.y - cy) * z;
  expect(x).toBeGreaterThan(b.x);
  expect(x).toBeLessThan(b.x + b.width);
  expect(y).toBeGreaterThan(b.y);
  expect(y).toBeLessThan(b.y + b.height);
  if (mobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}
export async function capture(page: Page, mobile: boolean, part: string) {
  const dir = process.env.LINGOTRIP_COURTYARD_EVIDENCE;
  if (dir)
    await page.screenshot({
      path: `${dir}/${mobile ? "375" : "desktop"}-courtyard-${part}.jpg`,
      type: "jpeg",
      quality: 80,
    });
}
export async function closeTo(page: Page, point: { x: number; y: number }) {
  await expect
    .poll(
      async () => {
        const [x, y] = (await stage(page).getAttribute("data-position"))!
          .split(",")
          .map(Number);
        return Math.hypot(x - point.x, y - point.y);
      },
      { timeout: 8500 },
    )
    .toBeLessThan(0.16);
}
