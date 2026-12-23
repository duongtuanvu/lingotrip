import { test, expect, type Page } from "@playwright/test";
import { designMarketFloor } from "../../apps/web/src/market-floor-plan.ts";
import {
  layerProject,
  marketDistantRoofs,
} from "../../apps/web/src/layered-market.ts";
import { hutongLane } from "../../apps/web/src/hutong-lane.ts";
import { restaurantInterior } from "../../apps/web/src/restaurant-interior.ts";
import { londonCafeInterior } from "../../apps/web/src/london-cafe-interior.ts";
import { worldById } from "../../packages/core/content.ts";
import { fresh, type Profile } from "../../packages/core/profile.ts";
import type { Point, World } from "../../packages/core/world.ts";

const beijingKey = "lingotrip:profile:v1";
const londonKey = beijingKey + ":london";
const floorKey = "lingotrip:preview:beijing:market-floor-position:v1";
const stage = (p: Page) => p.getByRole("region", { name: "Thế giới trò chơi" });
const canvas = (p: Page) => stage(p).locator("canvas");
const nearby = (p: Page) =>
  stage(p).getByRole("button", { name: "Tương tác quanh đây", exact: true });
const lookup = (w: World, id: string) => w.entities.find((e) => e.id === id)!;
const base = (id: string) => worldById.get(id)!;
const market = designMarketFloor(base("market"));
const hutong = hutongLane(base("hutong"));
const restaurant = restaurantInterior(base("restaurant"));
const cafe = londonCafeInterior(base("london-cafe"));
const at = (p: Point) => p.x.toFixed(2) + "," + p.y.toFixed(2);
const marketAt = (p: Point) => `translate(${p.x.toFixed(3)} ${p.y.toFixed(3)})`;

function snapshot(world: string, name: string, position?: Point): Profile {
  const p = fresh(world);
  return {
    ...p,
    name,
    position: position ?? p.position,
    settings: { ...p.settings, reducedMotion: true },
  };
}

