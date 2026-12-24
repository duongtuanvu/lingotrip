import { layerProject } from "../../apps/web/src/layered-market.ts";
import { worldById } from "../../packages/core/content.ts";
import {
  surfaceCamera,
  surfaceProject,
  surfaceScale,
  worldSurface,
} from "../../apps/web/src/world-perspective.ts";
import { fresh } from "../../packages/core/profile.ts";
import { test, expect, type Page } from "@playwright/test";
test.beforeEach(async ({ page }) => {
  await page.addInitScript((p) => {
    if (!localStorage.getItem("lingotrip:profile:v1"))
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(p));
  }, fresh("courtyard"));
});
async function waitForScene(page: Page) {
  const stage = page.getByRole("region", { name: "Thế giới trò chơi" });
  // Phaser may insert the canvas before the scene has finished loading.
  await expect(
    stage.getByRole("button", { name: "Tương tác quanh đây" }),
  ).toBeEnabled({ timeout: 15_000 });
  await expect(stage.locator("canvas")).toBeVisible();
}
async function ready(page: Page) {
  await page.goto("/?mode=travel");
  await waitForScene(page);
}
async function select(page: Page, name: string) {
  await page.getByRole("button", { name: "Tương tác quanh đây" }).click();
  await page.getByRole("button", { name, exact: true }).click();
}
test("guest plays both scenes, talks to an NPC and reloads progress", async ({
  page,
}, info) => {
  await ready(page);
  await select(page, "Chị Lan");
  await expect(
    page.getByRole("dialog").getByRole("heading", { name: "Chị Lan" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Tiếp tục chuyến đi" }).click();
  await select(page, "Bảng chỉ dẫn");
  await expect(
    page.getByRole("dialog").getByRole("heading", { name: "Bảng chỉ dẫn" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Tiếp tục chuyến đi" }).click();
  await page.screenshot({
    path: info.outputPath("courtyard.png"),
    fullPage: true,
  });
  await select(page, "Vào nhà ga");
  const stage = page.getByRole("region", { name: "Thế giới trò chơi" });
  await expect(stage).toHaveAttribute("data-world", "station");
  await page.reload();
  await expect(stage).toHaveAttribute("data-world", "station");
  await expect(page.locator("canvas")).toBeVisible();
  await page.getByRole("button", { name: "Nhật ký" }).click();
  await expect(page.getByRole("dialog")).toContainText("2 cuộc gặp");
  await expect(page.getByRole("dialog")).toContainText("Nhà ga Hoa Giấy");
  await page.getByRole("button", { name: "Đóng", exact: true }).click();
  await select(page, "Về sân ga");
  await expect(stage).toHaveAttribute("data-world", "courtyard");
});
test("profile and accessibility settings persist without any horizontal overflow", async ({
  page,
}, info) => {
  await ready(page);
  await page.getByRole("button", { name: "Hồ sơ lữ khách" }).click();
  await page.getByRole("textbox", { name: "Tên hiển thị" }).fill("An Nhiên");
  await page.getByRole("button", { name: "Rêu non" }).click();
  await page.getByRole("button", { name: "Lưu hồ sơ" }).click();
  await page.getByRole("button", { name: "Cài đặt" }).click();
  await page.getByRole("checkbox", { name: "Giảm chuyển động" }).check();
  await page.getByRole("button", { name: "Đóng", exact: true }).click();
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Hồ sơ lữ khách" }),
  ).toContainText("An Nhiên");
  await page.getByRole("button", { name: "Cài đặt" }).click();
  await expect(
    page.getByRole("checkbox", { name: "Giảm chuyển động" }),
  ).toBeChecked();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  await page.screenshot({
    path: info.outputPath("settings.png"),
    fullPage: true,
  });
});
test("keyboard on desktop and tapping the terrain on mobile move the character", async ({
  page,
  isMobile,
}) => {
  await ready(page);
  const stage = page.getByRole("region", { name: "Thế giới trò chơi" });
  const start = await stage.getAttribute("data-position");
  if (isMobile) {
    const scene = page.locator("canvas");
    await expect(scene).toHaveAttribute("data-renderer", "layered");
    await scene.scrollIntoViewIfNeeded();
    const canvas = await scene.boundingBox();
    if (!canvas) throw new Error("Canvas missing");
    const ground = { x: 6.8, y: 9.3 };
    const point = layerProject(ground);
    const [x, y, zoom] = await Promise.all(
      ["x", "y", "zoom"].map(async (field) =>
        Number(await scene.getAttribute(`data-camera-${field}`)),
      ),
    );
    await page.touchscreen.tap(
      canvas.x + canvas.width / 2 + (point.x - x) * zoom,
      canvas.y + canvas.height / 2 + (point.y - y) * zoom,
    );
    await expect
      .poll(async () => {
        const [wx, wy] = (await stage.getAttribute("data-position"))!
          .split(",")
          .map(Number);
        return Math.hypot(wx - ground.x, wy - ground.y);
      })
      .toBeLessThan(0.18);
  } else {
    await page.keyboard.down("ArrowRight");
    await page.waitForTimeout(480);
    await page.keyboard.up("ArrowRight");
  }
  await expect(stage).not.toHaveAttribute("data-position", start!);
});
test("service worker restores the shell and already-downloaded map offline", async ({
  page,
  context,
}) => {
  await ready(page);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect
    .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller))
    .toBeTruthy();
  await context.setOffline(true);
  await page.reload();
  await waitForScene(page);
});
test("clicking the NPC on the canvas opens its dialogue", async ({
  page,
  isMobile,
}) => {
  await page.goto("/?tutorial=legacy");
  await waitForScene(page);
  const canvas = await page.locator("canvas").boundingBox();
  if (!canvas) throw new Error("Canvas missing");
  const world = worldById.get("courtyard")!;
  const surface = worldSurface(world.id)!;
  const start = surfaceProject(world.spawn, world, surface);
  const pos = surfaceProject(
    world.entities.find((e) => e.id === "lan")!,
    world,
    surface,
  );
  const {
    zoom,
    x: centerX,
    y: centerY,
  } = surfaceCamera(canvas.width, canvas.height, surface, start.x);
  const x = canvas.x + canvas.width / 2 + (pos.x - centerX) * zoom;
  const y =
    canvas.y +
    canvas.height / 2 +
    (pos.y - 41 * surfaceScale(pos.y, surface) - centerY) * zoom;
  if (isMobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
  await expect(
    page.getByRole("dialog").getByRole("heading", { name: "Chị Lan" }),
  ).toBeVisible();
});
