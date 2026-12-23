import { expect, test, type Page } from "@playwright/test";
import { worldById } from "../../packages/core/content.ts";
import { fresh } from "../../packages/core/profile.ts";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { stationPlatform } from "../../apps/web/src/station-platform.ts";
import {
  stationTrainBoardArt,
  stationTrainIds,
  stationTrainVestibule,
} from "../../apps/web/src/station-train-vestibule.ts";

const base = worldById.get("dongzhimen")!,
  layout = stationPlatform(base);
const stationPoint = (id: string) => layout.entities.find((e) => e.id === id)!;
async function scene(page: Page) {
  return page.getByRole("region", { name: "Thế giới trò chơi" });
}
async function seed(page: Page, position: { x: number; y: number }) {
  const profile = { ...fresh("dongzhimen"), position, name: "An Nhiên" };
  profile.settings.reducedMotion = true;
  await page.addInitScript((p) => {
    if (!localStorage.getItem("lingotrip:profile:v1"))
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(p));
  }, profile);
}
async function tap(
  page: Page,
  mobile: boolean,
  p: { x: number; y: number },
  raise = 0,
) {
  const canvas = (await scene(page)).locator("canvas"),
    bounds = (await canvas.boundingBox())!;
  const at = layerProject(p);
  const z = Number(await canvas.getAttribute("data-camera-zoom"));
  const x =
    bounds.x +
    bounds.width / 2 +
    (at.x - Number(await canvas.getAttribute("data-camera-x"))) * z;
  const y =
    bounds.y +
    bounds.height / 2 +
    (at.y - raise - Number(await canvas.getAttribute("data-camera-y"))) * z;
  expect(x).toBeGreaterThan(bounds.x);
  expect(x).toBeLessThan(bounds.x + bounds.width);
  expect(y).toBeGreaterThan(bounds.y);
  expect(y).toBeLessThan(bounds.y + bounds.height);
  if (mobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}
async function walk(page: Page, mobile: boolean, p: { x: number; y: number }) {
  await tap(page, mobile, p);
  await expect
    .poll(
      async () => {
        const [x, y] = (await (
          await scene(page)
        ).getAttribute("data-position"))!
          .split(",")
          .map(Number);
        return Math.hypot(x - p.x, y - p.y);
      },
      { timeout: 8000 },
    )
    .toBeLessThan(0.18);
}
async function close(page: Page) {
  await page.getByRole("button", { name: "Đóng", exact: true }).click();
}

test("cartoon station keeps kiosk and airport exit tappable and preserves both fallbacks", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(48_000);
  await seed(page, { x: 3.4, y: 6.35 });
  const stage = await scene(page),
    canvas = stage.locator("canvas");
  await page.goto(
    "/?mode=travel&view=classic&station=legacy&stationArt=cartoon",
  );
  await expect(canvas).toHaveAttribute("data-renderer", "perspective");
  await expect(canvas).not.toHaveAttribute("data-station-art", "cartoon");
  await page.goto(
    "/?mode=travel&view=classic&visual-style=cartoon&stationArt=original",
  );
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await expect(canvas).not.toHaveAttribute("data-station-art", "cartoon");
  await page.goto("/?mode=travel&view=classic&visual-style=cartoon");
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await expect(canvas).toHaveAttribute("data-station-art", "cartoon");
  await tap(page, isMobile, stationPoint("ticket-machine"), 28);
  await expect(
    page.getByRole("dialog", { name: "Máy bán vé", exact: true }),
  ).toBeVisible();
  await close(page);
  await walk(page, isMobile, { x: 2.6, y: 7 });
  await tap(page, isMobile, stationPoint("back-airport"), 66);
  await expect(stage).toHaveAttribute("data-world", "pek-arrivals");
  await expect(canvas).not.toHaveAttribute("data-station-art", "cartoon");
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
});

test("cartoon station preserves the correct save offline and connects to the city street", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(48_000);
  await seed(page, { x: 7.5, y: 4.45 });
  await page.goto("/?mode=travel&view=classic&visual-style=cartoon");
  const stage = await scene(page),
    canvas = stage.locator("canvas");
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await expect(stage).toHaveAttribute("data-position", "7.50,4.45");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await expect
    .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller))
    .toBe(true);
  await page.context().setOffline(true);
  await page.reload();
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await expect(canvas).toHaveAttribute("data-station-art", "cartoon");
  await expect(stage).toHaveAttribute("data-position", "7.50,4.45");
  await expect(
    page.getByRole("button", { name: "Hồ sơ lữ khách" }),
  ).toContainText("An Nhiên");
  await page.context().setOffline(false);
  const out = process.env.LINGOTRIP_STATION_EVIDENCE;
  if (out)
    await page.screenshot({
      path: `${out}/${isMobile ? "375" : "desktop"}-station-cartoon.jpg`,
      type: "jpeg",
      quality: 77,
    });
  for (const p of [
    { x: 10.2, y: 5.6 },
    { x: 12.35, y: 7.45 },
  ])
    await walk(page, isMobile, p);
  await tap(page, isMobile, stationPoint("east-street"), 66);
  await expect(stage).toHaveAttribute("data-world", "dongcheng");
  await expect(canvas).not.toHaveAttribute("data-station-art", "cartoon");
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await expect(stage).toHaveAttribute("data-position", "4.03,5.35");
});

test("cartoon platform can board the original cabin and preserves the return position", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(45_000);
  await seed(page, { x: 8.19, y: 4.45 });
  await page.goto(
    "/?mode=travel&view=classic&trainArt=original&map-actions=off",
  );
  const stage = await scene(page),
    canvas = stage.locator("canvas");
  await expect(canvas).toHaveAttribute("data-station-art", "cartoon");
  await expect(canvas).toHaveAttribute("data-camera-zoom", /\d/);
  const jamb = (p: { x: number; y: number }) => ({
    x: p.x + 0.5,
    y: p.y + 0.11,
  });
  await tap(page, isMobile, jamb(stationTrainBoardArt), 33);
  await expect(stage).toHaveAttribute("data-world", stationTrainIds.room);
  await expect(canvas).toHaveAttribute("data-scene", stationTrainIds.room);
  await expect(canvas).not.toHaveAttribute("data-station-art", "cartoon");
  const cabin = stationTrainVestibule(worldById.get(stationTrainIds.room)!);
  await tap(
    page,
    isMobile,
    jamb(cabin.entities.find(({ id }) => id === stationTrainIds.exit)!),
    33,
  );
  await expect(stage).toHaveAttribute("data-world", stationTrainIds.platform);
  await expect(stage).toHaveAttribute("data-position", "8.19,4.45");
  await expect(canvas).toHaveAttribute("data-station-art", "cartoon");
});
