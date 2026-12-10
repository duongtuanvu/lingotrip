import { expect, test } from "@playwright/test";
import { canStand, project, type Point } from "../../packages/core/world.ts";
import {
  diningChair,
  diningTable,
  restaurantRoom,
  servingCounter,
} from "./restaurant-room.ts";
import { roomGeometry } from "./rooms.ts";

test("use original dining table, chair and service counter hit regions without intersecting furniture", async ({
  page,
  isMobile,
}, info) => {
  const assetRequests: string[] = [];
  const externals: string[] = [];
  const origin = new URL(info.project.use.baseURL!).origin;
  page.on("request", (r) => {
    if (r.url().startsWith("http") && new URL(r.url()).origin !== origin)
      externals.push(r.url());
    if (/\/assets\/dining-/u.test(r.url())) assetRequests.push(r.url());
  });
  await page.goto("/");
  const host = page.locator("#world");
  await expect(host).toHaveAttribute("data-room", "street");
  await expect(page.locator("#room option[value=restaurant]")).toHaveCount(0);
  expect(assetRequests).toEqual([]);
  await page.goto("/?restaurant-study=1");
  await expect(host).toHaveAttribute("data-ready", "true");
  await expect(host).toHaveAttribute(
    "data-floorplan",
    "restaurant-dining-art-v1",
  );
  await expect(host).toHaveAttribute(
    "data-rendered-assets",
    /dining-stone-table.*dining-oak-chair-south.*dining-oak-chair-north.*dining-service-counter/u,
  );
  const canvas = host.locator("canvas");
  const status = page.getByRole("status");
  const parse = (v: string) => {
    const [x, y] = v.split(",").map(Number);
    return { x, y };
  };
  async function tap(at: Point, alt: number) {
    await canvas.scrollIntoViewIfNeeded();
    const r = (await canvas.boundingBox())!;
    const c = parse((await host.getAttribute("data-camera"))!);
    const zoom = Number(await host.getAttribute("data-camera-zoom"));
    const p = project(at);
    const x = r.x + r.width / 2 + (p.x - c.x) * zoom;
    const y = r.y + r.height / 2 + (p.y - alt - c.y) * zoom;
    if (isMobile) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
  }
  await page.screenshot({ path: info.outputPath("restaurant-arrival.png") });
  const trace = await host.evaluateHandle((el) => {
    const path: string[] = [];
    const observer = new MutationObserver(() => {
      const value = el.getAttribute("data-position");
      if (value && value !== path.at(-1)) path.push(value);
    });
    observer.observe(el, {
      attributes: true,
      attributeFilter: ["data-position"],
    });
    return { path, observer };
  });
  for (const [prop, z] of [
    [diningTable, 31],
    [diningChair, 24],
    [servingCounter, 43],
  ] as const) {
    await tap(prop.visualAnchor!, z);
    await expect(status).toContainText(
      `đứng cạnh ${prop.label.toLocaleLowerCase("vi")}`,
      { timeout: 10_000 },
    );
    await page.screenshot({ path: info.outputPath(`${prop.id}.png`) });
  }
  const observed = await trace.evaluate(({ path, observer }) => {
    observer.disconnect();
    return path;
  });
  await trace.dispose();
  expect(observed.length).toBeGreaterThan(12);
  expect(
    observed.every((p) => canStand(roomGeometry(restaurantRoom), parse(p))),
  ).toBe(true);
  expect(assetRequests.length).toBe(4);
  expect(externals).toEqual([]);
  expect(
    await page.evaluate(() => [localStorage.length, sessionStorage.length]),
  ).toEqual([0, 0]);
});
