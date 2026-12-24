import { expect, test, type Page } from "@playwright/test";
import { hotelInterior } from "../../apps/web/src/hotel-interior.ts";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { worldById } from "../../packages/core/content.ts";
import { fresh } from "../../packages/core/profile.ts";
import type { Point } from "../../packages/core/world.ts";

const directoryName = "Bảng chỉ dẫn các tầng";
const hotel = worldById.get("hotel")!;
const directory = hotel.entities.find(
  (entity) => entity.id === "floor-directory",
)!;
const layeredDirectory = hotelInterior(hotel).entities.find(
  (entity) => entity.id === directory.id,
)!;
const stage = (page: Page) =>
  page.getByRole("region", { name: "Thế giới trò chơi" });
const canvas = (page: Page) => stage(page).locator("canvas");

async function seedHotel(page: Page, legacy = false) {
  const guest = fresh("hotel");
  guest.position = legacy
    ? { x: directory.x, y: directory.y }
    : { x: 4.55, y: 6.85 };
  guest.settings.reducedMotion = true;
  await page.addInitScript((profile) => {
    const key = "lingotrip:profile:v1";
    if (!localStorage.getItem(key))
      localStorage.setItem(key, JSON.stringify(profile));
  }, guest);
  await page.goto(legacy ? "/?hotel=legacy" : "/?mode=travel");
  await expect(canvas(page)).toHaveAttribute("data-scene", "hotel");
  await expect(canvas(page)).toHaveAttribute(
    "data-renderer",
    legacy ? "perspective" : "layered",
  );
  if (!legacy)
    await expect(canvas(page)).toHaveAttribute("data-camera-zoom", /\d/);
}

async function tapProjected(page: Page, mobile: boolean, point: Point) {
  const box = (await canvas(page).boundingBox())!;
  const [cx, cy, zoom] = await canvas(page).evaluate((el) => [
    Number(el.dataset.cameraX),
    Number(el.dataset.cameraY),
    Number(el.dataset.cameraZoom),
  ]);
  const x = box.x + box.width / 2 + (point.x - cx) * zoom;
  const y = box.y + box.height / 2 + (point.y - cy) * zoom;
  expect(
    await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.tagName,
      { x, y },
    ),
  ).toBe("CANVAS");
  if (mobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

test("layered floor directory routes through the guest-room door and keeps the return door", async ({
  page,
  isMobile,
}, info) => {
  await seedHotel(page);
  const lift = layerProject(layeredDirectory);
  await tapProjected(page, isMobile, { x: lift.x, y: lift.y - 36 });
  const lesson = page.getByRole("dialog", { name: directoryName, exact: true });
  const chooser = lesson.getByRole("group", { name: "Chọn tầng thang máy" });
  await expect(chooser).toBeVisible();
  await expect(
    lesson.getByText("Chọn tầng để đi đến cửa phòng nghỉ."),
  ).toBeVisible();
  const lobby = chooser.getByRole("button", {
    name: "Sảnh (tầng 1) · Tầng hiện tại",
  });
  await expect(lobby).toBeDisabled();
  await expect(lobby).toHaveAttribute("aria-current", "location");
  const room = chooser.getByRole("button", { name: "Phòng nghỉ (tầng 2)" });
  await expect(room).toBeEnabled();
  await expect(lesson.getByText("Điểm này hiện chỉ để khám phá.")).toHaveCount(
    0,
  );
  const evidence = process.env.LINGOTRIP_ELEVATOR_EVIDENCE;
  if (evidence)
    await page.screenshot({
      path: evidence + "/" + info.project.name + "-elevator.jpg",
      type: "jpeg",
      quality: 80,
    });
  if (isMobile) await room.tap();
  else {
    await room.focus();
    await room.press("Enter");
  }
  await expect(lesson).not.toBeVisible();
  await expect(stage(page)).toHaveAttribute("data-world", "hotel-guest-room", {
    timeout: 12_000,
  });
  await expect(stage(page)).toHaveAttribute("data-position", "4.80,7.45");
  await expect(canvas(page)).toHaveAttribute("data-scene", "hotel-guest-room");
  await expect(canvas(page)).toHaveAttribute("data-camera-zoom", /\d/);
  const exit = layerProject({ x: 5.76, y: 8.15 });
  await tapProjected(page, isMobile, { x: exit.x, y: exit.y - 37 });
  await expect(stage(page)).toHaveAttribute("data-world", "hotel");
  await expect(stage(page)).toHaveAttribute("data-position", "1.50,1.65");
});

test("legacy hotel retains the directory lesson without a floor selector", async ({
  page,
}) => {
  await seedHotel(page, true);
  await stage(page)
    .getByRole("button", { name: "Tương tác quanh đây", exact: true })
    .click();
  const nearby = page.getByRole("dialog", { name: "Tương tác quanh đây" });
  await nearby
    .getByRole("searchbox", { name: "Tìm điểm quanh đây" })
    .fill(directoryName);
  await nearby
    .getByRole("button", { name: directoryName, exact: true })
    .click();
  const lesson = page.getByRole("dialog", { name: directoryName, exact: true });
  await expect(lesson).toBeVisible();
  await expect(
    lesson.getByRole("group", { name: "Chọn tầng thang máy" }),
  ).toHaveCount(0);
  await expect(stage(page)).toHaveAttribute("data-world", "hotel");
});
