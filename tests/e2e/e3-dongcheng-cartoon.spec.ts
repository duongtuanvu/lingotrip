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
async function openStreet(
  page: Page,
  point: Point,
  url = "/?mode=travel&view=classic&visual-style=cartoon",
) {
  const p = fresh("dongcheng");
  await page.addInitScript(
    (profile) => {
      if (!localStorage.getItem("lingotrip:profile:v1"))
        localStorage.setItem("lingotrip:profile:v1", JSON.stringify(profile));
    },
    {
      ...p,
      name: "An Nhiên",
      position: point,
      settings: { ...p.settings, reducedMotion: true },
    },
  );
  await page.goto(url);
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    "layered",
  );
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-dongcheng-art",
    "cartoon",
  );
}
test("Dongcheng Cartoon crosswalk connects two real sidewalks", async ({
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
      path:
        out + "/" + (isMobile ? "375" : "desktop") + "-dongcheng-cartoon.jpg",
      type: "jpeg",
      quality: 84,
    });
});
for (const [id, target, shift, height] of [
  ["to-hotel", "hotel", 1.4, 12],
  ["to-shop", "convenience", 1.14, 12],
  ["back-metro", "dongzhimen", 0.48, 10],
  ["to-hutong", "hutong", 0.74, 12],
  ["taxi-to-pek", "pek-arrivals", 0.08, 34],
  ["to-park", "beihai", 0, 31],
] as const) {
  test(
    "Dongcheng Cartoon physical doorway opens " + target,
    async ({ page, isMobile }) => {
      // The tall hotel entrance is farther from its entity center than the
      // old proximity radius. Start away from its anchor to exercise walking.
      await openStreet(
        page,
        id === "to-hotel"
          ? { x: 10.7, y: 5.45 }
          : street.navigation!.approaches[id],
      );
      const e = street.entities.find((e) => e.id === id)!;
      await touch(page, isMobile, { x: e.x, y: e.y + shift }, height);
      await expect(stage(page)).toHaveAttribute("data-world", target, {
        timeout: 12000,
      });
      const back = worldById
        .get(target)!
        .entities.find((e) => e.target === street.id)!;
      await page
        .getByRole("button", { name: "Bản đồ hành trình", exact: true })
        .click();
      await page
        .getByRole("button", { name: back.label!, exact: true })
        .click();
      await expect(stage(page)).toHaveAttribute("data-world", street.id, {
        timeout: 12000,
      });
      await expect(stage(page).locator("canvas")).toHaveAttribute(
        "data-renderer",
        "layered",
      );
      const at = street.navigation!.approaches[id];
      await expect(stage(page)).toHaveAttribute(
        "data-position",
        at.x.toFixed(2) + "," + at.y.toFixed(2),
      );
    },
  );
}

test("Dongcheng Cartoon restores the same save offline and allows both explicit fallbacks", async ({
  page,
  context,
}) => {
  test.setTimeout(48_000);
  await openStreet(
    page,
    { x: 2.5, y: 11.1 },
    "/?mode=travel&view=classic&dongcheng=layered&visual-style=cartoon",
  );
  const canvas = stage(page).locator("canvas");
  const guest = page.getByRole("button", { name: "Hồ sơ lữ khách" });
  await expect(stage(page)).toHaveAttribute("data-position", "2.50,11.10");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.goto(
    "/?mode=travel&view=classic&visual-style=cartoon&dongchengArt=original",
  );
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await expect(canvas).not.toHaveAttribute("data-dongcheng-art", "cartoon");
  await page.goto("/?mode=travel&view=classic&visual-style=cartoon");
  await expect(canvas).toHaveAttribute("data-dongcheng-art", "cartoon");
  await expect
    .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller))
    .toBe(true);
  await context.setOffline(true);
  await page.reload();
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await expect(stage(page)).toHaveAttribute("data-position", "2.50,11.10");
  await expect(guest).toContainText("An Nhiên");
  await context.setOffline(false);
  await page.goto(
    "/?mode=travel&view=classic&visual-style=cartoon&dongcheng=legacy",
  );
  await expect(canvas).toHaveAttribute("data-renderer", "perspective");
  await expect(canvas).not.toHaveAttribute("data-dongcheng-art", "cartoon");
  await expect(stage(page)).toHaveAttribute("data-world", "dongcheng");
  await expect(stage(page)).toHaveAttribute("data-position", "8.30,8.00");
  await expect(guest).toContainText("An Nhiên");
});
