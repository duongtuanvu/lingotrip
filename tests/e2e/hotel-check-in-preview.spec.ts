import { expect, test, type Page } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { worldById } from "../../packages/core/content.ts";
import { fresh } from "../../packages/core/profile.ts";
import type { Point } from "../../packages/core/world.ts";

const directoryName = "Bảng chỉ dẫn các tầng";
const hotel = worldById.get("hotel")!;
const directory = hotel.entities.find(
  (entity) => entity.id === "floor-directory",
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
  await page.goto(
    legacy ? "/?hotel=legacy" : "/?visual-style=cartoon&map-actions=preview",
  );
  await expect(canvas(page)).toHaveAttribute("data-scene", "hotel", {
    timeout: 15_000,
  });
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

test("Wang verifies a fictional reservation, then the guest approaches the card tray and elevator", async ({
  page,
  isMobile,
}, info) => {
  await seedHotel(page);
  await stage(page)
    .getByRole("button", { name: "Tương tác quanh đây", exact: true })
    .click();
  const nearby = page.getByRole("dialog", { name: "Tương tác quanh đây" });
  await nearby
    .getByRole("searchbox", { name: "Tìm điểm quanh đây" })
    .fill("Vương Lệ");
  await nearby.getByRole("button", { name: "Vương Lệ", exact: true }).click();
  const reception = page.getByRole("dialog", { name: "Vương Lệ", exact: true });
  await expect(reception).toBeVisible();
  await reception.getByRole("button", { name: "Bắt đầu hội thoại" }).click();
  await reception
    .getByRole("button", { name: /tôi muốn làm thủ tục trả phòng/i })
    .click();
  await expect(
    reception.getByText("Bạn cần nói mình đến nhận phòng", { exact: true }),
  ).toBeVisible();
  await expect(
    reception.getByRole("button", { name: "Đi đến khay thẻ phòng" }),
  ).toHaveCount(0);
  await reception.getByRole("button", { name: /thử lại/i }).click();
  await reception
    .getByRole("button", { name: /tôi đã đặt một phòng/i })
    .click();
  await reception
    .getByRole("button", { name: /email xác nhận đặt phòng của tôi/i })
    .click();
  const before = await stage(page).getAttribute("data-position");
  const guide = reception.getByRole("button", {
    name: "Đi đến khay thẻ phòng",
  });
  if (isMobile) await guide.tap();
  else await guide.click();
  const tray = page.getByRole("dialog", {
    name: "Khay thẻ phòng",
    exact: true,
  });
  await expect(tray).toBeVisible({ timeout: 12000 });
  await expect(stage(page)).not.toHaveAttribute("data-position", before!);
  const collect = tray.getByRole("button", { name: "Nhận một thẻ phòng mẫu" });
  if (isMobile) await collect.tap();
  else await collect.click();
  await expect(
    tray
      .getByRole("status")
      .filter({ hasText: "Bạn đã nhận một thẻ phòng mẫu." }),
  ).toBeVisible();
  await expect(collect).toHaveCount(0);
  const evidence = process.env.HOTEL_CHECK_IN_EVIDENCE;
  if (evidence)
    await page.screenshot({
      path: evidence + "/" + info.project.name + "-card.jpg",
      type: "jpeg",
      quality: 80,
    });
  await tray.getByRole("button", { name: "Đi đến bảng chọn tầng" }).click();
  const directory = page.getByRole("dialog", {
    name: directoryName,
    exact: true,
  });
  await expect(
    directory.getByRole("group", { name: "Chọn tầng thang máy" }),
  ).toBeVisible();
  const floor = directory.getByRole("button", { name: "Phòng nghỉ (tầng 2)" });
  if (isMobile) await floor.tap();
  else await floor.press("Enter");
  await expect(stage(page)).toHaveAttribute("data-world", "hotel-guest-room", {
    timeout: 12000,
  });
  await expect(stage(page)).toHaveAttribute("data-position", "4.80,7.45");
  const exit = layerProject({ x: 5.76, y: 8.15 });
  await tapProjected(page, isMobile, { x: exit.x, y: exit.y - 37 });
  await expect(stage(page)).toHaveAttribute("data-position", "1.50,1.65");
  await expect(stage(page)).toHaveAttribute("data-world", "hotel");
});