async function seed(page: Page, beijing: Profile, london?: Profile) {
  await page.addInitScript(
    ({ beijing, london, beijingKey, londonKey }) => {
      const set = (key: string, v: unknown) => {
        if (!localStorage.getItem(key))
          localStorage.setItem(key, JSON.stringify(v));
      };
      set(beijingKey, beijing);
      if (london) {
        if (!localStorage.getItem("lingotrip:experience:v1"))
          localStorage.setItem("lingotrip:experience:v1", "london");
        set(londonKey, london);
      }
    },
    { beijing, london, beijingKey, londonKey },
  );
}
async function ready(page: Page, id: string) {
  await expect(stage(page)).toHaveAttribute("data-world", id);
  await expect(canvas(page)).toHaveAttribute("data-scene", id);
  await expect(canvas(page)).toHaveAttribute("data-renderer", "layered");
  await expect(canvas(page)).toHaveAttribute("data-camera-zoom", /\d/);
  await expect(nearby(page)).toBeEnabled();
}
async function warm(page: Page, id: string) {
  await page.goto("/?mode=travel");
  await ready(page, id);
  // Do not switch networking until a genuine install finishes and this page
  // is controlled. A navigation intercepted online is not offline evidence.
  await expect
    .poll(
      () =>
        page.evaluate(() =>
          navigator.serviceWorker
            .getRegistration()
            .then((r) => r?.active?.state),
        ),
      { timeout: 15000 },
    )
    .toBe("activated");
  await page.reload();
  await ready(page, id);
  await expect
    .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller))
    .toBe(true);
}
async function offlineReload(page: Page, id: string) {
  expect(await page.evaluate(() => navigator.onLine)).toBe(false);
  const response = await page.reload();
  expect(response?.ok()).toBe(true);
  expect(response?.fromServiceWorker()).toBe(true);
  await ready(page, id);
  expect(await page.evaluate(() => navigator.onLine)).toBe(false);
}
async function tap(page: Page, mobile: boolean, p: Point, dx = 0, dy = 0) {
  const box = (await canvas(page).boundingBox())!;
  const [cx, cy, zoom] = await canvas(page).evaluate((el) => [
    Number(el.dataset.cameraX),
    Number(el.dataset.cameraY),
    Number(el.dataset.cameraZoom),
  ]);
  const pt = layerProject(p);
  const x = box.x + box.width / 2 + (pt.x + dx - cx) * zoom;
  const y = box.y + box.height / 2 + (pt.y + dy - cy) * zoom;
  expect(x).toBeGreaterThan(box.x);
  expect(x).toBeLessThan(box.x + box.width);
  expect(y).toBeGreaterThan(box.y);
  expect(y).toBeLessThan(box.y + box.height);
  if (mobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}
async function chooseNearby(page: Page, name: string) {
  await nearby(page).click();
  await page
    .getByRole("dialog", { name: "Tương tác quanh đây" })
    .getByRole("button", { name, exact: true })
    .click();
}
async function travelByNearby(page: Page, name: string, to: string) {
  await chooseNearby(page, name);
  await ready(page, to);
}
async function walk(page: Page, mobile: boolean, point: Point) {
  await tap(page, mobile, point);
  await expect
    .poll(
      async () => {
        const [x, y] = (await stage(page).getAttribute("data-position"))!
          .split(",")
          .map(Number);
        return Math.hypot(x - point.x, y - point.y);
      },
      { timeout: 10000 },
    )
    .toBeLessThan(0.17);
}
type Stored = { profile: Profile; at: number };
function durable(page: Page, key: string): Promise<Stored | null> {
  return page.evaluate(
    (key) =>
      new Promise((resolve, reject) => {
        const req = indexedDB.open("lingotrip", 1);
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          const db = req.result;
          const query = db
            .transaction("progress", "readonly")
            .objectStore("progress")
            .get(key);
          query.onerror = () => {
            db.close();
            reject(query.error);
          };
          query.onsuccess = () => {
            db.close();
            resolve(query.result ?? null);
          };
        };
      }),
    key,
  );
}
async function savedAt(page: Page, key: string, id: string, p?: Point) {
  let point: Point | undefined;
  await expect
    .poll(
      async () => {
        const data = await durable(page, key);
        if (data?.profile.world !== id) return false;
        point = data.profile.position;
        return !p || Math.hypot(point.x - p.x, point.y - p.y) < 0.065;
      },
      { timeout: 10000 },
    )
    .toBe(true);
  if (!p) return point!;
  // UI coordinates can update while the last few movement frames are running.
  // Require the final durable position to agree with the rendered snapshot.
  await expect
    .poll(async () => {
      const next = await durable(page, key);
      if (next?.profile.world !== id) return false;
      point = next.profile.position;
      return at(point) === (await stage(page).getAttribute("data-position"));
    })
    .toBe(true);
  return point!;
}

test("offline default market ↔ Hutong restores both coordinates and the market-specific floor", async ({
  page,
  context,
  isMobile,
}) => {
  test.setTimeout(68_000);
  await seed(page, snapshot("market", "Khách chợ"));
  // Leave CacheStorage enabled but exclude the HTTP disk/memory cache from
  // the Chromium raster proof.
  if (context.browser()?.browserType().name() === "chromium") {
    const cdp = await context.newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  }
  await warm(page, "market");
  await expect(canvas(page)).toHaveAttribute("data-market-layout", "polish");
  await context.setOffline(true);
  await tap(page, isMobile, lookup(market, "back-hutong"), 0, -74);
  await ready(page, "hutong");
  const lane = await savedAt(page, beijingKey, "hutong", {
    x: 10.54,
    y: 10.83,
  });
  await offlineReload(page, "hutong");
  await expect(stage(page)).toHaveAttribute("data-position", at(lane));
  await travelByNearby(page, "Đi chợ địa phương", "market");
  await expect(canvas(page)).toHaveAttribute("data-market-layout", "polish");
  const waypoint = { x: 3.75, y: 10.25 };
  await tap(page, isMobile, waypoint);
  const floor = () =>
    page.evaluate((key) => {
      const snapshot = JSON.parse(localStorage.getItem(key) ?? "null");
      return snapshot?.position as Point | undefined;
    }, floorKey);
  await expect
    .poll(async () => {
      const p = await floor();
      return p ? Math.hypot(p.x - waypoint.x, p.y - waypoint.y) : Infinity;
    })
    .toBeLessThan(0.065);
  // The route publishes its final position on the normal movement checkpoint.
  // Compare after that checkpoint, not a point nearby on an unfinished path.
  await expect
    .poll(async () => {
      const p = await floor();
      return p ? Math.hypot(p.x - waypoint.x, p.y - waypoint.y) : Infinity;
    })
    .toBeLessThan(0.02);
  const marker = marketAt((await floor())!);
  await expect(stage(page).locator("[data-market-player]")).toHaveAttribute(
    "transform",
    marker,
  );
  const roof = page.waitForResponse((r) =>
    r.url().endsWith(marketDistantRoofs.url),
  );
  await offlineReload(page, "market");
  const roofResponse = await roof;
  expect(roofResponse.ok()).toBe(true);
  expect(roofResponse.fromServiceWorker()).toBe(true);
  await expect(stage(page).locator("[data-market-player]")).toHaveAttribute(
    "transform",
    marker,
  );
  expect(await durable(page, beijingKey)).toMatchObject({
    profile: { name: "Khách chợ", world: "market" },
  });
});

