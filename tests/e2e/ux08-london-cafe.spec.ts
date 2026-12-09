import { test, expect, type Page } from "@playwright/test";
import { worldById } from "../../packages/core/content.ts";
import { canStand, type Point } from "../../packages/core/world.ts";
import { fresh } from "../../packages/core/profile.ts";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { londonCafeInterior } from "../../apps/web/src/london-cafe-interior.ts";

const map = londonCafeInterior(worldById.get("london-cafe")!);
const fixture = (id: string) => map.entities.find((e) => e.id === id)!;
const stage = (p: Page) => p.getByRole("region", { name: "Thế giới trò chơi" });
async function tap(
  page: Page,
  mobile: boolean,
  point: { x: number; y: number },
  raise = 0,
  side = 0,
) {
  const canvas = stage(page).locator("canvas"),
    bounds = (await canvas.boundingBox())!;
  const base = layerProject(point),
    get = async (n: string) =>
      Number(await canvas.getAttribute("data-camera-" + n));
  const z = await get("zoom");
  const x =
    bounds.x + bounds.width / 2 + (base.x + side - (await get("x"))) * z;
  const y =
    bounds.y + bounds.height / 2 + (base.y - raise - (await get("y"))) * z;
  expect(x).toBeGreaterThan(bounds.x);
  expect(x).toBeLessThan(bounds.x + bounds.width);
  expect(y).toBeGreaterThan(bounds.y);
  expect(y).toBeLessThan(bounds.y + bounds.height);
  if (mobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}
async function walk(page: Page, mobile: boolean, p: { x: number; y: number }) {
  await tap(page, mobile, p);
  await expect
    .poll(
      async () => {
        const [x, y] = (await stage(page).getAttribute("data-position"))!
          .split(",")
          .map(Number);
        return Math.hypot(x - p.x, y - p.y);
      },
      { timeout: 8000 },
    )
    .toBeLessThan(0.18);
}
const close = (p: Page) =>
  p.getByRole("button", { name: "Đóng", exact: true }).click();
async function seed(page: Page, world: string, p?: { x: number; y: number }) {
  const base = fresh(world);
  await page.addInitScript(
    (profile) => {
      if (!localStorage.getItem("lingotrip:experience:v1"))
        localStorage.setItem("lingotrip:experience:v1", "london");
      if (!localStorage.getItem("lingotrip:profile:v1:london"))
        localStorage.setItem(
          "lingotrip:profile:v1:london",
          JSON.stringify(profile),
        );
    },
    {
      ...base,
      position: p ?? base.position,
      settings: { ...base.settings, reducedMotion: true },
    },
  );
}

test("London café by default preserves Sam, the menu and takeaway cups", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(50_000);
  await seed(page, "london-cafe", { x: 5.55, y: 5.2 });
  await page.goto("/?londonCafe=legacy");
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    "perspective",
  );
  await page.goto("/?londonCafe=layered");
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    "layered",
  );
  await page.goto("/");
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    "layered",
  );
  const out = process.env.LINGOTRIP_CAFE_EVIDENCE;
  if (out)
    await page.screenshot({
      path: out + "/" + (isMobile ? "375" : "desktop") + "-london-cafe.jpg",
      type: "jpeg",
      quality: 80,
    });
  await tap(page, isMobile, fixture("sam"), 43);
  const sam = page.getByRole("dialog", { name: "Sam", exact: true });
  await expect(sam).toBeVisible();
  await expect(sam).toContainText("Nhân viên quán cà phê");
  await expect(sam).toContainText("Would you like your coffee to take away?");
  await close(page);
  await walk(page, isMobile, { x: 4.2, y: 2.9 });
  await tap(page, isMobile, fixture("chalk-menu"), 46);
  await expect(
    page.getByRole("dialog", { name: "Bảng thực đơn", exact: true }),
  ).toBeVisible();
  await close(page);
  for (const p of [
    { x: 5.1, y: 4.4 },
    { x: 7.3, y: 5.15 },
    { x: 9.8, y: 4.7 },
  ])
    await walk(page, isMobile, p);
  await tap(page, isMobile, fixture("takeaway-cups"), 22);
  await expect(
    page.getByRole("dialog", { name: "Quầy cốc mang đi", exact: true }),
  ).toBeVisible();
});

