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
async function capture(page: Page, isMobile: boolean, scene: string) {
  const d = process.env.LINGOTRIP_BEIHAI_EVIDENCE;
  if (d)
    await page.screenshot({
      path: `${d}/${isMobile ? "375" : "desktop"}-beihai-${scene}.jpg`,
      type: "jpeg",
      quality: 80,
    });
}
test("Beihai bridge reaches the island and keeps the lake-only shortcuts blocked", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(55_000);
  await seed(page, { x: 8.88, y: 7.44 });
  await page.goto("/?beihai=layered");
  await expect(canvas(page)).toHaveAttribute("data-renderer", "layered");
  await capture(page, isMobile, "lakeside");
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
  await capture(page, isMobile, "island");
  await page.reload();
  await closeTo(page, island);
  await page.goto("/");
  await expect(canvas(page)).toHaveAttribute("data-renderer", "perspective");
  await expect(stage(page)).toHaveAttribute("data-world", "beihai");
});
test("Beihai's waterfront can open the pier lesson and the walk-through Palace gate", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(55_000);
  await seed(page, { x: 5.36, y: 8.03 });
  await page.goto("/?beihai=layered");
  await expect(canvas(page)).toHaveAttribute("data-renderer", "layered");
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
});