test("offline layered Hutong restaurant doorway saves an indoor walk and returns to the same threshold", async ({
  page,
  context,
  isMobile,
}) => {
  test.setTimeout(68_000);
  await seed(page, snapshot("hutong", "Khách quán", { x: 9.4, y: 5.06 }));
  await warm(page, "hutong");
  await context.setOffline(true);
  await tap(page, isMobile, lookup(hutong, "dine"), 0, -17);
  await ready(page, "restaurant");
  await expect(stage(page)).toHaveAttribute("data-position", "5.25,8.75");
  const p = { x: 6.4, y: 6.4 };
  await walk(page, isMobile, p);
  const position = await savedAt(page, beijingKey, "restaurant", p);
  await offlineReload(page, "restaurant");
  await expect(stage(page)).toHaveAttribute("data-position", at(position));
  await walk(page, isMobile, { x: 5.25, y: 8.75 });
  await tap(page, isMobile, lookup(restaurant, "leave-food"), 32, -7);
  await ready(page, "hutong");
  await expect(stage(page)).toHaveAttribute("data-position", "9.57,4.94");
  await savedAt(page, beijingKey, "hutong", { x: 9.57, y: 4.94 });
  await offlineReload(page, "hutong");
  await expect(stage(page)).toHaveAttribute("data-position", "9.57,4.94");
});

test("offline London café and Tube resume their own save without changing Beijing", async ({
  page,
  context,
  isMobile,
}) => {
  test.setTimeout(68_000);
  await seed(
    page,
    snapshot("pek-arrivals", "Khách Bắc Kinh"),
    snapshot("london-cafe", "Khách London", { x: 3.4, y: 8.9 }),
  );
  await warm(page, "london-cafe");
  const beijingBefore = await page.evaluate(
    (key) => localStorage.getItem(key),
    beijingKey,
  );
  expect(beijingBefore).toBeTruthy();
  await context.setOffline(true);
  await tap(page, isMobile, lookup(cafe, "back-tube"), -22, -46);
  await ready(page, "london-tube");
  const platform = await savedAt(page, londonKey, "london-tube");
  await offlineReload(page, "london-tube");
  await expect(stage(page)).toHaveAttribute("data-position", at(platform));
  await travelByNearby(page, "Ra phố đến quán cà phê", "london-cafe");
  const indoor = await savedAt(page, londonKey, "london-cafe");
  await offlineReload(page, "london-cafe");
  await expect(stage(page)).toHaveAttribute("data-position", at(indoor));
  await chooseNearby(page, "Sam");
  const sam = page.getByRole("dialog", { name: "Sam", exact: true });
  await expect(
    sam.getByRole("heading", { name: "Sam", exact: true }),
  ).toBeVisible();
  await expect(sam).toContainText("Nhân viên quán cà phê");
  // Released lessons require a no-store API revalidation. Offline navigation
  // must preserve the local NPC and journal, not serve unrevalidated content.
  await expect(
    sam.getByText("Would you like your coffee to take away?", { exact: true }),
  ).toHaveCount(0);
  await sam.getByRole("button", { name: "Đóng", exact: true }).click();
  await expect
    .poll(async () => (await durable(page, londonKey))?.profile.interactions)
    .toContain("london-cafe-sam");
  expect(
    await page.evaluate((key) => localStorage.getItem(key), beijingKey),
  ).toBe(beijingBefore);
  expect(await durable(page, beijingKey)).toBeNull();
});
