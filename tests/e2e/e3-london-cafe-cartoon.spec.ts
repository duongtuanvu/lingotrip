import { expect, test } from "@playwright/test";
import { worldById } from "../../packages/core/content.ts";
import { canStand, type Point } from "../../packages/core/world.ts";
import { fresh } from "../../packages/core/profile.ts";
import {
  close,
  fixture,
  map,
  seed,
  stage,
  tap,
  walk,
} from "../fixtures/ux08-london-cafe.ts";

test("Cartoon London café threshold still takes the guest back to the Tube", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(50_000);
  await seed(page, "london-cafe", { x: 3.4, y: 8.9 });
  await page.goto("/?mode=travel&view=classic&visual-style=cartoon");
  const canvas = stage(page).locator("canvas");
  await expect(canvas).toHaveAttribute("data-london-cafe-art", "cartoon");
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await tap(page, isMobile, fixture("back-tube"), 29);
  await expect(stage(page)).toHaveAttribute("data-world", "london-tube");
  await expect(canvas).not.toHaveAttribute("data-london-cafe-art", "cartoon");
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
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

test("Cartoon café preserves British English lessons and independent London saves offline", async ({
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
  await page.goto("/?mode=travel&view=classic&visual-style=cartoon");
  const canvas = stage(page).locator("canvas");
  await expect(canvas).toHaveAttribute("data-london-cafe-art", "cartoon");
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
  await page.goto(
    "/?mode=travel&view=classic&londonCafe=legacy&visual-style=cartoon",
  );
  await expect(canvas).toHaveAttribute("data-renderer", "perspective");
  await expect(canvas).not.toHaveAttribute("data-london-cafe-art", "cartoon");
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

test("Café comparison loads all three opt-in textures and no textures in the original", async ({
  page,
  isMobile,
}) => {
  await seed(page, "london-cafe", { x: 6.1, y: 3.1 });
  const assets = new Set<string>();
  page.on("response", (res) => {
    const path = new URL(res.url()).pathname;
    if (res.ok() && path.startsWith("/art/london-cafe-cartoon/"))
      assets.add(path);
  });
  const canvas = stage(page).locator("canvas");
  const out = process.env.LINGOTRIP_LONDON_CAFE_CARTOON_EVIDENCE;
  for (const current of [true, false]) {
    assets.clear();
    await page.goto(
      current
        ? "/?mode=travel&view=classic"
        : "/?mode=travel&view=classic&visual-style=classic",
    );
    await expect(stage(page)).toHaveAttribute("data-world", "london-cafe");
    await expect(canvas).toHaveAttribute("data-renderer", "layered");
    if (current) {
      await expect(canvas).toHaveAttribute("data-london-cafe-art", "cartoon");
      await expect.poll(() => assets.size).toBe(3);
    } else {
      await expect(canvas).not.toHaveAttribute(
        "data-london-cafe-art",
        "cartoon",
      );
      expect(assets.size).toBe(0);
    }
    if (out)
      await page.screenshot({
        path: `${out}/${isMobile ? "375" : "desktop"}-${current ? "cartoon" : "original"}.jpg`,
        type: "jpeg",
        quality: 81,
      });
  }
});
