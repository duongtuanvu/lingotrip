import {
  expect,
  test,
  type ElementHandle,
  type Locator,
  type Page,
  type TestInfo,
} from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { designMarketFloor } from "../../apps/web/src/market-floor-plan.ts";
import { worldById } from "../../packages/core/content.ts";
import { fresh } from "../../packages/core/profile.ts";
import type { Point } from "../../packages/core/world.ts";

const portrait = { width: 375, height: 812 };
const landscape = { width: 812, height: 375 };
const marketStart = { x: 9, y: 9.5 };
const marketRenderStart = layerProject(marketStart);
const playerPoint = new RegExp(
  "^" +
    [marketRenderStart.x, marketRenderStart.y]
      .map((value) => value.toFixed(2).replace(".", "\\."))
      .join(",") +
    ",",
);
const vendor = designMarketFloor(worldById.get("market")!).entities.find(
  (entity) => entity.id === "sun",
)!;
const stage = (page: Page) =>
  page.getByRole("region", { name: "Thế giới trò chơi" });
const canvas = (page: Page) => stage(page).locator("canvas");
const nearby = (page: Page) =>
  stage(page).getByRole("button", { name: "Tương tác quanh đây", exact: true });

test.beforeEach(async ({ page, isMobile }) => {
  test.skip(!isMobile, "Requires the mobile touchscreen project");
  await page.setViewportSize(portrait);
  const profile = fresh("market");
  profile.avatar = "traveler-male";
  profile.settings.reducedMotion = true;
  await page.addInitScript(
    ({ profile, marketStart }) => {
      if (!localStorage.getItem("lingotrip:profile:v1")) {
        localStorage.setItem("lingotrip:profile:v1", JSON.stringify(profile));
        localStorage.setItem(
          "lingotrip:preview:beijing:market-floor-position:v1",
          JSON.stringify({ version: 1, position: marketStart }),
        );
      }
    },
    { profile, marketStart },
  );
  await page.goto("/?lightTrace=1");
  await expect(canvas(page)).toHaveAttribute("data-renderer", "layered");
  await expect(canvas(page)).toHaveAttribute(
    "data-market-vendor-texture",
    "market-fruit-vendor-v1",
  );
  await expect(canvas(page)).toHaveAttribute(
    "data-player-shadow-trace",
    playerPoint,
  );
  await expect(nearby(page)).toBeEnabled();
});

async function fit(page: Page, size: { width: number; height: number }) {
  await expect
    .poll(() => page.evaluate(() => [innerWidth, innerHeight]))
    .toEqual([size.width, size.height]);
  await expect
    .poll(() =>
      canvas(page).evaluate((node) => {
        const c = node as HTMLCanvasElement;
        return Math.max(
          Math.abs(c.width - c.parentElement!.clientWidth),
          Math.abs(c.height - c.parentElement!.clientHeight),
        );
      }),
    )
    .toBeLessThanOrEqual(1);
}

async function assertResizeState(
  page: Page,
  prior: ElementHandle<SVGElement | HTMLElement>,
) {
  await expect(stage(page)).toHaveAttribute("data-world", "market");
  await expect(canvas(page)).toHaveAttribute(
    "data-player-shadow-trace",
    playerPoint,
  );
  await expect(stage(page)).toHaveAttribute("data-still", "true");
  await expect(canvas(page)).toHaveCount(1);
  expect(
    await canvas(page).evaluate((node, priorNode) => node === priorNode, prior),
  ).toBe(true);
}