test("London café threshold takes the guest back to the Tube and can be entered again", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(50_000);
  await seed(page, "london-cafe", { x: 3.4, y: 8.9 });
  await page.goto("/");
  const canvas = stage(page).locator("canvas");
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await tap(page, isMobile, fixture("back-tube"), 46, -22);
  await expect(stage(page)).toHaveAttribute("data-world", "london-tube");
  await expect(canvas).toHaveAttribute("data-renderer", "perspective");
  await page
    .getByRole("button", { name: "Bản đồ hành trình", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Ra phố đến quán cà phê", exact: true })
    .click();
  await expect(stage(page)).toHaveAttribute("data-world", "london-cafe");
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await page.reload();
  await expect(stage(page)).toHaveAttribute("data-world", "london-cafe");
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
});

test("London café restores old and layered saves offline without mixing journeys", async ({
  page,
  context,
  isMobile,
}) => {
  test.setTimeout(65_000);
  await seed(page, "london-cafe", { x: 6.1, y: 3.1 });
  await page.addInitScript(
    (profile) => {
      if (!localStorage.getItem("lingotrip:profile:v1"))
        localStorage.setItem("lingotrip:profile:v1", JSON.stringify(profile));
    },
    { ...fresh("pek-arrivals"), name: "Bắc Kinh" },
  );
  await page.goto("/");
  const canvas = stage(page).locator("canvas");
  await expect(stage(page)).toHaveAttribute("data-position", "5.75,3.25");
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  for (const p of [
    { x: 5.1, y: 4.4 },
    { x: 5.1, y: 6.1 },
  ])
    await walk(page, isMobile, p);
  const stored = (): Promise<Point> =>
    page.evaluate(() => {
      const snap = JSON.parse(
        localStorage.getItem("lingotrip:profile:v1:london") ?? "null",
      );
      return (snap.profile ?? snap).position;
    });
  await expect
    .poll(async () => {
      const p = await stored();
      return Math.hypot(p.x - 5.1, p.y - 6.1);
    })
    .toBeLessThan(0.055);
  const p = await stored();
  expect(canStand(map, p)).toBe(true);
  expect(canStand(worldById.get("london-cafe")!, p)).toBe(false);
  const landing = p.x.toFixed(2) + "," + p.y.toFixed(2);
  await expect(stage(page)).toHaveAttribute("data-position", landing);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect
    .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller))
    .toBe(true);
  await context.setOffline(true);
  await page.reload();
  await expect(stage(page)).toHaveAttribute("data-world", "london-cafe");
  await expect(stage(page)).toHaveAttribute("data-position", landing);
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await tap(page, isMobile, fixture("sam"), 43);
  await expect(
    page.getByRole("dialog", { name: "Sam", exact: true }),
  ).toContainText("Nhân viên quán cà phê");
  await close(page);
  const profiles = await page.evaluate(() =>
    ["lingotrip:profile:v1", "lingotrip:profile:v1:london"].map((key) => {
      const data = JSON.parse(localStorage.getItem(key) ?? "null");
      return data?.profile ?? data;
    }),
  );
  expect(profiles[0]).toMatchObject({
    name: "Bắc Kinh",
    world: "pek-arrivals",
    interactions: [],
  });
  expect(profiles[1]).toMatchObject({
    world: "london-cafe",
    interactions: ["london-cafe-sam"],
  });
  await context.setOffline(false);
  await page.goto("/?londonCafe=legacy");
  await expect(canvas).toHaveAttribute("data-renderer", "perspective");
  await expect(stage(page)).toHaveAttribute("data-world", "london-cafe");
  await expect
    .poll(() =>
      page.evaluate(() => {
        const data = JSON.parse(
          localStorage.getItem("lingotrip:profile:v1:london") ?? "null",
        );
        return (data?.profile ?? data)?.interactions;
      }),
    )
    .toEqual(["london-cafe-sam"]);
});
