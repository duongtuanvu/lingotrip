import { selectHUDOption } from "./hud-test-controls.ts";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { canStand, project, type Point } from "../../packages/core/world.ts";
import { roomGeometry, rooms } from "./rooms.ts";

test("uses the storefront, detours shelves, reaches the cashier and returns to the same door", async ({
  page,
  isMobile,
  baseURL,
}) => {
  const foreign: string[] = [];
  page.on("request", (request) => {
    const at = request.url();
    if (/^https?:/u.test(at) && new URL(at).origin !== new URL(baseURL!).origin)
      foreign.push(at);
  });
  await page.goto("/");
  const host = page.locator("#world");
  await expect(host).toHaveAttribute("data-ready", "true");
  await selectHUDOption(page, "#style", "premium");
  await expect(host).toHaveAttribute("data-style", "premium");

  const tap = async (point: Point, height = 0) => {
    const canvas = await page.locator("canvas").boundingBox();
    if (!canvas) throw new Error("No interactive canvas");
    const zoom = Number(await host.getAttribute("data-camera-zoom"));
    const [cx, cy] = (await host.getAttribute("data-camera"))!
      .split(",")
      .map(Number);
    const p = project(point);
    const x = canvas.x + canvas.width / 2 + (p.x - cx) * zoom;
    const y = canvas.y + canvas.height / 2 + (p.y - height - cy) * zoom;
    if (isMobile) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
  };
  const position = async () => {
    const [x, y] = (await host.getAttribute("data-position"))!
      .split(",")
      .map(Number);
    return { x, y };
  };

  const evidence = process.env.VISUAL_LAB_STORE_EVIDENCE_DIR;
  const device = isMobile ? "touch-375" : "desktop";
  if (evidence) {
    await mkdir(evidence, { recursive: true });
    await host.screenshot({ path: join(evidence, `${device}-storefront.png`) });
  }

  // The target is the storefront's actual front-face glass, not the
  // overlapped back part of its foundation next to the existing tower.
  await tap({ x: 0.54, y: 1.156 }, 31);
  await expect(host).toHaveAttribute("data-room", "store", { timeout: 9_000 });
  await expect(host).toHaveAttribute(
    "data-floorplan",
    "store-aisle-floorplan-v1",
  );
  await expect(host).toHaveAttribute("data-position", "6.550,1.660");
  await expect(host).toHaveAttribute(
    "data-rendered-assets",
    "adult-player,workplace-warehouse-rack,workplace-parcel-and-coffee-stock,lab-cafe-order-counter,workplace-laptop",
  );
  await expect(page.getByRole("status")).toHaveText(
    "Bạn đã đi qua cửa vào cửa hàng.",
  );
  await expect(page.locator("#art-status")).toContainText("chưa có mua bán");

  // Reach the near side of the freestanding shelf from across the cashier.
  // Keep collecting real path samples so a teleport or a blocked tile is visible.
  await tap({ x: 2.11, y: 3.08 }, 22);
  const path: Point[] = [];
  const world = roomGeometry(rooms.store);
  await expect
    .poll(
      async () => {
        path.push(await position());
        return page.getByRole("status").textContent();
      },
      { timeout: 8_000, intervals: [65, 100, 130] },
    )
    .toContain("đứng cạnh kệ hàng đóng gói");
  expect(path.length).toBeGreaterThan(3);
  expect(path.every((point) => canStand(world, point))).toBe(true);
  const shelf = await position();
  expect(Math.hypot(shelf.x - 2.15, shelf.y - 4.02)).toBeLessThan(0.12);

  await tap({ x: 6.22, y: 2.95 }, 27);
  await expect(page.getByRole("status")).toContainText(
    "đứng cạnh quầy thanh toán",
    { timeout: 8_000 },
  );
  const checkout = await position();
  expect(Math.hypot(checkout.x - 5.62, checkout.y - 4.04)).toBeLessThan(0.12);
  if (evidence) {
    await host.screenshot({ path: join(evidence, `${device}-store.png`) });
  }
  await tap({ x: 6.55, y: 0.12 }, 43);
  await expect(host).toHaveAttribute("data-room", "street", { timeout: 8_000 });
  await expect(host).toHaveAttribute("data-position", "0.680,2.250");
  await expect(page.getByRole("status")).toContainText(
    "Bạn đã đi qua cửa ra vỉa hè từ cửa hàng.",
  );

  // The old café storefront and lobby remain distinct target points.
  await tap({ x: 5.55, y: 1 }, 36);
  await expect(host).toHaveAttribute("data-room", "cafe", { timeout: 8_000 });
  await tap({ x: 7.76, y: 0.16 }, 42);
  await expect(host).toHaveAttribute("data-room", "street");
  await tap({ x: 8.125, y: 0.9 }, 35);
  await expect(host).toHaveAttribute("data-room", "apartment", {
    timeout: 8_000,
  });
  expect(foreign).toEqual([]);
  expect(
    await page.evaluate(async () => ({
      saveKeys: localStorage.length + sessionStorage.length,
      registered: (await navigator.serviceWorker.getRegistrations()).length,
    })),
  ).toEqual({ saveKeys: 0, registered: 0 });
});
