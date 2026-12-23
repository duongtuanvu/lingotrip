import { expect, test, type Page } from "@playwright/test";
import { tutorialCourtyard } from "../../apps/web/src/tutorial-courtyard.ts";
import { tutorialStation } from "../../apps/web/src/tutorial-station.ts";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { worldById } from "../../packages/core/content.ts";
import { fresh } from "../../packages/core/profile.ts";
import { type Point } from "../../packages/core/world.ts";

const station = tutorialStation(worldById.get("station")!);
const byId = (id: string) => station.entities.find((e) => e.id === id)!;
const stage = (page: Page) =>
  page.getByRole("region", { name: "Thế giới trò chơi" });
const canvas = (page: Page) => stage(page).locator("canvas");
async function input(page: Page, mobile: boolean, p: Point, lift = 0) {
  const c = canvas(page);
  await c.scrollIntoViewIfNeeded();
  const r = (await c.boundingBox())!,
    a = layerProject(p);
  const read = async (n: string) =>
    Number(await c.getAttribute("data-camera-" + n));
  const z = await read("zoom");
  const x = r.x + r.width / 2 + (a.x - (await read("x"))) * z;
  const y = r.y + r.height / 2 + (a.y - lift - (await read("y"))) * z;
  expect(x).toBeGreaterThan(r.x);
  expect(x).toBeLessThan(r.x + r.width);
  expect(y).toBeGreaterThan(r.y);
  expect(y).toBeLessThan(r.y + r.height);
  if (mobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}
async function seed(page: Page, map: string, position?: Point) {
  const profile = fresh(map);
  await page.addInitScript(
    (p) => {
      if (!localStorage.getItem("lingotrip:profile:v1"))
        localStorage.setItem("lingotrip:profile:v1", JSON.stringify(p));
    },
    {
      ...profile,
      position: position ?? profile.position,
      settings: { ...profile.settings, reducedMotion: true },
    },
  );
}
async function walk(page: Page, mobile: boolean, p: Point) {
  await input(page, mobile, p);
  await expect
    .poll(
      async () => {
        const [x, y] = (await stage(page).getAttribute("data-position"))!
          .split(",")
          .map(Number);
        return Math.hypot(x - p.x, y - p.y);
      },
      { timeout: 9000 },
    )
    .toBeLessThan(0.18);
}

const ready = async (page: Page, id: string, renderer: string) => {
  await expect(stage(page)).toHaveAttribute("data-world", id);
  await expect(canvas(page)).toHaveAttribute("data-renderer", renderer);
  await expect(
    stage(page).getByRole("button", { name: "Tương tác quanh đây" }),
  ).toBeEnabled();
  await expect(canvas(page)).toHaveAttribute("data-camera-zoom", /\d/);
};

test("Cartoon tutorial station preserves walking, clock and ticket lessons, guide dialogue and return", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(60_000);
  await seed(page, "station", { x: 4.08, y: 4.4 });
  await page.goto(
    "/?mode=travel&view=classic&visual-style=cartoon&tutorial=legacy",
  );
  await ready(page, "station", "layered");
  await expect(canvas(page)).toHaveAttribute(
    "data-tutorial-station-art",
    "cartoon",
  );
  await walk(page, isMobile, { x: 3.7, y: 4.5 });
  const out = process.env.TUTORIAL_STATION_EVIDENCE;
  if (out)
    await page.screenshot({
      path:
        out +
        "/" +
        (isMobile ? "375" : "desktop") +
        "-tutorial-station-cartoon.jpg",
      type: "jpeg",
      quality: 85,
    });
  const dialog = page.getByRole("dialog");
  await input(page, isMobile, byId("departure-clock"), 29);
  await expect(
    dialog.getByRole("heading", { name: "Bảng giờ tàu rời ga" }),
  ).toBeVisible({ timeout: 11000 });
  await page.getByRole("button", { name: "Tiếp tục chuyến đi" }).click();
  await input(page, isMobile, byId("rail-ticket-window"), 19);
  await expect(
    dialog.getByRole("heading", { name: "Quầy vé tàu hỏa" }),
  ).toBeVisible({ timeout: 11000 });
  await page.getByRole("button", { name: "Tiếp tục chuyến đi" }).click();
  await input(page, isMobile, byId("host"), 35);
  await expect(dialog.getByRole("heading", { name: "Anh Minh" })).toBeVisible({
    timeout: 11000,
  });
  await page.getByRole("button", { name: "Tiếp tục chuyến đi" }).click();
  await walk(page, isMobile, { x: 3.34, y: 5.6 });
  await walk(page, isMobile, { x: 2.38, y: 6.7 });
  await input(page, isMobile, { x: 1.42, y: 8.81 }, 32);
  await expect(stage(page)).toHaveAttribute("data-world", "courtyard", {
    timeout: 11000,
  });
  await expect(canvas(page)).toHaveAttribute("data-renderer", "perspective");
});

