import { selectHUDOption, resetHUDPosition } from "./hud-test-controls.ts";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { canStand, project, type Point } from "../../packages/core/world.ts";
import { previewCamera, roomGeometry, rooms, type RoomId } from "./rooms.ts";

test("keeps collision and position through style and lighting, then uses the actual apartment door", async ({
  page,
  isMobile,
}) => {
  const outside: string[] = [];
  page.on("request", (r) => {
    if (
      /^https?:/u.test(r.url()) &&
      !r.url().startsWith("http://127.0.0.1:4294/")
    )
      outside.push(r.url());
  });
  await page.goto("/");
  const host = page.locator("#world");
  await expect(host).toHaveAttribute("data-ready", "true");
  await expect(host).toHaveAttribute("data-position", "7.250,5.250");
  await expect(page.locator("#art-status")).toContainText(
    "tài nguyên đã đóng gói cục bộ",
  );

  if (!isMobile) {
    await host.focus();
    await page.keyboard.down("ArrowLeft");
    await expect
      .poll(async () => getPosition(page))
      .not.toEqual(rooms.street.spawn);
    await page.keyboard.up("ArrowLeft");
  }
  // Destination lies on the opposite side of the planter. Observe the same
  // authoritative footprint used in the game and move through real input.
  const observed: Point[] = [];
  const across = { x: 2.25, y: 3.75 };
  const tap = async (roomId: RoomId, point: Point, height = 0) => {
    const canvas = await page.locator("canvas").boundingBox();
    if (!canvas) throw new Error("canvas missing");
    const camera = previewCamera(rooms[roomId], canvas.width, canvas.height);
    const plane = project(point);
    const x = canvas.x + canvas.width / 2 + (plane.x - camera.x) * camera.zoom;
    const y =
      canvas.y +
      canvas.height / 2 +
      (plane.y - height - camera.y) * camera.zoom;
    if (isMobile) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
  };
  await tap("street", across);
  await expect
    .poll(
      async () => {
        const p = await getPosition(page);
        observed.push(p);
        return Math.hypot(p.x - across.x, p.y - across.y);
      },
      { timeout: 10_000, intervals: [60, 80, 100] },
    )
    .toBeLessThan(0.09);
  expect(observed.length).toBeGreaterThan(3);
  expect(observed.every((p) => canStand(roomGeometry(rooms.street), p))).toBe(
    true,
  );
  // The asphalt outside the marked crossing is visually present but closed
  // to pedestrians; tapping the markings is a real, reachable exception.
  await tap("street", { x: 4.0, y: 6.85 });
  await expect(page.getByRole("status")).toContainText("không có chỗ đứng");
  await tap("street", { x: 7.75, y: 7.05 });
  await expect
    .poll(
      async () => {
        const p = await getPosition(page);
        return Math.hypot(p.x - 7.75, p.y - 7.05);
      },
      { timeout: 8_000 },
    )
    .toBeLessThan(0.13);
  await expect(host).toHaveAttribute("data-floorplan", "street-sidewalk-v2");
  const stop = await host.getAttribute("data-position");
  await selectHUDOption(page, "#style", "premium");
  await expect(host).toHaveAttribute("data-style", "premium");
  await expect(host).toHaveAttribute(
    "data-rendered-assets",
    "adult-player,trial-modern-tower,trial-street-cafe-frontage,trial-street-planter,trial-street-bicycle-rack,trial-street-glass-lobby",
  );
  await expect(host).toHaveAttribute("data-position", stop!);
  const evidence = process.env.VISUAL_LAB_EVIDENCE_DIR;
  const device = isMobile ? "touch-375" : "desktop";
  if (evidence) {
    await mkdir(evidence, { recursive: true });
    await host.screenshot({ path: join(evidence, `${device}-street.png`) });
  }
  await selectHUDOption(page, "#lighting", "evening");
  await expect(host).toHaveAttribute("data-lighting", "evening");
  await expect(host).toHaveAttribute("data-position", stop!);

  // The café frontage is an actual portal, not a room-picker shortcut.
  await tap("street", { x: 5.55, y: 1.0 }, 36);
  await expect(host).toHaveAttribute("data-room", "cafe", { timeout: 8_000 });
  await expect(host).toHaveAttribute(
    "data-floorplan",
    "cafe-shop-floorplan-v1",
  );
  await expect(host).toHaveAttribute("data-position", "7.750,1.650");
  await expect(host).toHaveAttribute(
    "data-rendered-assets",
    "adult-player,lab-cafe-order-counter,lab-cafe-espresso,lab-cafe-round-table,lab-cafe-chair",
  );
  await expect(page.getByRole("status")).toContainText(
    "Bạn đã đi qua cửa quán cà phê.",
  );
  await expect(page.locator("#art-status")).toContainText("hình vẽ thử nghiệm");
  await selectHUDOption(page, "#lighting", "day");

  const cafe = roomGeometry(rooms.cafe);
  const counterPath: Point[] = [];
  // Approach the counter from across the furniture zone, not across tables.
  await tap("cafe", { x: 2.0, y: 1.99 }, 24);
  await expect
    .poll(
      async () => {
        counterPath.push(await getPosition(page));
        return page.getByRole("status").textContent();
      },
      { timeout: 8_000, intervals: [60, 90, 130] },
    )
    .toContain("đứng cạnh quầy gọi món");
  expect(counterPath.every((p) => canStand(cafe, p))).toBe(true);
  expect(counterPath.length).toBeGreaterThan(2);
  const afterCounter = await getPosition(page);
  expect(Math.hypot(afterCounter.x - 2.75, afterCounter.y - 2.85)).toBeLessThan(
    0.13,
  );

  await tap("cafe", { x: 5.48, y: 2.24 }, 17);
  await expect(page.getByRole("status")).toContainText(
    "đứng cạnh bàn tròn cạnh cửa sổ",
    { timeout: 8_000 },
  );
  if (evidence)
    await host.screenshot({ path: join(evidence, `${device}-cafe.png`) });

  // Return to the café façade's safe landing, not the street default spawn.
  await tap("cafe", { x: 7.76, y: 0.16 }, 42);
  await expect(host).toHaveAttribute("data-room", "street", { timeout: 8_000 });
  await expect(host).toHaveAttribute("data-position", "5.750,2.250");
  await expect(page.getByRole("status")).toContainText(
    "Bạn đã đi qua cửa ra vỉa hè.",
  );
  // The existing residential lobby still goes to the original apartment.
  await tap("street", { x: 8.125, y: 0.9 }, 35);
  await expect(host).toHaveAttribute(
    "data-movement-art",
    /^adult-player-walk-(ne|nw|se|sw)$/,
  );
  await expect(host).toHaveAttribute("data-movement-frame", /^[0-5]$/);
  await expect(host).toHaveAttribute("data-room", "apartment", {
    timeout: 12_000,
  });
  await expect(host).toHaveAttribute("data-position", "5.750,4.750");
  await expect(host).toHaveAttribute(
    "data-rendered-assets",
    "adult-player,trial-apartment-sofa,trial-apartment-coffee-table,trial-apartment-floor-lamp,trial-apartment-door",
  );
  await selectHUDOption(page, "#lighting", "day");
  if (evidence) {
    await host.screenshot({ path: join(evidence, `${device}-apartment.png`) });
    const sample = await page.evaluate(async () => {
      const timestamps: number[] = [];
      await new Promise<void>((resolve) => {
        function step(timestamp: number) {
          timestamps.push(timestamp);
          if (timestamps.length < 31) requestAnimationFrame(step);
          else resolve();
        }
        requestAnimationFrame(step);
      });
      const gaps = timestamps
        .slice(1)
        .map((value, index) => value - timestamps[index])
        .sort((a, b) => a - b);
      return {
        readyMsAfterNavigation:
          performance.getEntriesByName("visual-lab:ready")[0]?.startTime,
        callbackIntervals: gaps.length,
        medianCallbackIntervalMs: gaps[Math.floor(gaps.length / 2)],
        longestCallbackIntervalMs: gaps.at(-1),
      };
    });
    await writeFile(
      join(evidence, `${device}.json`),
      JSON.stringify(sample, null, 2),
    );
  }
  await expect(page.getByRole("status")).toContainText(
    "Bạn đã đi qua cửa sảnh chung cư.",
  );
  await expect(host).toHaveAttribute("data-floorplan", "apartment-cutaway-v2");
  const apartment = roomGeometry(rooms.apartment);
  const roomPath: Point[] = [];
  // Go from the corridor diagonally across the coffee table. The player must
  // route along a clear side path to the sofa rather than cut through the table.
  await tap("apartment", { x: 2.5, y: 0.15 }, 28);
  await expect
    .poll(
      async () => {
        const point = await getPosition(page);
        roomPath.push(point);
        return page.getByRole("status").textContent();
      },
      { timeout: 8_000, intervals: [70, 100, 130] },
    )
    .toContain("đứng cạnh ghế sofa");
  expect(roomPath.length).toBeGreaterThan(2);
  expect(roomPath.every((point) => canStand(apartment, point))).toBe(true);

  // Switch to a technical palette: historical geometry and room coordinate
  // remain unchanged even when raster objects are replaced by vector markers.
  const sofaPosition = await host.getAttribute("data-position");
  await selectHUDOption(page, "#style", "cozy");
  await expect(host).toHaveAttribute("data-style", "cozy");
  await expect(host).toHaveAttribute("data-position", sofaPosition!);
  await expect(host).toHaveAttribute(
    "data-rendered-assets",
    "adult-player,trial-apartment-sofa,trial-apartment-coffee-table,trial-apartment-floor-lamp,trial-apartment-door",
  );
  await selectHUDOption(page, "#style", "premium");
  await expect(host).toHaveAttribute("data-style", "premium");
  // Exit again via the visible apartment door. No menu shortcut used.
  await tap("apartment", { x: 6.2, y: 0.12 }, 41);
  await expect(host).toHaveAttribute("data-room", "street", { timeout: 8_000 });
  await expect(host).toHaveAttribute("data-position", "7.250,5.250");
  expect(outside).toEqual([]);
  const isolated = await page.evaluate(async () => ({
    storage: [localStorage.length, sessionStorage.length],
    serviceWorkers: (await navigator.serviceWorker.getRegistrations()).length,
    overflow: document.documentElement.scrollWidth > innerWidth,
  }));
  expect(isolated).toEqual({
    storage: [0, 0],
    serviceWorkers: 0,
    overflow: false,
  });
});

