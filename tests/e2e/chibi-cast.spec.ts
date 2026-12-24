import { expect, test, type Page } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";
import { worldById } from "../../packages/core/content.ts";
import {
  surfaceCamera,
  surfaceProject,
  worldSurface,
} from "../../apps/web/src/world-perspective.ts";

const region = (page: Page) =>
  page.getByRole("region", { name: "Thế giới trò chơi" });

test("the playable courtyard uses the Nam/Nữ cast and real world interactions", async ({
  page,
  isMobile,
}, info) => {
  const initial = fresh("palace");
  initial.settings.reducedMotion = true;
  await page.addInitScript((p) => {
    if (!localStorage.getItem("lingotrip:profile:v1"))
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(p));
  }, initial);
  await page.goto("/?palace=legacy");
  const stage = region(page);
  const canvas = stage.locator("canvas");
  await expect(canvas).toHaveAttribute("data-renderer", "perspective");
  const profile = page.getByRole("button", { name: "Hồ sơ lữ khách" });
  async function select(name: string, sprite: string) {
    await profile.click();
    await page.getByRole("button", { name, exact: true }).click();
    await page.getByRole("button", { name: "Lưu hồ sơ" }).click();
    await expect(profile.locator("img")).toHaveAttribute("src", sprite);
  }
  await select("Nam", "/art/career/student-male.webp");
  await expect(canvas).toHaveAttribute("data-facing", "back");
  await stage.screenshot({ path: info.outputPath("palace-nam.png") });
  await select("Nữ", "/art/career/student-female.webp");
  await page.reload();
  await expect(profile.locator("img")).toHaveAttribute(
    "src",
    /student-female\.webp$/,
  );
  await expect(canvas).toHaveAttribute("data-renderer", "perspective");
  await stage.screenshot({ path: info.outputPath("palace-nu.png") });
  const before = await stage.getAttribute("data-position");
  if (isMobile) {
    // Project a clear map tile instead of guessing a viewport percentage.
    const world = worldById.get("palace")!;
    const surface = worldSurface(world.id)!;
    const [x, y] = before!.split(",").map(Number);
    const anchor = surfaceProject({ x, y }, world, surface);
    const destination = { x: 9.75, y: 13.5 };
    const tile = surfaceProject(destination, world, surface);
    const box = await canvas.boundingBox();
    if (!box) throw new Error("Courtyard canvas missing");
    const view = surfaceCamera(box.width, box.height, surface, anchor.x);
    await page.touchscreen.tap(
      box.x + box.width / 2 + (tile.x - view.x) * view.zoom,
      box.y + box.height / 2 + (tile.y - view.y) * view.zoom,
    );
    await expect
      .poll(async () => {
        const [actualX, actualY] = (await stage.getAttribute("data-position"))!
          .split(",")
          .map(Number);
        return Math.hypot(actualX - destination.x, actualY - destination.y);
      })
      .toBeLessThan(0.4);
  } else {
    await page.keyboard.down("ArrowDown");
    try {
      await expect(canvas).toHaveAttribute("data-facing", "front");
      await expect(stage).not.toHaveAttribute("data-position", before!);
    } finally {
      await page.keyboard.up("ArrowDown");
    }
  }
  await expect(stage).not.toHaveAttribute("data-position", before!);
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await page.getByRole("button", { name: "Tương tác quanh đây" }).click();
  await page.getByRole("button", { name: "Hứa Lan", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText("Hướng dẫn viên");
  await page.screenshot({ path: info.outputPath("palace-npc.png") });
  await page.getByRole("button", { name: "Tiếp tục chuyến đi" }).click();

  const map = page.getByRole("button", { name: "Bản đồ hành trình" });
  await map.click();
  await page
    .getByRole("button", { name: "Về công viên Bắc Hải", exact: true })
    .click();
  await expect(stage).toHaveAttribute("data-world", "beihai");
  await expect(canvas).toHaveAttribute("data-scene", "beihai");
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await map.click();
  await page
    .getByRole("button", { name: "Đến khu Cố Cung", exact: true })
    .click();
  await expect(canvas).toHaveAttribute("data-renderer", "perspective");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("Cố Cung still plays if its courtyard image is unavailable", async ({
  page,
}) => {
  await page.addInitScript(
    (p) => localStorage.setItem("lingotrip:profile:v1", JSON.stringify(p)),
    fresh("palace"),
  );
  await page.route("**/art/chibi/palace.webp", (route) => route.abort());
  await page.goto("/?palace=legacy");
  await expect(region(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    "isometric",
  );
  await page.getByRole("button", { name: "Tương tác quanh đây" }).click();
  await page.getByRole("button", { name: "Hứa Lan", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText("Hướng dẫn viên");
});

test("selecting the guide on the visible paving opens the existing interaction", async ({
  page,
  isMobile,
}) => {
  await page.addInitScript(
    (p) => localStorage.setItem("lingotrip:profile:v1", JSON.stringify(p)),
    fresh("palace"),
  );
  await page.goto("/?palace=legacy");
  const canvas = region(page).locator("canvas");
  await expect(canvas).toHaveAttribute("data-renderer", "perspective");
  const box = await canvas.boundingBox();
  if (!box) throw new Error("Courtyard canvas missing");
  const x = box.x + box.width * (isMobile ? 0.61 : 0.566);
  const y = box.y + box.height * 0.75;
  if (isMobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
  await expect(page.getByRole("dialog")).toContainText("Hứa Lan");
});

test("a second nearby-menu selection replaces an in-flight interaction", async ({
  page,
}) => {
  await page.addInitScript(
    (p) => localStorage.setItem("lingotrip:profile:v1", JSON.stringify(p)),
    fresh("palace"),
  );
  await page.goto("/?palace=legacy");
  await expect(region(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    "perspective",
  );
  await page.getByRole("button", { name: "Tương tác quanh đây" }).click();
  await page
    .getByRole("button", { name: "Bàn mẫu gỗ, đá và kim loại", exact: true })
    .evaluate((button) => {
      if (!(button instanceof HTMLButtonElement))
        throw new Error("Expected a nearby-menu button");
      button.click();
      // The first frame starts the walk; the next opens the menu before arrival.
      requestAnimationFrame(() =>
        requestAnimationFrame(() =>
          document
            .querySelector<HTMLButtonElement>(
              'button[aria-label="Tương tác quanh đây"]',
            )
            ?.click(),
        ),
      );
    });
  await page.getByRole("button", { name: "Hứa Lan", exact: true }).click();
  await expect(
    page.getByRole("dialog", { name: "Hứa Lan", exact: true }),
  ).toContainText("Hướng dẫn viên");
});
