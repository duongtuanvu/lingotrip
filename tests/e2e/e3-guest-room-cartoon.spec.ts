import { objectHint } from "../../packages/core/object-hints.ts";
import { expect, test, type Page } from "@playwright/test";
import { hotelGuestRoomLobbyLanding } from "../../apps/web/src/hotel-interior.ts";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { worldById } from "../../packages/core/content.ts";
import { fresh } from "../../packages/core/profile.ts";
import type { Point } from "../../packages/core/world.ts";

const roomId = "hotel-guest-room";
const storageKey = "lingotrip:profile:v1";
const stage = (page: Page) =>
  page.getByRole("region", { name: "Thế giới trò chơi" });
const canvas = (page: Page) => stage(page).locator("canvas");
const fixture = (id: string) =>
  worldById.get(roomId)!.entities.find((point) => point.id === id)!;

async function seedLobby(page: Page) {
  const guest = fresh("hotel");
  guest.position = { ...hotelGuestRoomLobbyLanding };
  guest.settings.reducedMotion = true;
  guest.name = "An Nhiên";
  guest.interactions = ["hotel-wang"];
  if (guest.journey) guest.journey.wallet = 321;
  await page.addInitScript(
    ({ key, guest }) => {
      if (!localStorage.getItem(key))
        localStorage.setItem(key, JSON.stringify(guest));
    },
    { key: storageKey, guest },
  );
  await page.goto("/?mode=travel&view=classic&visual-style=cartoon");
  await ready(page, "hotel");
}

async function ready(page: Page, world: string) {
  await expect(stage(page)).toHaveAttribute("data-world", world);
  await expect(canvas(page)).toHaveAttribute("data-scene", world);
  await expect(canvas(page)).toHaveAttribute("data-renderer", "layered");
  await expect(canvas(page)).toHaveAttribute("data-camera-zoom", /\d/);
}

async function tap(page: Page, mobile: boolean, at: Point, dx = 0, dy = 0) {
  const box = (await canvas(page).boundingBox())!;
  const [cx, cy, zoom] = await canvas(page).evaluate((el) => [
    Number(el.dataset.cameraX),
    Number(el.dataset.cameraY),
    Number(el.dataset.cameraZoom),
  ]);
  const pt = layerProject(at);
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

async function walk(page: Page, mobile: boolean, at: Point) {
  await tap(page, mobile, at);
  await expect
    .poll(async () => {
      const [x, y] = (await stage(page).getAttribute("data-position"))!
        .split(",")
        .map(Number);
      return Math.hypot(x - at.x, y - at.y);
    })
    .toBeLessThan(0.18);
}

test("Cartoon guest room keeps its door, bed lesson, save and original fallback", async ({
  page,
  isMobile,
}, info) => {
  test.setTimeout(45_000);
  const assets = new Set<string>();
  page.on("response", (response) => {
    const path = new URL(response.url()).pathname;
    if (response.ok() && path.startsWith("/art/guest-room-cartoon/"))
      assets.add(path);
  });
  await seedLobby(page);
  await expect(canvas(page)).not.toHaveAttribute(
    "data-guest-room-art",
    "cartoon",
  );
  const out = process.env.LINGOTRIP_GUEST_CARTOON_EVIDENCE;
  await tap(page, isMobile, { x: 0.23, y: 0.7 }, 0, -35);
  await ready(page, roomId);
  await expect(canvas(page)).toHaveAttribute("data-guest-room-art", "cartoon");
  await expect.poll(() => assets.size).toBe(3);
  await expect(stage(page)).toHaveAttribute("data-position", "4.80,7.45");
  await walk(page, isMobile, { x: 4.8, y: 4.65 });
  if (out)
    await page.screenshot({
      path: out + "/" + info.project.name + "-guest-room.jpg",
      type: "jpeg",
      quality: 78,
    });
  await walk(page, isMobile, { x: 4.8, y: 2.8 });
  await tap(page, isMobile, { x: 1.7, y: 2.1 }, 0, -24);
  const bed = page.getByRole("dialog", {
    name: fixture("guest-room-bed").label!,
    exact: true,
  });
  await expect(bed).toBeVisible();
  await expect(
    bed.getByText(objectHint(roomId, "guest-room-bed")!, { exact: true }),
  ).toBeVisible();
  await bed.getByRole("button", { name: "Đóng", exact: true }).click();
  const location = await stage(page).getAttribute("data-position");
  await page.reload();
  await ready(page, roomId);
  await expect(stage(page)).toHaveAttribute("data-position", location!);
  await expect(canvas(page)).toHaveAttribute("data-guest-room-art", "cartoon");
  assets.clear();
  await page.goto("/?mode=travel&view=classic&visual-style=original");
  await ready(page, roomId);
  await expect(stage(page)).toHaveAttribute("data-position", location!);
  await expect(canvas(page)).not.toHaveAttribute(
    "data-guest-room-art",
    "cartoon",
  );
  expect(assets.size).toBe(0);
  if (out)
    await page.screenshot({
      path: out + "/" + info.project.name + "-original.jpg",
      type: "jpeg",
      quality: 78,
    });
  await walk(page, isMobile, { x: 4.8, y: 4.65 });
  await tap(page, isMobile, { x: 5.76, y: 8.15 }, 0, -37);
  await ready(page, "hotel");
  await expect(stage(page)).toHaveAttribute("data-position", "1.50,1.65");
  await expect(
    page.getByRole("button", { name: "Hồ sơ lữ khách" }),
  ).toContainText("An Nhiên");
  await expect(
    page.getByRole("button", { name: "Túi đồ và hộ chiếu" }),
  ).toContainText("321 CNY");
  await expect
    .poll(() =>
      page.evaluate((key) => {
        const saved = JSON.parse(localStorage.getItem(key) ?? "{}");
        return (saved.profile ?? saved).interactions;
      }, storageKey),
    )
    .toEqual(
      expect.arrayContaining(["hotel-wang", "hotel-guest-room-guest-room-bed"]),
    );
});
