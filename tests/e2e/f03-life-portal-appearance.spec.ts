import { resolveLifeStart } from "../../packages/core/life-start-scenario.ts";
import { expect, test, type Page } from "@playwright/test";
import { hotelThreshold } from "../../apps/web/src/hotel-interior.ts";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { londonTubePlatform } from "../../apps/web/src/london-tube-platform.ts";
import { worldById } from "../../packages/core/content.ts";
import { fresh } from "../../packages/core/profile.ts";
import type { Point } from "../../packages/core/world.ts";
import { clearWordCard } from "./helpers/life-object.ts";

const life = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
const canvas = (page: Page) => life(page).locator("canvas");
const snapshots = {
  "lingotrip:profile:v1": JSON.stringify({
    ...fresh("market"),
    name: "Chuyến đi cũ Bắc Kinh",
    interactions: ["market-fruit-crate"],
  }),
  "lingotrip:profile:v1:london": JSON.stringify({
    ...fresh("london-cafe"),
    name: "Chuyến đi cũ London",
    interactions: ["london-cafe-counter"],
  }),
  "lingotrip:preview:beijing:market-floor-position:v1": JSON.stringify({
    x: 4.1,
    y: 5.2,
  }),
  "lingotrip:experience:v1": "beijing",
};

async function seedOldTravel(page: Page) {
  // Seed once in the same origin without loading the Travel runtime.
  const route = "**/f03-travel-fixture";
  await page.route(route, (request) =>
    request.fulfill({ contentType: "text/html", body: "<!doctype html>" }),
  );
  await page.goto("/f03-travel-fixture");
  await page.evaluate((values) => {
    for (const [key, value] of Object.entries(values)) {
      localStorage.setItem(key, value);
    }
  }, snapshots);
  await page.unroute(route);
}