test("legacy courtyard enters Cartoon station, restores the landing and departs via its physical gate", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(60_000);
  await seed(page, "courtyard");
  await page.goto(
    "/?mode=travel&view=classic&visual-style=cartoon&tutorial=legacy",
  );
  await expect(canvas(page)).toHaveAttribute("data-renderer", "perspective");
  await stage(page)
    .getByRole("button", { name: "Tương tác quanh đây" })
    .click();
  await page.getByRole("button", { name: "Vào nhà ga", exact: true }).click();
  await ready(page, "station", "layered");
  await expect(canvas(page)).toHaveAttribute(
    "data-tutorial-station-art",
    "cartoon",
  );
  await expect(stage(page)).toHaveAttribute("data-position", "2.10,7.55");
  await page.reload();
  await ready(page, "station", "layered");
  await expect(canvas(page)).toHaveAttribute(
    "data-tutorial-station-art",
    "cartoon",
  );
  await expect(stage(page)).toHaveAttribute("data-position", "2.10,7.55");
  for (const x of [4.1, 6.1, 8.3]) await walk(page, isMobile, { x, y: 6.25 });
  await input(page, isMobile, { x: 8.07, y: 8.79 }, 32);
  await expect(stage(page)).toHaveAttribute("data-world", "pek-arrivals", {
    timeout: 11000,
  });
  await ready(page, "pek-arrivals", "layered");
  await expect(stage(page)).toHaveAttribute("data-position", "8.00,8.00");
});

test("Cartoon station saves remain playable offline and both original fallbacks remain available", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(55_000);
  await seed(page, "station");
  await page.goto("/?mode=travel&view=classic&visual-style=cartoon");
  await ready(page, "station", "layered");
  await expect(canvas(page)).toHaveAttribute(
    "data-tutorial-station-art",
    "cartoon",
  );
  await expect(stage(page)).toHaveAttribute("data-position", "5.60,7.70");
  await walk(page, isMobile, { x: 5.5, y: 5 });
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect
    .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller))
    .toBe(true);
  await ready(page, "station", "layered");
  await expect(canvas(page)).toHaveAttribute(
    "data-tutorial-station-art",
    "cartoon",
  );
  const beforeOffline = (await stage(page).getAttribute("data-position"))!;
  const [savedX, savedY] = beforeOffline.split(",").map(Number);
  expect(Math.hypot(savedX - 5.5, savedY - 5)).toBeLessThan(0.18);
  await page.context().setOffline(true);
  await page.reload();
  await ready(page, "station", "layered");
  await expect(canvas(page)).toHaveAttribute(
    "data-tutorial-station-art",
    "cartoon",
  );
  await expect(stage(page)).toHaveAttribute("data-position", beforeOffline);
  const out = process.env.TUTORIAL_STATION_EVIDENCE;
  if (out)
    await page.screenshot({
      path: `${out}/${isMobile ? "375" : "desktop"}-tutorial-station-cartoon-offline.jpg`,
      type: "jpeg",
      quality: 85,
    });
  await page.context().setOffline(false);
  await page.goto(
    "/?mode=travel&view=classic&visual-style=cartoon&tutorialStation=layered&tutorialStationArt=original",
  );
  await ready(page, "station", "layered");
  await expect(canvas(page)).not.toHaveAttribute(
    "data-tutorial-station-art",
    "cartoon",
  );
  await page.goto(
    "/?mode=travel&view=classic&visual-style=cartoon&tutorialStation=legacy",
  );
  await expect(stage(page)).toHaveAttribute("data-world", "station");
  await expect(canvas(page)).toHaveAttribute("data-renderer", "perspective");
  await expect(stage(page)).toHaveAttribute("data-position", "5.60,7.70");
});
test("fresh guests still begin at the Beijing airport", async ({ page }) => {
  await page.goto("/?mode=travel&view=classic&visual-style=cartoon");
  await ready(page, "pek-arrivals", "layered");
  await expect(stage(page)).toHaveAttribute("data-position", "8.00,8.00");
});

test("Cartoon station preserves the physical round trip with layered courtyard", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(45_000);
  await seed(page, "courtyard", { x: 6.45, y: 4.74 });
  await page.goto("/?mode=travel&view=classic&visual-style=cartoon");
  await ready(page, "courtyard", "layered");
  const courtyard = tutorialCourtyard(worldById.get("courtyard")!);
  const stationDoor = courtyard.entities.find(
    (entity) => entity.id === "station-door",
  )!;
  await input(page, isMobile, stationDoor, 35);
  await ready(page, "station", "layered");
  await expect(canvas(page)).toHaveAttribute(
    "data-tutorial-station-art",
    "cartoon",
  );
  await expect(stage(page)).toHaveAttribute("data-position", "2.10,7.55");
  await input(page, isMobile, { x: 1.42, y: 8.81 }, 32);
  await ready(page, "courtyard", "layered");
  await expect(stage(page)).toHaveAttribute("data-position", "6.45,4.74");
});
