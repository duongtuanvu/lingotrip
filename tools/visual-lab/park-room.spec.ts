import { expect, test } from "@playwright/test";
import { canStand, project, type Point } from "../../packages/core/world.ts";
import { bench, lamp, parkRoom, planter, tree } from "./park-room.ts";
import { roomGeometry } from "./rooms.ts";

test("walk the paths around the planted island and use original park prop hit targets", async ({
  page,
  isMobile,
}, info) => {
  const externals: string[] = [];
  const parkRequests: string[] = [];
  page.on("request", (r) => {
    if (
      r.url().startsWith("http") &&
      !r.url().startsWith("http://127.0.0.1:4328/")
    )
      externals.push(r.url());
    if (/\/assets\/park-/u.test(r.url())) parkRequests.push(r.url());
  });
  await page.goto("/");
  const host = page.locator("#world");
  await expect(host).toHaveAttribute("data-room", "street");
  expect(parkRequests).toEqual([]);
  await page.goto("/?park-study=1");
  await expect(host).toHaveAttribute("data-ready", "true");
  await expect(host).toHaveAttribute("data-floorplan", "park-courtyard-art-v1");
  await expect(host).toHaveAttribute(
    "data-rendered-assets",
    /park-slat-bench.*park-courtyard-tree.*park-flowering-planter.*park-path-light/u,
  );
  const canvas = host.locator("canvas");
  const status = page.getByRole("status");
  const parse = (v: string) => {
    const [x, y] = v.split(",").map(Number);
    return { x, y };
  };
  async function tap(at: Point, alt = 0) {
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
  await page.screenshot({ path: info.outputPath("park-arrival.png") });
  const watch = await host.evaluateHandle((el) => {
    const path: string[] = [];
    const observer = new MutationObserver(() => {
      const pos = el.getAttribute("data-position");
      if (pos && pos !== path.at(-1)) path.push(pos);
    });
    observer.observe(el, {
      attributes: true,
      attributeFilter: ["data-position"],
    });
    return { path, observer };
  });
  async function approach(prop: typeof bench, z: number) {
    await tap(prop.visualAnchor!, z);
    await expect(status).toContainText(
      `đứng cạnh ${prop.label.toLocaleLowerCase("vi")}`,
      { timeout: 12_000 },
    );
  }
  await approach(bench, 20);
  await approach(lamp, 63);
  // Route to the visible top path behind the canopy before circling to its front.
  // This point clears the canopy's rendered hit polygon and the planting curb.
  const behind = { x: 3.55, y: 1.55 };
  await tap(behind);
  await expect
    .poll(
      async () => {
        const p = parse((await host.getAttribute("data-position"))!);
        return Math.hypot(p.x - behind.x, p.y - behind.y);
      },
      { timeout: 11_000 },
    )
    .toBeLessThan(0.14);
  await host.focus();
  await page.keyboard.down("ArrowLeft");
  await expect
    .poll(async () => parse((await host.getAttribute("data-position"))!).x)
    .toBeLessThan(3.06);
  await page.keyboard.up("ArrowLeft");
  await page.screenshot({ path: info.outputPath("park-behind-tree.png") });
  await approach(tree, 35);
  await page.screenshot({ path: info.outputPath("park-front-tree.png") });
  await approach(planter, 20);
  const sampled = await watch.evaluate(({ observer, path }) => {
    observer.disconnect();
    return path;
  });
  await watch.dispose();
  const points = sampled.map(parse);
  const geometry = roomGeometry(parkRoom);
  expect(points.length).toBeGreaterThan(12);
  expect(points.every((p) => canStand(geometry, p))).toBe(true);
  expect(
    points.some((p) => p.y > 2.55 && p.y < 5.2 && (p.x < 3.06 || p.x > 6.05)),
  ).toBe(true);
  expect(parkRequests.length).toBe(4);
  expect(externals).toEqual([]);
  expect(
    await page.evaluate(() => [localStorage.length, sessionStorage.length]),
  ).toEqual([0, 0]);
});