async function tap(
  page: Page,
  mobile: boolean,
  point: Point,
  offset: Point = { x: 0, y: 0 },
) {
  const element = canvas(page);
  const view = (await element.boundingBox())!;
  const camera = await element.evaluate((el) => ({
    x: Number(el.dataset.cameraX),
    y: Number(el.dataset.cameraY),
    zoom: Number(el.dataset.cameraZoom),
  }));
  const projected = layerProject(point);
  const x =
    view.x + view.width / 2 + (projected.x + offset.x - camera.x) * camera.zoom;
  const y =
    view.y +
    view.height / 2 +
    (projected.y + offset.y - camera.y) * camera.zoom;
  await clearWordCard(page, { x, y });
  expect(
    await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.tagName,
      { x, y },
    ),
  ).toBe("CANVAS");
  if (mobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

async function walk(page: Page, mobile: boolean, point: Point) {
  await tap(page, mobile, point);
  await expect
    .poll(
      async () => {
        const [x, y] = (await life(page).getAttribute("data-position"))!
          .split(",")
          .map(Number);
        return Math.hypot(x - point.x, y - point.y);
      },
      { timeout: 10_000 },
    )
    .toBeLessThan(0.18);
}

const tube = londonTubePlatform(worldById.get("london-tube")!);
const cases = [
  {
    region: "Bắc Kinh",
    destination: "china",
    name: "Minh An",
    beginning: "settling",
    sex: "female",
    look: "Chibi nữ",
    hair: "loose",
    outfit: "office",
    start: "hotel",
    end: "dongcheng",
    waypoints: [{ x: 4.55, y: 8.75 }],
    portal: hotelThreshold,
    portalOffset: { x: 32, y: -7 },
  },
  {
    region: "London",
    destination: "uk",
    name: "Mai Anh",
    beginning: "arrival",
    sex: "male",
    look: "Chibi nam",
    hair: "cropped",
    outfit: "casual",
    start: "london-tube",
    end: "london-cafe",
    waypoints: [
      { x: 4.6, y: 8 },
      { x: 2.65, y: 7.65 },
    ],
    portal: tube.entities.find((entity) => entity.id === "to-cafe")!,
    portalOffset: { x: -22, y: -44 },
  },
] as const;

for (const route of cases) {
  test(`Life in ${route.region}: wardrobe and a real portal survive reload without changing Travel`, async ({
    page,
    isMobile,
  }, info) => {
    test.setTimeout(150_000);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await seedOldTravel(page);
    await page.goto(`/?life=create&destination=${route.destination}`);
    const studio = page.getByRole("region", { name: "Tạo nhân vật" });
    await studio.getByLabel("Tên hiển thị").fill(route.name);
    await studio.getByLabel("Hoàn cảnh khởi đầu").selectOption(route.beginning);
    await studio.getByRole("radio", { name: route.look }).check();
    await studio.getByLabel("Kiểu tóc").selectOption(route.hair);
    await studio
      .getByRole("combobox", { name: "Trang phục" })
      .selectOption(route.outfit);
    await studio.getByRole("button", { name: "Lưu nhân vật mới" }).click();
    await expect(studio.getByRole("status")).toContainText("Đã lưu");
    await studio
      .getByRole("link", { name: "Đi thử với nhân vật đã lưu" })
      .click();

    const appearance = `${route.sex}-${route.hair}-${route.outfit}`;
    // Phones give the header's space to the map.
    if (!isMobile)
      await expect(
        page.getByRole("heading", { name: route.name }),
      ).toBeVisible();
    await expect(life(page)).toHaveAttribute("data-world", route.start);
    await expect(canvas(page)).toHaveAttribute("data-scene", route.start);
    await expect(canvas(page)).toHaveAttribute("data-camera-zoom", /\d/);
    await expect(canvas(page)).toHaveAttribute(
      "data-career-model",
      `traveler-${route.sex}-logistics`,
      { timeout: 15000 },
    );
    await expect(canvas(page)).toHaveAttribute(
      "data-life-appearance",
      appearance,
    );
    for (const point of route.waypoints) await walk(page, isMobile, point);
    await tap(page, isMobile, route.portal, route.portalOffset);
    await expect(life(page)).toHaveAttribute("data-world", route.end, {
      timeout: 12_000,
    });
    await expect(canvas(page)).toHaveAttribute("data-scene", route.end);
    await expect(canvas(page)).toHaveAttribute("data-camera-zoom", /\d/);
    await expect(canvas(page)).toHaveAttribute(
      "data-career-model",
      `traveler-${route.sex}-logistics`,
      { timeout: 15000 },
    );
    await expect(canvas(page)).toHaveAttribute(
      "data-life-appearance",
      appearance,
    );
    await expect(
      page.getByText(
        resolveLifeStart(route.destination, route.beginning).intro,
        { exact: true },
      ),
    ).toHaveCount(0);
    const landing = await life(page).getAttribute("data-position");
    expect(landing).toMatch(/^\d+\.\d{2},\d+\.\d{2}$/);
    await expect
      .poll(() =>
        page.evaluate((destination) => {
          const raw = localStorage.getItem(
            "lingotrip:life:walk:v1:" + destination,
          );
          const walk = raw && JSON.parse(raw).walk;
          if (!walk) return null;
          return {
            world: walk.world,
            position: `${walk.position.x.toFixed(2)},${walk.position.y.toFixed(2)}`,
          };
        }, route.destination),
      )
      .toEqual({ world: route.end, position: landing });

    await page.reload();
    await expect(canvas(page)).toHaveAttribute(
      "data-career-model",
      `traveler-${route.sex}-logistics`,
      { timeout: 30000 },
    );
    await expect(canvas(page)).toHaveAttribute("data-scene", route.end);
    await expect(canvas(page)).toHaveAttribute(
      "data-life-appearance",
      appearance,
    );
    await expect(life(page)).toHaveAttribute("data-position", landing!);
    if (process.env.LINGO_F03_QA_EVIDENCE) {
      await page.screenshot({
        path: `${process.env.LINGO_F03_QA_EVIDENCE}/${route.destination}-${info.project.name}.jpg`,
        type: "jpeg",
        quality: 87,
      });
    }
    await page.getByRole("link", { name: "Chỉnh nhân vật" }).click();
    await expect(studio.getByLabel("Kiểu tóc")).toHaveValue(route.hair);
    await expect(
      studio.getByRole("combobox", { name: "Trang phục" }),
    ).toHaveValue(route.outfit);
    const actual = await page.evaluate(
      (keys) =>
        Object.fromEntries(keys.map((key) => [key, localStorage.getItem(key)])),
      Object.keys(snapshots),
    );
    expect(actual).toEqual(snapshots);
  });
}
