import { palaceCourtyard } from "../../apps/web/src/palace-courtyard.ts";
import { expect, test, type Page } from "@playwright/test";
import { worldById } from "../../packages/core/content.ts";
import { fresh } from "../../packages/core/profile.ts";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { beihaiPark } from "../../apps/web/src/beihai-park.ts";

const stage = (page: Page) =>
  page.getByRole("region", { name: "Thế giới trò chơi" });
const canvas = (page: Page) => stage(page).locator("canvas");
const layout = beihaiPark(worldById.get("beihai")!);
const e = (id: string) => layout.entities.find((item) => item.id === id)!;
async function seed(page: Page, position: { x: number; y: number }) {
  const p = { ...fresh("beihai"), position, name: "An Nhiên" };
  p.settings.reducedMotion = true;
  await page.addInitScript((profile) => {
    if (!localStorage.getItem("lingotrip:profile:v1"))
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(profile));
  }, p);
}
async function tap(
  page: Page,
  mobile: boolean,
  point: { x: number; y: number },
  offset = { x: 0, y: 0 },
) {
  const view = canvas(page);
  await view.scrollIntoViewIfNeeded();
  const b = (await view.boundingBox())!,
    p = layerProject(point);
  const [cx, cy, z] = await Promise.all(
    ["x", "y", "zoom"].map(async (a) =>
      Number(await view.getAttribute("data-camera-" + a)),
    ),
  );
  const x = b.x + b.width / 2 + (p.x + offset.x - cx) * z,
    y = b.y + b.height / 2 + (p.y + offset.y - cy) * z;
  expect(x).toBeGreaterThan(b.x);
  expect(x).toBeLessThan(b.x + b.width);
  expect(y).toBeGreaterThan(b.y);
  expect(y).toBeLessThan(b.y + b.height);
  if (mobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}
async function closeTo(page: Page, point: { x: number; y: number }) {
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
    .toBeLessThan(0.16);
}
async function capture(
  page: Page,
  isMobile: boolean,
  scene: string,
  art: string,
) {
  const d = process.env.LINGOTRIP_BEIHAI_EVIDENCE;
  if (d)
    await page.screenshot({
      path: `${d}/${isMobile ? "375" : "desktop"}-beihai-${scene}-${art}.jpg`,
      type: "jpeg",
      quality: 80,
    });
}
for (const art of ["original", "cartoon"] as const) {
  const cartoon = art === "cartoon";
  const choice = cartoon ? "/?visual-style=cartoon" : "/?visual-style=classic";
  const checkArt = async (page: Page) => {
    await expect(canvas(page)).toHaveAttribute("data-renderer", "layered", {
      timeout: 12000,
    });
    if (cartoon)
      await expect(canvas(page)).toHaveAttribute("data-beihai-art", "cartoon");
    else
      await expect(canvas(page)).not.toHaveAttribute(
        "data-beihai-art",
        "cartoon",
      );
  };
  test(`${art}: Beihai bridge reaches the island and keeps the lake-only shortcuts blocked`, async ({
    page,
    isMobile,
  }) => {
    test.setTimeout(55_000);
    await seed(page, { x: 8.88, y: 7.44 });
    await page.goto(choice);
    await checkArt(page);
    await capture(page, isMobile, "lakeside", art);
    await tap(page, isMobile, { x: 10.9, y: 5.08 });
    await expect(
      page.getByText("Chưa tới được điểm này. Thử chọn lối khác."),
    ).toBeVisible();
    await closeTo(page, { x: 8.88, y: 7.44 });
    const bridge = { x: 8.88, y: 5.4 },
      island = { x: 7.5, y: 4 };
    await tap(page, isMobile, bridge);
    await closeTo(page, bridge);
    await tap(page, isMobile, island);
    await closeTo(page, island);
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.reload();
    await closeTo(page, island);
    await expect
      .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller))
      .toBe(true);
    await page.context().setOffline(true);
    await page.reload();
    await expect(canvas(page)).toHaveAttribute("data-renderer", "layered", {
      timeout: 12000,
    });
    await checkArt(page);
    await closeTo(page, island);
    await capture(page, isMobile, "island", art);
    await page.context().setOffline(false);
    await page.goto("/?beihai=layered&beihaiArt=original&visual-style=cartoon");
    await expect(canvas(page)).toHaveAttribute("data-renderer", "layered");
    await expect(canvas(page)).not.toHaveAttribute(
      "data-beihai-art",
      "cartoon",
    );
    await closeTo(page, island);
    await page.goto("/?beihai=legacy&visual-style=cartoon");
    await expect(canvas(page)).toHaveAttribute("data-renderer", "perspective", {
      timeout: 12000,
    });
    await expect(stage(page)).toHaveAttribute("data-world", "beihai");
    const legacy = worldById.get("beihai")!.spawn;
    await closeTo(page, legacy);
    await expect(
      page.getByRole("button", { name: "Hồ sơ lữ khách" }),
    ).toContainText("An Nhiên");
  });
  test(`${art}: Beihai waterfront can open the pier lesson and the walk-through Palace gate`, async ({
    page,
    isMobile,
  }) => {
    test.setTimeout(55_000);
    await seed(page, { x: 5.36, y: 8.03 });
    await page.goto(choice);
    await checkArt(page);
    await tap(page, isMobile, e("boat-pier"), { x: 4, y: -7 });
    await expect(
      page.getByRole("dialog", { name: "Biển bến thuyền nhỏ" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Đóng", exact: true }).click();
    for (const point of [
      { x: 8.7, y: 9.7 },
      { x: 11.11, y: 11.25 },
    ]) {
      await tap(page, isMobile, point);
      await closeTo(page, point);
    }
    await tap(page, isMobile, e("go-palace"), { x: 0, y: -39 });
    await expect(stage(page)).toHaveAttribute("data-world", "palace");
    await expect(canvas(page)).not.toHaveAttribute(
      "data-beihai-art",
      "cartoon",
    );
  });

  test(`${art}: Beihai works with both Palace renderers and returns through its two gates`, async ({
    page,
    isMobile,
  }) => {
    test.setTimeout(65_000);
    await seed(page, { x: 11.11, y: 11.25 });
    await page.goto(choice);
    await checkArt(page);
    await tap(page, isMobile, e("go-palace"), { x: 0, y: -39 });
    await expect(stage(page)).toHaveAttribute("data-world", "palace");
    await expect(canvas(page)).not.toHaveAttribute(
      "data-beihai-art",
      "cartoon",
    );
    await expect(canvas(page)).toHaveAttribute("data-renderer", "layered");
    await expect(stage(page)).toHaveAttribute("data-position", "7.90,11.86");
    const gate = palaceCourtyard(worldById.get("palace")!).entities.find(
      (item) => item.id === "back-palace",
    )!;
    await tap(
      page,
      isMobile,
      { x: gate.x - 0.73, y: gate.y + 0.31 },
      { x: 0, y: -27 },
    );
    await expect(stage(page)).toHaveAttribute("data-world", "beihai");
    await expect(stage(page)).toHaveAttribute("data-position", "13.86,10.40");
    await page.goto("/?palace=legacy");
    await expect(canvas(page)).toHaveAttribute("data-renderer", "layered");
    await tap(page, isMobile, e("go-palace"), { x: 0, y: -39 });
    await expect(stage(page)).toHaveAttribute("data-world", "palace");
    await expect(canvas(page)).not.toHaveAttribute(
      "data-beihai-art",
      "cartoon",
    );
    await expect(canvas(page)).toHaveAttribute("data-renderer", "perspective", {
      timeout: 12000,
    });
    await page
      .getByRole("button", { name: "Bản đồ hành trình", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Về công viên Bắc Hải", exact: true })
      .click();
    await expect(stage(page)).toHaveAttribute("data-position", "13.86,10.40");
    await expect(canvas(page)).toHaveAttribute("data-renderer", "layered");
  });
  test(`${art}: the park can leave through the Đông Thành gate`, async ({
    page,
    isMobile,
  }) => {
    await seed(page, { x: 3.4, y: 11.02 });
    await page.goto(choice);
    await checkArt(page);
    await tap(page, isMobile, e("back-park"), { x: 0, y: -38 });
    await expect(stage(page)).toHaveAttribute("data-world", "dongcheng");
  });
}
