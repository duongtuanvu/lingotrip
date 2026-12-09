import { expect, test, type Page } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";
import { worldById } from "../../packages/core/content.ts";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { tutorialCourtyard } from "../../apps/web/src/tutorial-courtyard.ts";

const stage = (page: Page) =>
  page.getByRole("region", { name: "Thế giới trò chơi" });
const canvas = (page: Page) => stage(page).locator("canvas");
const layout = tutorialCourtyard(worldById.get("courtyard")!);
const entity = (id: string) => layout.entities.find((p) => p.id === id)!;

async function seed(page: Page, position: { x: number; y: number }) {
  const profile = { ...fresh("courtyard"), name: "An Nhiên", position };
  profile.settings.reducedMotion = true;
  await page.addInitScript((p) => {
    if (!localStorage.getItem("lingotrip:profile:v1"))
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(p));
  }, profile);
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
async function capture(page: Page, mobile: boolean, part: string) {
  const dir = process.env.LINGOTRIP_COURTYARD_EVIDENCE;
  if (dir)
    await page.screenshot({
      path: `${dir}/${mobile ? "375" : "desktop"}-courtyard-${part}.jpg`,
      type: "jpeg",
      quality: 80,
    });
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
      { timeout: 8500 },
    )
    .toBeLessThan(0.16);
}
test("tutorial courtyard retains Chị Lan, existing learning content and local movement saves", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(55_000);
  await seed(page, { x: 6.05, y: 7.35 });
  await page.goto("/");
  await expect(canvas(page)).toHaveAttribute("data-renderer", "layered");
  await capture(page, isMobile, "plaza");
  await tap(page, isMobile, entity("lan"), { x: 0, y: -30 });
  await expect(
    page.getByRole("dialog").getByRole("heading", { name: "Chị Lan" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Tiếp tục chuyến đi" }).click();
  await tap(page, isMobile, entity("intro-sign"), { x: 0, y: -32 });
  const dialog = page.getByRole("dialog", { name: "Bảng giới thiệu tên" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("combobox")).toBeVisible();
  await dialog.getByRole("combobox").selectOption({ label: "你 · bạn" });
  await expect(dialog).toContainText("Bạn tên là gì?");
  await page.getByRole("button", { name: "Đóng", exact: true }).click();
  const target = { x: 5.5, y: 6 };
  await tap(page, isMobile, target);
  await closeTo(page, target);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect
    .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller))
    .toBe(true);
  await page.context().setOffline(true);
  await page.reload();
  await expect(canvas(page)).toHaveAttribute("data-renderer", "layered", {
    timeout: 12000,
  });
  await closeTo(page, target);
  await capture(page, isMobile, "offline");
  await page.context().setOffline(false);
  await page.goto("/?tutorial=layered");
  await expect(canvas(page)).toHaveAttribute("data-renderer", "layered");
  await page.goto("/?tutorial=legacy");
  await expect(canvas(page)).toHaveAttribute("data-renderer", "perspective");
  await expect(stage(page)).toHaveAttribute("data-world", "courtyard");
  await expect(stage(page)).toHaveAttribute("data-position", "6.50,8.50");
  await expect(
    page.getByRole("button", { name: "Hồ sơ lữ khách" }),
  ).toContainText("An Nhiên");
});
test("physical station door leads out of the courtyard and the original return link lands outside", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(55_000);
  await seed(page, { x: 6.45, y: 4.74 });
  await page.goto("/?tutorialStation=legacy");
  await expect(canvas(page)).toHaveAttribute("data-renderer", "layered");
  await capture(page, isMobile, "station");
  await tap(page, isMobile, entity("station-door"), { x: 0, y: -35 });
  await expect(stage(page)).toHaveAttribute("data-world", "station");
  await expect(canvas(page)).toHaveAttribute("data-renderer", "perspective");
  await page.getByRole("button", { name: "Tương tác quanh đây" }).click();
  await page.getByRole("button", { name: "Về sân ga", exact: true }).click();
  await expect(stage(page)).toHaveAttribute("data-world", "courtyard");
  await expect(stage(page)).toHaveAttribute("data-position", "6.45,4.74");
});

test("the default courtyard door reaches the opt-in station and returns through its physical gate", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(60_000);
  await seed(page, { x: 6.45, y: 4.74 });
  await page.goto("/?tutorialStation=layered");
  await expect(canvas(page)).toHaveAttribute("data-renderer", "layered");
  await tap(page, isMobile, entity("station-door"), { x: 0, y: -35 });
  await expect(stage(page)).toHaveAttribute("data-world", "station");
  await expect(canvas(page)).toHaveAttribute("data-renderer", "layered");
  await expect(stage(page)).toHaveAttribute("data-position", "2.10,7.55");
  await tap(page, isMobile, { x: 1.42, y: 8.81 }, { x: 0, y: -32 });
  await expect(stage(page)).toHaveAttribute("data-world", "courtyard");
  await expect(canvas(page)).toHaveAttribute("data-renderer", "layered");
  await expect(stage(page)).toHaveAttribute("data-position", "6.45,4.74");
});
test("a new guest still begins at the Beijing airport", async ({ page }) => {
  await page.goto("/");
  await expect(stage(page)).toHaveAttribute("data-world", "pek-arrivals");
  await expect(canvas(page)).toHaveAttribute("data-scene", "pek-arrivals");
});
