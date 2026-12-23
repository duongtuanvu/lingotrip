import { objectHint } from "../../packages/core/object-hints.ts";
import { expect, test, type Page } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { worldById } from "../../packages/core/content.ts";
import { fresh } from "../../packages/core/profile.ts";
import type { Point } from "../../packages/core/world.ts";

const room = worldById.get("hotel-guest-room")!;
const stage = (page: Page) =>
  page.getByRole("region", { name: "Thế giới trò chơi" });
const canvas = (page: Page) => stage(page).locator("canvas");

async function tap(page: Page, mobile: boolean, world: Point, lift = 0) {
  const box = (await canvas(page).boundingBox())!;
  const [cx, cy, zoom] = await canvas(page).evaluate((el) => [
    Number(el.dataset.cameraX),
    Number(el.dataset.cameraY),
    Number(el.dataset.cameraZoom),
  ]);
  const at = layerProject(world);
  const x = box.x + box.width / 2 + (at.x - cx) * zoom;
  const y = box.y + box.height / 2 + (at.y - cy - lift) * zoom;
  expect(
    await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.tagName,
      { x, y },
    ),
  ).toBe("CANVAS");
  if (mobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

test("the real shower and toilet are tappable and the guest-room exit stays reachable", async ({
  page,
  isMobile,
}, info) => {
  const p = fresh(room.id);
  p.position = { x: 1.54, y: 5.86 };
  p.settings.reducedMotion = true;
  await page.addInitScript((p) => {
    if (!localStorage.getItem("lingotrip:profile:v1"))
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(p));
  }, p);
  await page.goto("/?mode=travel&view=classic");
  await expect(canvas(page)).toHaveAttribute("data-scene", room.id);
  await expect(canvas(page)).toHaveAttribute("data-camera-zoom", /\d/);
  for (const fixture of [
    { id: "guest-room-shower", from: { x: 0.54, y: 5.86 }, lift: 69 },
    { id: "guest-room-toilet", from: { x: 2.4, y: 5.47 }, lift: 30 },
  ]) {
    const item = room.entities.find(({ id }) => id === fixture.id)!;
    await tap(page, isMobile, fixture.from, fixture.lift);
    const card = page.getByRole("dialog", { name: item.label!, exact: true });
    await expect(
      card.getByText(objectHint(room.id, item.id)!, { exact: true }),
    ).toBeVisible();
    await card.getByRole("button", { name: "Đóng", exact: true }).click();
  }
  await tap(page, isMobile, { x: 4.8, y: 5.1 });
  await expect
    .poll(async () => {
      const [x, y] = (await stage(page).getAttribute("data-position"))!
        .split(",")
        .map(Number);
      return Math.hypot(x - 4.8, y - 5.1);
    })
    .toBeLessThan(0.18);
  const evidence = process.env.LINGOTRIP_HOTEL_BATHROOM_EVIDENCE;
  if (evidence)
    await page.screenshot({
      path: evidence + "/" + info.project.name + "-bathroom.jpg",
      type: "jpeg",
      quality: 78,
    });
  await tap(page, isMobile, { x: 5.76, y: 8.15 }, 37);
  await expect(stage(page)).toHaveAttribute("data-world", "hotel");
  await expect(stage(page)).toHaveAttribute("data-position", "1.50,1.65");
});