async function getPosition(page: Page) {
  const data = await page.locator("#world").getAttribute("data-position");
  if (!data) throw new Error("No coordinates");
  const [x, y] = data.split(",").map(Number);
  return { x, y };
}

test("moves using each directed atlas and idles without a walking frame", async ({
  page,
  isMobile,
}) => {
  await page.goto("/");
  const host = page.locator("#world");
  await selectHUDOption(page, "#style", "premium");
  await selectHUDOption(page, "#room", "apartment");
  await expect(host).toHaveAttribute("data-ready", "true");
  for (const [direction, point] of [
    ["ne", { x: 5.75, y: 4.0 }],
    ["nw", { x: 5.0, y: 4.75 }],
    ["se", { x: 6.55, y: 4.75 }],
    ["sw", { x: 5.75, y: 5.55 }],
  ] as const) {
    await resetHUDPosition(page);
    await expect(host).toHaveAttribute("data-ready", "true");
    await expect(host).toHaveAttribute("data-position", "5.750,4.750");
    const surface = host.locator("canvas");
    await surface.scrollIntoViewIfNeeded();
    // Phaser applies the active camera's input transform during rendering.
    await surface.evaluate(
      () =>
        new Promise<void>((resolve) => {
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
        }),
    );
    const canvas = await surface.boundingBox();
    if (!canvas) throw new Error("canvas missing");
    const [cx, cy] = (await host.getAttribute("data-camera"))!
      .split(",")
      .map(Number);
    const zoom = Number(await host.getAttribute("data-camera-zoom"));
    const screen = project(point);
    const x = canvas.x + canvas.width / 2 + (screen.x - cx) * zoom;
    const y = canvas.y + canvas.height / 2 + (screen.y - cy) * zoom;
    // Record actual renderer transitions before the short route starts. A
    // browser poll can miss every nonzero frame once the actor is already idle.
    const trace = await host.evaluateHandle((element) => {
      const samples: Array<{ art: string | null; frame: string | null }> = [];
      const observer = new MutationObserver(() =>
        samples.push({
          art: element.getAttribute("data-movement-art"),
          frame: element.getAttribute("data-movement-frame"),
        }),
      );
      observer.observe(element, {
        attributes: true,
        attributeFilter: ["data-movement-art", "data-movement-frame"],
      });
      return { samples, observer };
    });
    try {
      if (isMobile) await page.touchscreen.tap(x, y);
      else await page.mouse.click(x, y);
      await expect
        .poll(async () => {
          const p = await getPosition(page);
          return Math.hypot(p.x - point.x, p.y - point.y);
        })
        .toBeLessThan(0.09);
      await expect(host).not.toHaveAttribute("data-movement-frame", /^[0-5]$/);
      const samples = await trace.evaluate(({ samples }) => samples);
      const art = `adult-player-walk-${direction}`;
      expect(samples).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            art,
            frame: expect.stringMatching(/^[1-5]$/),
          }),
        ]),
      );
    } finally {
      await trace.evaluate(({ observer }) => observer.disconnect());
      await trace.dispose();
    }
  }
});
