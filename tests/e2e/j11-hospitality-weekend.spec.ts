import { expect, test, type Page } from "@playwright/test";
import { dongchengStreet } from "../../apps/web/src/dongcheng-street.ts";
import { hotelInsideDoor } from "../../apps/web/src/hotel-interior.ts";
import { layerUnproject } from "../../apps/web/src/layered-market.ts";
import { worldById } from "../../packages/core/content.ts";
import type { World } from "../../packages/core/world.ts";
import {
  atScene,
  bytes,
  canvas,
  clock,
  freshHospitalityStay,
  guestRoom,
  hotel,
  keys,
  read,
  tapPoint,
  walkTo,
  walkUrl,
} from "./helpers/j11-hospitality.ts";

const street = dongchengStreet(worldById.get("dongcheng")!);
const portal = (world: World, id: string, target: string) => {
  const item = world.entities.find(
    (entity) =>
      entity.id === id && entity.kind === "portal" && entity.target === target,
  );
  if (!item) throw new Error(`Missing ${world.id} → ${target} portal`);
  return item;
};

async function closeShiftWithWaits(page: Page, day: number) {
  const advance = page.getByRole("button", {
    name: "Chờ 15 phút",
    exact: true,
  });
  const confirm = page.getByRole("button", {
    name: "Xác nhận chờ",
    exact: true,
  });
  for (let i = 1; i <= 16; i++) {
    await advance.click();
    if (i === 16) {
      await expect(confirm).toBeVisible();
      await confirm.click();
    }
    await expect
      .poll(async () => (await read(page, keys.clock))?.clock.elapsedMinutes)
      .toBe((day - 1) * 1440 + 840 + i * 15);
  }
}

async function tapBadge(page: Page, mobile: boolean, attribute: string) {
  const board = canvas(page);
  await expect(board).toHaveAttribute(attribute, /,/u);
  const [x, y] = (await board.getAttribute(attribute))!.split(",").map(Number);
  return tapPoint(page, mobile, "beihai", layerUnproject({ x, y }));
}

test("a fresh hospitality player can postpone and then return a real shuttle in the Saturday park outing", async ({
  page,
  isMobile,
  browserName,
}, info) => {
  test.setTimeout(180000);
  const { paid, profile } = await freshHospitalityStay(
    page,
    isMobile,
    browserName,
    info,
    walkUrl + "&life-badminton=preview",
  );
  const nextShift = page.getByRole("button", {
    name: "Chờ đến ca làm tiếp theo",
    exact: true,
  });
  await nextShift.click();
  await expect(clock(page)).toContainText(/Ngày 4.*14:00/u);
  await closeShiftWithWaits(page, 4);
  await nextShift.click();
  await expect(clock(page)).toContainText(/Ngày 5.*14:00/u);
  await closeShiftWithWaits(page, 5);
  await nextShift.click();
  await expect(clock(page)).toContainText(/Ngày 6.*14:00/u);
  await closeShiftWithWaits(page, 6);
  await expect(clock(page)).toContainText(/Ngày 6.*18:00/u);
  expect((await read(page, keys.clock)).clock.elapsedMinutes).toBe(8280);
  expect(await read(page, keys.wallet)).toEqual(paid);

  for (const point of [
    { x: 4.4, y: 4.25 },
    { x: 4.8, y: 6.25 },
  ])
    await walkTo(page, isMobile, guestRoom.id, point);
  await tapPoint(
    page,
    isMobile,
    guestRoom.id,
    portal(guestRoom, "leave-guest-room", "hotel"),
    29,
  );
  await atScene(page, "hotel");

  for (const point of [
    { x: 2.8, y: 4.05 },
    { x: 3.8, y: 6.65 },
    { x: 4.75, y: 8.75 },
  ])
    await walkTo(page, isMobile, hotel.id, point);
  await tapPoint(
    page,
    isMobile,
    hotel.id,
    portal(hotel, "leave-lobby", "dongcheng"),
    hotelInsideDoor.height * 0.62,
  );
  await atScene(page, "dongcheng");

  for (const point of [
    { x: 9.0, y: 5.6 },
    { x: 8.75, y: 6.25 },
    { x: 8.75, y: 8.8 },
    { x: 10.6, y: 9.4 },
  ])
    await walkTo(page, isMobile, street.id, point);
  await tapPoint(
    page,
    isMobile,
    street.id,
    portal(street, "to-park", "beihai"),
    29,
  );
  await atScene(page, "beihai");

  // The same date/wage/profile must survive a voluntary outing without hidden rewards.
  const stable = (snapshot: (string | null)[]) =>
    snapshot.filter((_, i) => i !== 3);
  const baseline = stable(await bytes(page));
  const panel = page.getByRole("region", {
    name: "Tập cầu lông ở Bắc Hải",
    exact: true,
  });
  const start = panel.getByRole("button", { name: "Bắt đầu tập", exact: true });
  const close = panel.getByRole("button", { name: "Đóng", exact: true });
  const returnShuttle = panel.getByRole("button", {
    name: "Trả cầu",
    exact: true,
  });
  const partner = "data-life-badminton-partner-badge";
  await tapBadge(page, isMobile, partner);
  await expect(start).toBeEnabled();
  await close.click();
  await expect(panel).toHaveCount(0);
  expect(stable(await bytes(page))).toEqual(baseline);

  await tapBadge(page, isMobile, partner);
  await start.click();
  await expect(canvas(page)).toHaveAttribute("data-life-badminton-rally", "1");
  await expect(returnShuttle).toBeDisabled();
  await tapBadge(page, isMobile, "data-life-badminton-target");
  await expect(returnShuttle).toBeEnabled({ timeout: 18000 });
  if (browserName === "chromium")
    await canvas(page).screenshot({
      path: info.outputPath("sat-park-court.png"),
      scale: "css",
    });
  await returnShuttle.click();
  await expect(panel.getByRole("status")).toContainText(/đã trả được 1 lượt/u);
  await panel
    .getByRole("button", { name: "Nghỉ tại đây", exact: true })
    .click();
  await expect(panel.getByRole("status")).toContainText(
    /đã trả được 1\/3 lượt/u,
  );
  if (browserName === "chromium")
    await panel.screenshot({ path: info.outputPath("sat-park-rally.png") });
  await close.click();
  await page.reload();
  await atScene(page, "beihai");
  await expect(panel).toHaveCount(0);
  await expect(clock(page)).toContainText(/Ngày 6.*18:00/u);
  expect(stable(await bytes(page))).toEqual(baseline);
  expect(await read(page, keys.wallet)).toEqual(paid);
  expect(await read(page, keys.profile)).toEqual(profile);
});
