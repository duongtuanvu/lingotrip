import { expect, test, type Page } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { lifeHome } from "../../packages/core/life-worlds.ts";
import type { Point } from "../../packages/core/world.ts";

const life = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
const sessionKeys = [
  "lingotrip:life:wallet:v1:china",
  "lingotrip:life:clock:v1:china",
  "lingotrip:rpg:inventory:beijing:v1",
];
async function tapAt(page: Page, mobile: boolean, at: Point, lift = 0) {
  const canvas = life(page).locator("canvas");
  await expect(canvas).toHaveAttribute("data-camera-zoom", /\d/);
  await canvas.scrollIntoViewIfNeeded();
  const box = (await canvas.boundingBox())!;
  const point = layerProject(at);
  const dim = async (k: string) =>
    Number(await canvas.getAttribute("data-camera-" + k));
  const zoom = await dim("zoom");
  const x = box.x + box.width / 2 + (point.x - (await dim("x"))) * zoom;
  const y = box.y + box.height / 2 + (point.y - lift - (await dim("y"))) * zoom;
  expect(x).toBeGreaterThan(box.x);
  expect(x).toBeLessThan(box.x + box.width);
  expect(y).toBeGreaterThan(box.y);
  expect(y).toBeLessThan(box.y + box.height);
  if (mobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

test("walk through the Dongcheng apartment door, reload inside and return without paying", async ({
  page,
  isMobile,
}, info) => {
  await page.addInitScript((keys) => {
    const w = "lingotrip:life:walk:v1:china";
    const c = "lingotrip:life:character:v1:china";
    if (!localStorage.getItem(w))
      localStorage.setItem(
        w,
        JSON.stringify({
          version: 1,
          walk: { world: "dongcheng", position: { x: 2.55, y: 4.65 } },
        }),
      );
    if (!localStorage.getItem(c))
      localStorage.setItem(
        c,
        JSON.stringify({
          version: 1,
          revision: 1,
          character: {
            destination: "china",
            name: "An",
            role: "logistics",
            goal: "career",
            beginning: "settling",
            look: "traveler-male",
          },
        }),
      );
    if (!localStorage.getItem(keys[2]))
      localStorage.setItem(keys[2], "travel-unchanged");
  }, sessionKeys);
  await page.goto("/?life=walk&destination=china");
  const canvas = life(page).locator("canvas");
  await expect(canvas).toHaveAttribute("data-scene", "dongcheng");
  const baselines = await page.evaluate(
    (keys) => keys.map((key) => localStorage.getItem(key)),
    sessionKeys,
  );
  await tapAt(page, isMobile, lifeHome.entrance, 32);
  await expect(canvas).toHaveAttribute("data-scene", lifeHome.world);
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await expect(page.getByText(/Lượt xem này không mất phí/)).toBeVisible();
  if (process.env.LINGO_LIFE_EVIDENCE)
    await canvas.screenshot({
      path: `${process.env.LINGO_LIFE_EVIDENCE}/g15-${info.project.name}.png`,
    });
  const destination = { x: 4.6, y: 4.95 };
  await tapAt(page, isMobile, destination);
  let savedPosition = "";
  await expect
    .poll(async () => {
      const result = await page.evaluate(() => {
        const raw = localStorage.getItem("lingotrip:life:walk:v1:china");
        if (!raw) return null;
        const { walk } = JSON.parse(raw);
        const shown = document
          .querySelector('[aria-label="Khu đi thử Life"]')
          ?.getAttribute("data-position");
        return { walk, shown };
      });
      if (!result || result.walk.world !== lifeHome.world) return false;
      const p = result.walk.position as Point;
      if (Math.hypot(p.x - destination.x, p.y - destination.y) > 0.12)
        return false;
      savedPosition = p.x.toFixed(2) + "," + p.y.toFixed(2);
      return result.shown === savedPosition;
    })
    .toBe(true);
  await page.reload();
  await expect(canvas).toHaveAttribute("data-scene", lifeHome.world);
  await expect(life(page)).toHaveAttribute("data-position", savedPosition);
  await tapAt(page, isMobile, { x: 4.5, y: 7.27 }, 33);
  await expect(canvas).toHaveAttribute("data-scene", "dongcheng");
  await expect(life(page)).toHaveAttribute("data-position", "2.55,3.60");
  expect(
    await page.evaluate(
      (keys) => keys.map((key) => localStorage.getItem(key)),
      sessionKeys,
    ),
  ).toEqual(baselines);
});
