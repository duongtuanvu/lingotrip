import { enterBeijingFromHome } from "./helpers/enter-public-world.ts";
import { expect, test, type Page } from "@playwright/test";
import { airportArrivals } from "../../apps/web/src/airport-arrivals.ts";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { worldById } from "../../packages/core/content.ts";
import { orbitWorld3d, pickWorld3d } from "./helpers/world3d-input.ts";
import { fresh } from "../../packages/core/profile.ts";

// Linux WebKit's software renderer can need longer to finish the same path.
const navigationTimeout = () =>
  test.info().project.use.browserName === "webkit" ? 15_000 : 5_000;

async function openAirport(page: Page, isMobile: boolean, query = "/") {
  const base = worldById.get("pek-arrivals")!;
  const world = airportArrivals(base);
  const seed = fresh("pek-arrivals");
  seed.settings.reducedMotion = true;
  await page.addInitScript((profile) => {
    if (!localStorage.getItem("lingotrip:profile:v1"))
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(profile));
  }, seed);
  // These historical projections apply only to the explicitly supported classic view.
  const separator = query.includes("?") ? "&" : "?";
  await page.goto(query + separator + "mode=travel&view=classic");
  const stage = page.getByRole("region", { name: "Thế giới trò chơi" });
  const canvas = stage.locator("canvas");
  const center = async (axis: string) =>
    Number(await canvas.getAttribute("data-camera-" + axis));
  const byId = (id: string) => world.entities.find((e) => e.id === id)!;
  const shot = async (name: string) => {
    const dir = process.env.LINGOTRIP_AIRPORT_EVIDENCE;
    if (dir)
      await page.screenshot({
        path: `${dir}/${isMobile ? "375" : "desktop"}-${name}.jpg`,
        type: "jpeg",
        quality: 82,
      });
  };
  const tap = async (p: { x: number; y: number }) => {
    const b = (await canvas.boundingBox())!;
    const z = await center("zoom");
    const x = b.x + b.width / 2 + (p.x - (await center("x"))) * z;
    const y = b.y + b.height / 2 + (p.y - (await center("y"))) * z;
    expect(x).toBeGreaterThan(b.x);
    expect(x).toBeLessThan(b.x + b.width);
    expect(y).toBeGreaterThan(b.y);
    expect(y).toBeLessThan(b.y + b.height);
    if (isMobile) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
  };
  const walk = async (p: { x: number; y: number }) => {
    await tap(layerProject(p));
    await expect
      .poll(
        async () => {
          const [x, y] = (await stage.getAttribute("data-position"))!
            .split(",")
            .map(Number);
          return Math.hypot(p.x - x, p.y - y);
        },
        { timeout: navigationTimeout() },
      )
      .toBeLessThan(0.23);
  };
  await expect(stage).toHaveAttribute("data-world", base.id);
  await expect(canvas).toHaveAttribute(
    "data-renderer",
    query.includes("airport=legacy") ? "perspective" : "layered",
  );
  return { stage, canvas, shot, walk, tap, byId };
}
test("layered PEK preserves the baggage lesson and Airport Express hop", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(55_000);
  const { stage, canvas, shot, walk, tap, byId } = await openAirport(
    page,
    isMobile,
  );

  await expect(canvas).toHaveAttribute("data-market-actor-feet", /^[12]$/);
  await walk({ x: 8.04, y: 5.35 });
  await shot("concourse");

  const reclaim = layerProject(byId("bags-info"));
  await tap({ x: reclaim.x, y: reclaim.y - 44 });
  await expect(
    page.getByRole("dialog", { name: "Biển nhận hành lý", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Đóng", exact: true }).click();
  await walk({ x: 8.04, y: 7.55 });
  await walk({ x: 6.54, y: 9.66 });
  const express = layerProject(byId("express-gate"));
  await shot("express");
  await tap({ x: express.x + 35, y: express.y - 18 });
  await expect(stage).toHaveAttribute("data-world", "dongzhimen", {
    timeout: navigationTimeout(),
  });
});
test("the taxi doorway leads to Dongcheng and preserves the destination on reload", async ({
  page,
  isMobile,
}) => {
  const { stage, walk, tap, byId, shot } = await openAirport(page, isMobile);
  await walk({ x: 9.25, y: 9.75 });
  await shot("taxi");
  const taxi = layerProject(byId("taxi"));
  await tap({ x: taxi.x + 35, y: taxi.y - 18 });
  await expect(stage).toHaveAttribute("data-world", "dongcheng", {
    timeout: navigationTimeout(),
  });
  await page.reload();
  await expect(stage).toHaveAttribute("data-world", "dongcheng");
});

test("explicit legacy mode retains the perspective airport", async ({
  page,
  isMobile,
}) => {
  await openAirport(page, isMobile, "/?airport=legacy");
});

test("the earlier layered airport URL remains supported", async ({
  page,
  isMobile,
}) => {
  await openAirport(page, isMobile, "/?airport=layered");
});

test("new guests can tap Lý Mai in the default airport before taking the baggage lesson", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(90_000);
  await enterBeijingFromHome(page);
  await page
    .getByRole("button", { name: "Chơi chế độ Du lịch", exact: true })
    .click();
  const stage = page.getByRole("region", { name: "Thế giới trò chơi" });
  const canvas = stage.locator("canvas");
  await expect(canvas).toHaveAttribute("data-world3d", "pek-arrivals", {
    timeout: 30_000,
  });
  await canvas.scrollIntoViewIfNeeded();
  const start = await stage.getAttribute("data-position");
  await orbitWorld3d(page, canvas, 45, isMobile);
  await orbitWorld3d(page, canvas, -45, isMobile);
  await expect(stage).toHaveAttribute("data-position", start!);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await pickWorld3d(page, canvas, "mei", isMobile);
  const dialog = page.getByRole("dialog", { name: "Lý Mai", exact: true });
  await expect(dialog).toBeVisible({ timeout: 20_000 });
  await expect(dialog).toContainText("Nhân viên sân bay");
  await page.getByRole("button", { name: "Tiếp tục chuyến đi" }).click();
  await pickWorld3d(page, canvas, "bags-info", isMobile);
  await expect(
    page.getByRole("dialog", { name: "Biển nhận hành lý", exact: true }),
  ).toBeVisible({ timeout: 20_000 });
});
