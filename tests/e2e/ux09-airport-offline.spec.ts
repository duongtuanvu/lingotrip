import { expect, test, type Page } from "@playwright/test";
import { airportArrivals } from "../../apps/web/src/airport-arrivals.ts";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { worldById } from "../../packages/core/content.ts";
import { fresh, type Profile } from "../../packages/core/profile.ts";
import type { Point } from "../../packages/core/world.ts";

const key = "lingotrip:profile:v1";
const airport = airportArrivals(worldById.get("pek-arrivals")!);
const stage = (page: Page) =>
  page.getByRole("region", { name: "Thế giới trò chơi" });
const canvas = (page: Page) => stage(page).locator("canvas");
const near = (page: Page) =>
  stage(page).getByRole("button", { name: "Tương tác quanh đây", exact: true });
const byId = (id: string) =>
  airport.entities.find((entity) => entity.id === id)!;

async function ready(page: Page, id: string) {
  await expect(stage(page)).toHaveAttribute("data-world", id);
  await expect(canvas(page)).toHaveAttribute("data-scene", id);
  await expect(canvas(page)).toHaveAttribute("data-renderer", "layered");
  await expect(canvas(page)).toHaveAttribute("data-camera-zoom", /\d/);
  await expect(near(page)).toBeEnabled();
}

async function reloadOffline(page: Page, id: string) {
  expect(await page.evaluate(() => navigator.onLine)).toBe(false);
  const gameplay = page.waitForResponse((response) =>
    /\/assets\/scene-[^/]+\.js$/.test(new URL(response.url()).pathname),
  );
  const html = await page.reload();
  expect(html?.ok()).toBe(true);
  expect(html?.fromServiceWorker()).toBe(true);
  const chunk = await gameplay;
  expect(chunk.ok()).toBe(true);
  expect(chunk.fromServiceWorker()).toBe(true);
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
        const [x, y] = (await stage(page).getAttribute("data-position"))!
          .split(",")
          .map(Number);
        return Math.hypot(x - point.x, y - point.y);
      },
      { timeout: 10_000 },
    )
    .toBeLessThan(0.17);
}

function durable(page: Page): Promise<{ profile: Profile } | null> {
  return page.evaluate(
    (key) =>
      new Promise((resolve, reject) => {
        const request = indexedDB.open("lingotrip", 1);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result;
          const read = db
            .transaction("progress", "readonly")
            .objectStore("progress")
            .get(key);
          read.onsuccess = () => {
            db.close();
            resolve(read.result ?? null);
          };
          read.onerror = () => {
            db.close();
            reject(read.error);
          };
        };
      }),
    key,
  );
}

for (const route of [
  {
    name: "Airport Express",
    gate: "express-gate",
    destination: "dongzhimen",
    path: [
      { x: 8.04, y: 7.55 },
      { x: 6.54, y: 9.66 },
    ],
  },
  {
    name: "taxi",
    gate: "taxi",
    destination: "dongcheng",
    path: [{ x: 9.25, y: 9.75 }],
  },
] as const) {
  test(`a warm offline PEK guest can read the baggage sign and take the ${route.name}`, async ({
    page,
    context,
    isMobile,
  }, info) => {
    test.setTimeout(65_000);
    const profile = fresh("pek-arrivals");
    profile.name = "Khách sân bay";
    profile.settings.reducedMotion = true;
    if (!profile.journey) throw new Error("Missing Beijing journey");
    profile.journey.wallet = 321;
    await page.addInitScript(
      ({ profile, key }) => {
        if (!localStorage.getItem(key))
          localStorage.setItem(key, JSON.stringify(profile));
      },
      { profile, key },
    );
    if (context.browser()?.browserType().name() === "chromium") {
      const cdp = await context.newCDPSession(page);
      await cdp.send("Network.enable");
      await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
    }

    await page.goto("/?mode=travel");
    await ready(page, "pek-arrivals");
    await expect
      .poll(
        () =>
          page.evaluate(() =>
            navigator.serviceWorker
              .getRegistration()
              .then((r) => r?.active?.state),
          ),
        { timeout: 15_000 },
      )
      .toBe("activated");
    await page.reload();
    await ready(page, "pek-arrivals");
    await expect
      .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller))
      .toBe(true);
    await context.setOffline(true);
    await reloadOffline(page, "pek-arrivals");
    await walk(page, isMobile, { x: 8.04, y: 5.35 });
    await tap(page, isMobile, byId("bags-info"), 0, -44);
    const baggage = page.getByRole("dialog", {
      name: "Biển nhận hành lý",
      exact: true,
    });
    await expect(baggage).toBeVisible();
    await expect
      .poll(async () => (await durable(page))?.profile.interactions)
      .toContain("pek-arrivals-bags-info");
    await page.screenshot({ path: info.outputPath("offline-baggage.png") });
    await baggage.getByRole("button", { name: "Đóng", exact: true }).click();
    for (const step of route.path) await walk(page, isMobile, step);
    await tap(page, isMobile, byId(route.gate), 35, -18);
    await ready(page, route.destination);
    await expect
      .poll(async () => (await durable(page))?.profile.world)
      .toBe(route.destination);
    const destination = (await durable(page))!.profile;
    await reloadOffline(page, route.destination);
    await expect(stage(page)).toHaveAttribute(
      "data-position",
      [destination.position.x, destination.position.y]
        .map((value) => value.toFixed(2))
        .join(","),
    );
    await expect(
      page.getByRole("button", { name: "Hồ sơ lữ khách" }),
    ).toContainText(profile.name);
    await expect(
      page.getByRole("button", { name: "Túi đồ và hộ chiếu" }),
    ).toContainText("321 CNY");
    expect(await durable(page)).toMatchObject({
      profile: {
        world: route.destination,
        name: profile.name,
        interactions: expect.arrayContaining(["pek-arrivals-bags-info"]),
      },
    });
    await page.screenshot({ path: info.outputPath("offline-destination.png") });
  });
}

test("first PEK visit with no installed cache is not an offline-play promise", async ({
  page,
  context,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "Checks Chromium's network error");
  await context.setOffline(true);
  await expect(page.goto("/?mode=travel")).rejects.toThrow(
    "ERR_INTERNET_DISCONNECTED",
  );
});