async function assertHud(page: Page, info: TestInfo, mode: string) {
  const viewport = page.viewportSize()!;
  const world = (await canvas(page).boundingBox())!;
  const local = nearby(page);
  const full = stage(page).getByRole("button", { name: "Toàn màn hình" });
  const controls = (
    await Promise.all([local.boundingBox(), full.boundingBox()])
  ).map((box) => box!);
  const horizontal = await page.evaluate(
    () => document.documentElement.scrollWidth,
  );
  await info.attach(mode, {
    body: JSON.stringify({ viewport, world, controls, horizontal }),
    contentType: "application/json",
  });
  await page.screenshot({ path: info.outputPath(mode + ".png") });
  expect.soft(horizontal).toBeLessThanOrEqual(viewport.width);
  for (const [index, box] of controls.entries()) {
    const target = [local, full][index]!;
    expect.soft(box.height).toBeGreaterThanOrEqual(44);
    expect.soft(box.width).toBeGreaterThanOrEqual(44);
    expect.soft(box.y).toBeGreaterThanOrEqual(world.y + world.height - 1);
    await expect.soft(target).toBeInViewport({ ratio: 1 });
    expect
      .soft(
        await target.evaluate((element) => {
          const { x, y, width, height } = element.getBoundingClientRect();
          return element.contains(
            document.elementFromPoint(x + width / 2, y + height / 2),
          );
        }),
      )
      .toBe(true);
  }
}

async function tapWorld(page: Page, coordinate: Point, lift = 0) {
  const box = (await canvas(page).boundingBox())!;
  const projection = layerProject(coordinate);
  const view = await canvas(page).evaluate((node) => ({
    cameraX: Number(node.dataset.cameraX),
    cameraY: Number(node.dataset.cameraY),
    zoom: Number(node.dataset.cameraZoom),
  }));
  const x = box.x + box.width / 2 + (projection.x - view.cameraX) * view.zoom;
  const y =
    box.y + box.height / 2 + (projection.y - view.cameraY - lift) * view.zoom;
  expect(
    await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.tagName,
      { x, y },
    ),
  ).toBe("CANVAS");
  await page.touchscreen.tap(x, y);
}

async function tapControl(page: Page, control: Locator) {
  const bounds = await control.boundingBox();
  if (!bounds) throw new Error("No visible control bounds");
  await page.touchscreen.tap(
    bounds.x + bounds.width / 2,
    bounds.y + bounds.height / 2,
  );
}

test("rotation keeps the live world and non-overlapping touch controls", async ({
  page,
}, info) => {
  await fit(page, portrait);
  const existing = (await canvas(page).elementHandle())!;
  await assertHud(page, info, "portrait-375x812");
  await page.setViewportSize(landscape);
  await fit(page, landscape);
  await assertResizeState(page, existing);
  await assertHud(page, info, "landscape-812x375");
  await nearby(page).tap();
  const navigation = page.getByRole("dialog", {
    name: "Tương tác quanh đây",
    exact: true,
  });
  await expect(
    navigation.getByRole("button", { name: "Tôn Mỹ", exact: true }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(navigation).toHaveCount(0);
  await expect(nearby(page)).toBeFocused();
  await page.setViewportSize(portrait);
  await fit(page, portrait);
  await assertResizeState(page, existing);
  await page.getByRole("button", { name: "Hồ sơ lữ khách" }).tap();
  const profile = page.getByRole("dialog", { name: "Lữ khách của bạn" });
  await expect(
    profile.getByRole("button", { name: "Nam", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
});

test("rotated map accepts direct vendor touch and keeps the compact dialogue usable", async ({
  page,
}, info) => {
  await page.setViewportSize(landscape);
  await fit(page, landscape);
  await tapWorld(page, vendor, 43);
  const dialogue = page.getByRole("dialog", { name: "Tôn Mỹ", exact: true });
  await expect(dialogue).toHaveClass(/\bdialog-vendor-dock\b/);
  const close = dialogue.getByRole("button", { name: "Đóng", exact: true });
  const start = dialogue.getByRole("button", { name: "Bắt đầu hội thoại" });
  await page.screenshot({
    path: info.outputPath("landscape-dialogue-intro.png"),
  });
  await expect(close).toBeInViewport({ ratio: 1 });
  await expect(start).toBeInViewport({ ratio: 1 });
  expect((await dialogue.boundingBox())!.height).toBeLessThanOrEqual(375 * 0.8);
  await tapControl(page, start);
  const heading = dialogue.getByRole("heading", {
    name: "Đến lượt bạn trả lời",
  });
  await expect(heading).toBeFocused();
  await tapControl(page, close);
  await expect(dialogue).toHaveCount(0);
  await page.setViewportSize(portrait);
  await fit(page, portrait);
  await expect(stage(page)).toHaveAttribute("data-world", "market");
  await expect(stage(page)).toHaveAttribute("data-still", "true");
});
