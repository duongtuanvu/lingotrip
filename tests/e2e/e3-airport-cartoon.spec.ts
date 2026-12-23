import { expect, test, type Page } from "@playwright/test";
import { airportArrivals } from "../../apps/web/src/airport-arrivals.ts";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { worldById } from "../../packages/core/content.ts";
import { fresh } from "../../packages/core/profile.ts";

// Linux WebKit's software renderer can need longer to finish the same path.
const navigationTimeout = () =>
  test.info().project.use.browserName === "webkit" ? 15_000 : 5_000;

async function openAirport(
  page: Page,
  isMobile: boolean,
  query = "/?mode=travel&view=classic&visual-style=cartoon",
) {
  const base = worldById.get("pek-arrivals")!;
  const world = airportArrivals(base);
  const seed = fresh("pek-arrivals");
  seed.settings.reducedMotion = true;
  await page.addInitScript((profile) => {
    if (!localStorage.getItem("lingotrip:profile:v1"))
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(profile));
  }, seed);
  const assets = new Set<string>();
  page.on("response", (response) => {
    const path = new URL(response.url()).pathname;
    if (response.ok() && path.startsWith("/art/airport-cartoon/"))
      assets.add(path);
  });
  await page.goto(query);
  const stage = page.getByRole("region", { name: "Thế giới trò chơi" });
  const canvas = stage.locator("canvas");
  const center = async (axis: string) =>
    Number(await canvas.getAttribute("data-camera-" + axis));
  const byId = (id: string) => world.entities.find((e) => e.id === id)!;
  const shot = async (name: string) => {
    const dir = process.env.LINGOTRIP_AIRPORT_CARTOON_EVIDENCE;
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
  if (
    query.includes("visual-style=cartoon") &&
    !query.includes("airport=legacy")
  ) {
    await expect(canvas).toHaveAttribute("data-airport-art", "cartoon");
    await expect.poll(() => assets.size).toBe(4);
  } else {
    await expect(canvas).not.toHaveAttribute("data-airport-art", "cartoon");
    expect(assets.size).toBe(0);
  }
  return { stage, canvas, shot, walk, tap, byId };
}
test("Cartoon PEK preserves the baggage lesson and Airport Express hop", async ({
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
  // The portal badge sits in the open doorway. At touch zoom the steel
  // outer frame is not a reliable tap point, but the user-visible badge is.
  await tap({ x: express.x, y: express.y - 29 });
  await expect(stage).toHaveAttribute("data-world", "dongzhimen", {
    timeout: navigationTimeout(),
  });
});
test("Cartoon PEK taxi doorway leads to Dongcheng and preserves the destination on reload", async ({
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

test("legacy airport overrides Cartoon mode", async ({ page, isMobile }) => {
  await openAirport(
    page,
    isMobile,
    "/?mode=travel&view=classic&airport=legacy&visual-style=cartoon",
  );
});

test("the original layered airport is still available in Classic", async ({
  page,
  isMobile,
}) => {
  const { shot } = await openAirport(
    page,
    isMobile,
    "/?mode=travel&view=classic&visual-style=classic",
  );
  await shot("original");
});
