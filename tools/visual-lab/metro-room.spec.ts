import { expect, test } from "@playwright/test";
import { canStand, project, type Point } from "../../packages/core/world.ts";
import {
  fareGate,
  kiosk,
  metroRoom,
  platformInspection,
} from "./metro-room.ts";
import { roomGeometry } from "./rooms.ts";

test("opt-in metro opens only in the Lab and routes around a closed gate", async ({
  page,
  isMobile,
}, info) => {
  const external: string[] = [];
  const metroRequests: string[] = [];
  page.on("request", (r) => {
    if (
      r.url().startsWith("http") &&
      !r.url().startsWith("http://127.0.0.1:4319/")
    )
      external.push(r.url());
    if (/\/assets\/metro-/u.test(r.url())) metroRequests.push(r.url());
  });
  await page.goto("/");
  const host = page.locator("#world");
  await expect(host).toHaveAttribute("data-room", "street");
  await expect(page.locator("#room option[value=metro]")).toHaveCount(0);
  expect(metroRequests).toEqual([]);
  await page.goto("/?metro-study=1");
  await expect(host).toHaveAttribute("data-room", "metro");
  await expect(host).toHaveAttribute("data-floorplan", "metro-station-art-v1");
  await expect(host).toHaveAttribute("data-ready", "true");
  await expect(host).toHaveAttribute(
    "data-rendered-assets",
    /metro-platform-edge.*metro-ticket-kiosk.*metro-transit-gate.*metro-wayfinding-post/u,
  );
  const status = page.getByRole("status");
  const canvas = host.locator("canvas");
  const parse = (value: string) => {
    const [x, y] = value.split(",").map(Number);
    return { x, y };
  };
  async function tap(point: Point, z: number) {
    await canvas.scrollIntoViewIfNeeded();
    const box = (await canvas.boundingBox())!;
    const center = parse((await host.getAttribute("data-camera"))!);
    const zoom = Number(await host.getAttribute("data-camera-zoom"));
    const p = project(point);
    const x = box.x + box.width / 2 + (p.x - center.x) * zoom;
    const y = box.y + box.height / 2 + (p.y - z - center.y) * zoom;
    if (isMobile) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
  }
  await page.screenshot({ path: info.outputPath("metro-arrival.png") });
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
  await tap(kiosk.visualAnchor!, kiosk.height * 0.62);
  await expect(status).toContainText("đứng cạnh máy bán vé");
  await tap(fareGate.visualAnchor!, fareGate.height * 0.48);
  await expect(status).toContainText("đứng cạnh cổng soát vé đang đóng");
  const result = await trace.evaluate(({ path, observer }) => {
    observer.disconnect();
    return path;
  });
  await trace.dispose();
  const world = roomGeometry(metroRoom);
  expect(result.length).toBeGreaterThan(8);
  expect(result.every((p) => canStand(world, parse(p)))).toBe(true);
  const { left, right, top, bottom } = fareGate.footprint;
  expect(
    result
      .map(parse)
      .some((p) => p.y > top && p.y < bottom && (p.x < left || p.x > right)),
  ).toBe(true);
  const frame = platformInspection.interactionFrame!.footprint;
  await tap({ x: 6, y: (frame.top + frame.bottom) / 2 }, 0.6);
  await expect(status).toContainText("đứng cạnh dải gờ nổi ở mép sân ga");
  const viewed = await host.getAttribute("data-position");
  await tap({ x: 2.65, y: 6.85 }, 0);
  await expect(status).toContainText("Vị trí này không có chỗ đứng");
  await expect(host).toHaveAttribute("data-position", viewed!);
  await page.screenshot({ path: info.outputPath("metro-platform.png") });
  expect(metroRequests.length).toBe(4);
  expect(external).toEqual([]);
  expect(
    await page.evaluate(() => [localStorage.length, sessionStorage.length]),
  ).toEqual([0, 0]);
});
