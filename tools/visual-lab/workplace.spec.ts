import { selectHUDOption } from "./hud-test-controls.ts";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { canStand, project, type Point } from "../../packages/core/world.ts";
import { previewCamera, roomGeometry, rooms, type RoomId } from "./rooms.ts";

test("enters through the office facade, follows clear logistics aisles and returns to its sidewalk", async ({
  page,
  isMobile,
}) => {
  const unrelated: string[] = [];
  page.on("request", (request) => {
    if (
      /^https?:/u.test(request.url()) &&
      !request.url().startsWith("http://127.0.0.1:4294/")
    )
      unrelated.push(request.url());
  });
  await page.goto("/");
  const host = page.locator("#world");
  await expect(host).toHaveAttribute("data-ready", "true");
  await expect(page.locator("#room")).toHaveValue("street");
  await selectHUDOption(page, "#style", "premium");
  await expect(host).toHaveAttribute("data-style", "premium");
  async function tap(roomId: RoomId, point: Point, elevation = 0) {
    const canvas = await host.locator("canvas").boundingBox();
    if (!canvas) throw new Error("canvas missing");
    const camera = previewCamera(rooms[roomId], canvas.width, canvas.height);
    const target = project(point);
    const x = canvas.x + canvas.width / 2 + (target.x - camera.x) * camera.zoom;
    const y =
      canvas.y +
      canvas.height / 2 +
      (target.y - elevation - camera.y) * camera.zoom;
    if (isMobile) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
  }
  const readPosition = async () => {
    const [x, y] = (await host.getAttribute("data-position"))!
      .split(",")
      .map(Number);
    return { x, y };
  };
  // Clicking an upper-story window cannot enter the office.
  await tap("street", { x: 2.7, y: 0.93 }, 81);
  await expect(page.getByRole("status")).toContainText("không có chỗ đứng");
  await expect(host).toHaveAttribute("data-room", "street");
  await tap("street", { x: 3.05, y: 1.04 }, 13);
  await expect(host).toHaveAttribute(
    "data-floorplan",
    "workplace-logistics-v1",
  );
  await expect(host).toHaveAttribute("data-position", "7.350,2.550");
  await expect(host).toHaveAttribute(
    "data-rendered-assets",
    /workplace-standing-work-desk,workplace-laptop-operator,workplace-warehouse-rack,workplace-parcel-and-coffee-stock/,
  );

  // Sample the actual scene route, not direct position manipulation.
  const observed: Point[] = [];
  const lowerAisle = { x: 3.85, y: 5.5 };
  await tap("workplace", lowerAisle);
  await expect
    .poll(
      async () => {
        const p = await readPosition();
        observed.push(p);
        return Math.hypot(p.x - lowerAisle.x, p.y - lowerAisle.y);
      },
      { intervals: [50, 65, 80], timeout: 8_000 },
    )
    .toBeLessThan(0.095);
  expect(observed.length).toBeGreaterThan(3);
  expect(
    observed.every((p) => canStand(roomGeometry(rooms.workplace), p)),
  ).toBe(true);
  expect(canStand(roomGeometry(rooms.workplace), { x: 2.45, y: 2.6 })).toBe(
    false,
  );
  expect(canStand(roomGeometry(rooms.workplace), { x: 1.7, y: 0.66 })).toBe(
    false,
  );

  await tap("workplace", { x: 2.45, y: 2.6 }, 35);
  await expect(page.getByRole("status")).toContainText(
    "đứng cạnh bàn điều phối",
  );
  await tap("workplace", { x: 3.47, y: 0.66 }, 48);
  await expect(page.getByRole("status")).toContainText(
    "đứng cạnh kệ kiện hàng đến",
  );
  await tap("workplace", { x: 7.5, y: 5.45 }, 9);
  await expect(page.getByRole("status")).toContainText(
    "đứng cạnh kiện hàng chờ bàn giao",
  );
  const parked = await host.getAttribute("data-position");
  await selectHUDOption(page, "#lighting", "evening");
  await expect(host).toHaveAttribute("data-lighting", "evening");
  await expect(host).toHaveAttribute("data-position", parked!);
  await selectHUDOption(page, "#lighting", "day");
  const evidence = process.env.VISUAL_LAB_EVIDENCE_DIR;
  if (evidence) {
    await mkdir(evidence, { recursive: true });
    await host.screenshot({
      path: join(
        evidence,
        `${isMobile ? "touch-375" : "desktop"}-workplace.png`,
      ),
    });
  }

  await tap("workplace", { x: 7.375, y: 0.26 }, 37);
  await expect(host).toHaveAttribute("data-room", "street");
  await expect(host).toHaveAttribute("data-position", "2.750,2.310");
  const state = await page.evaluate(async () => ({
    local: localStorage.length,
    session: sessionStorage.length,
    workers: (await navigator.serviceWorker.getRegistrations()).length,
  }));
  expect(state).toEqual({ local: 0, session: 0, workers: 0 });
  expect(unrelated).toEqual([]);
});
