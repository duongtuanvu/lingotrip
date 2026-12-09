import { expect, test, type Page } from "@playwright/test";
import { dongchengStreet } from "../../apps/web/src/dongcheng-street.ts";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { worldById } from "../../packages/core/content.ts";
import { fresh } from "../../packages/core/profile.ts";
import { type Point } from "../../packages/core/world.ts";

const street = dongchengStreet(worldById.get("dongcheng")!);
const stage = (page: Page) =>
  page.getByRole("region", { name: "Thế giới trò chơi" });
async function touch(page: Page, mobile: boolean, p: Point, height = 0) {
  const canvas = stage(page).locator("canvas");
  const rect = (await canvas.boundingBox())!;
  const get = async (prop: string) =>
    Number(await canvas.getAttribute("data-camera-" + prop));
  const z = await get("zoom"),
    projected = layerProject(p);
  const x = rect.x + rect.width / 2 + (projected.x - (await get("x"))) * z;
  const y =
    rect.y + rect.height / 2 + (projected.y - height - (await get("y"))) * z;
  expect(x).toBeGreaterThan(rect.x);
  expect(x).toBeLessThan(rect.x + rect.width);
  expect(y).toBeGreaterThan(rect.y);
  expect(y).toBeLessThan(rect.y + rect.height);
  if (mobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}
async function openStreet(page: Page, point: Point) {
  const p = fresh("dongcheng");
  await page.addInitScript(
    (profile) => {
      if (!localStorage.getItem("lingotrip:profile:v1"))
        localStorage.setItem("lingotrip:profile:v1", JSON.stringify(profile));
    },
    { ...p, position: point, settings: { ...p.settings, reducedMotion: true } },
  );
  await page.goto("/?dongcheng=layered");
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    "layered",
  );
}
test("Dongcheng layered crosswalk connects two real sidewalks", async ({
  page,
  isMobile,
}) => {
  await openStreet(page, { x: 8.7, y: 8.63 });
  await touch(page, isMobile, { x: 8.7, y: 5.3 });
  await expect
    .poll(
      async () => {
        const [x, y] = (await stage(page).getAttribute("data-position"))!
          .split(",")
          .map(Number);
        return Math.hypot(x - 8.7, y - 5.3);
      },
      { timeout: 9000 },
    )
    .toBeLessThan(0.19);
  const out = process.env.LINGOTRIP_DONGCHENG_EVIDENCE;
  if (out)
    await page.screenshot({
      path: out + "/" + (isMobile ? "375" : "desktop") + "-dongcheng.jpg",
      type: "jpeg",
      quality: 84,
    });
});
for (const [id, target, shift, height] of [
  ["to-hotel", "hotel", 1.4, 12],
  ["to-shop", "convenience", 1.14, 12],
  ["back-metro", "dongzhimen", 0.48, 10],
] as const) {
  test(
    "Dongcheng physical doorway opens " + target,
    async ({ page, isMobile }) => {
      await openStreet(page, street.navigation!.approaches[id]);
      const e = street.entities.find((e) => e.id === id)!;
      await touch(page, isMobile, { x: e.x, y: e.y + shift }, height);
      await expect(stage(page)).toHaveAttribute("data-world", target, {
        timeout: 12000,
      });
    },
  );
}
