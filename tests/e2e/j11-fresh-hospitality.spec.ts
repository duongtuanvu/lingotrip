import { expect, test, type Page } from "@playwright/test";
import {
  hotelFixtureHeight,
  hotelGuestRoomPortal,
  hotelInterior,
} from "../../apps/web/src/hotel-interior.ts";
import {
  hotelGuestRoom,
  hotelGuestRoomPaintHeight,
} from "../../apps/web/src/hotel-guest-room.ts";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { worldById } from "../../packages/core/content.ts";
import type { Point } from "../../packages/core/world.ts";

const freshUrl = "/?life=create&destination=china";
const walkUrl =
  "/?life=walk&destination=china&life-clock=preview&life-phone=preview";
const keys = {
  profile: "lingotrip:life:character:v1:china",
  clock: "lingotrip:life:clock:v1:china",
  wallet: "lingotrip:life:wallet:v1:china",
  walk: "lingotrip:life:walk:v1:china",
  travel: "lingotrip:rpg:inventory:beijing:v1",
  london: "lingotrip:rpg:inventory:london:v1",
};
const keyOrder = Object.values(keys);
const hotel = hotelInterior(worldById.get("hotel")!);
const guestRoom = hotelGuestRoom(worldById.get("hotel-guest-room")!);
const desk = hotel.entities.find(({ id }) => id === "front-desk")!;
const wang = hotel.entities.find(({ id }) => id === "wang")!;
const bed = guestRoom.entities.find(({ id }) => id === "guest-room-bed")!;
const stage = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
const canvas = (page: Page) => stage(page).locator("canvas");
const clock = (page: Page) => page.getByLabel("Thời gian trong game");
const bytes = (page: Page) =>
  page.evaluate(
    (names) => names.map((name) => localStorage.getItem(name)),
    keyOrder,
  );
const read = (page: Page, key: string) =>
  page.evaluate(
    (name) => JSON.parse(localStorage.getItem(name) ?? "null"),
    key,
  );

async function atScene(page: Page, world: string) {
  const board = canvas(page);
  await expect(board).toHaveAttribute("data-scene", world, { timeout: 20000 });
  await expect(board).toHaveAttribute("data-renderer", "layered");
  await expect(board).toHaveAttribute("data-camera-zoom", /\d/u);
}

async function tapPoint(
  page: Page,
  mobile: boolean,
  world: string,
  point: Point,
  lift = 0,
) {
  await atScene(page, world);
  const board = canvas(page);
  await board.scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      board.evaluate(async (el) => {
        const frame = () =>
          [
            el.dataset.cameraX,
            el.dataset.cameraY,
            el.dataset.cameraZoom,
            el.getBoundingClientRect().y,
          ].join(",");
        const before = frame();
        for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
        return frame() === before;
      }),
    )
    .toBe(true);
  const box = (await board.boundingBox())!;
  const view = await board.evaluate((el) => ({
    x: Number(el.dataset.cameraX),
    y: Number(el.dataset.cameraY),
    zoom: Number(el.dataset.cameraZoom),
  }));
  const p = layerProject(point);
  const x = box.x + box.width / 2 + (p.x - view.x) * view.zoom;
  const y = box.y + box.height / 2 + (p.y - view.y - lift) * view.zoom;
  expect(
    await page.evaluate(
      ([x, y]) => document.elementFromPoint(x!, y!)?.tagName,
      [x, y],
    ),
    `${world} target ${point.x},${point.y}`,
  ).toBe("CANVAS");
  if (mobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

async function walkTo(
  page: Page,
  mobile: boolean,
  world: string,
  point: Point,
) {
  await tapPoint(page, mobile, world, point);
  await expect
    .poll(
      async () => {
        const walk = (await read(page, keys.walk))?.walk;
        return walk?.world === world
          ? Math.hypot(walk.position.x - point.x, walk.position.y - point.y)
          : Infinity;
      },
      { timeout: 15000 },
    )
    .toBeLessThan(0.3);
}

test("fresh hospitality earns a wage, books and sleeps once, and resumes in the same room", async ({
  page,
  context,
  isMobile,
  browserName,
}, info) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(freshUrl);
  expect(await bytes(page)).toEqual(keyOrder.map(() => null));
  const studio = page.getByRole("region", { name: "Tạo nhân vật" });
  await studio.getByLabel("Tên hiển thị").fill("An Nhiên");
  await studio.getByLabel("Nghề nghiệp").selectOption("hospitality");
  await studio.getByLabel("Hoàn cảnh khởi đầu").selectOption("settling");
  await studio.getByRole("button", { name: "Lưu nhân vật mới" }).click();
  await studio
    .getByRole("link", { name: "Đi thử với nhân vật đã lưu" })
    .click();
  await atScene(page, "hotel");
  await page.goto(walkUrl);
  await atScene(page, "hotel");
  await expect(clock(page)).toContainText(/Ngày 1.*08:00/u);
  const profile = await read(page, keys.profile);
  expect(profile.character).toMatchObject({
    name: "An Nhiên",
    role: "hospitality",
    beginning: "settling",
  });
  expect(await read(page, keys.wallet)).toBeNull();

  await page
    .getByRole("button", { name: "Chờ đến ca làm tiếp theo", exact: true })
    .click();
  await expect(clock(page)).toContainText(/Ngày 3.*14:00/u);
  await expect
    .poll(async () => (await read(page, keys.clock))?.clock.elapsedMinutes)
    .toBe(3720);

  const wallet = page.getByRole("region", { name: "Ví Life" });
  await wallet.getByRole("button", { name: "Mở ví Life", exact: true }).click();
  await expect(
    wallet.getByRole("status", { name: "Số dư ví Life" }),
  ).toHaveText("0,00 CNY");
  const training = page.getByRole("dialog", { name: "Thực hành với Vương Lệ" });
  const talk = () =>
    tapPoint(page, isMobile, "hotel", wang, hotelFixtureHeight(wang.id) + 8);
  await walkTo(page, isMobile, "hotel", { x: 3.7, y: 6.3 });
  await walkTo(page, isMobile, "hotel", { x: 3.7, y: 4 });
  await talk();
  for (const name of [
    "Nhận ca thực hành",
    "Bắt đầu hội thoại",
    /tôi đã đặt một phòng/u,
    /tra thông tin đặt phòng theo tên của tôi/u,
    "Nhận tiền công",
  ] as const)
    await training
      .getByRole("button", { name, exact: typeof name === "string" })
      .click();
  const wage = {
    id: "life-wage-hotel-wang-training-d3-s840",
    deltaFen: 800,
    afterFen: 800,
  };
  await expect
    .poll(async () => (await read(page, keys.wallet))?.inventory.wallet)
    .toEqual([wage]);
  if (browserName === "chromium")
    await training.screenshot({ path: info.outputPath("wed-wage.png") });
  await training.getByRole("button", { name: "Đóng", exact: true }).click();
  await talk();
  await expect(training).toContainText("Bạn đã nhận tiền công cho ca này.");
  await expect(
    training.getByRole("button", { name: "Nhận tiền công", exact: true }),
  ).toHaveCount(0);
  await training.getByRole("button", { name: "Đóng", exact: true }).click();

  await tapPoint(
    page,
    isMobile,
    "hotel",
    desk,
    hotelFixtureHeight(desk.id) + 8,
  );
  const booking = page.getByRole("dialog", { name: "Đặt phòng tại khách sạn" });
  await expect(booking).toContainText("1 đêm giá 5 CNY trong game.");
  await booking.getByRole("button", { name: "Đặt 1 đêm", exact: true }).click();
  await expect(booking.getByRole("status")).toContainText("12:00 ngày 4");
  const charge = {
    id: "life-expense-hotel-night-d3",
    deltaFen: -500,
    afterFen: 300,
  };
  await expect
    .poll(async () => (await read(page, keys.wallet))?.inventory.wallet)
    .toEqual([wage, charge]);
  const paid = await read(page, keys.wallet);
  await booking.getByRole("button", { name: "Đóng", exact: true }).click();

  await tapPoint(page, isMobile, "hotel", hotelGuestRoomPortal, 29);
  await atScene(page, guestRoom.id);
  await tapPoint(
    page,
    isMobile,
    guestRoom.id,
    bed,
    hotelGuestRoomPaintHeight(bed.id) / 2,
  );
  const rest = page.getByRole("dialog", { name: "Nghỉ tại khách sạn" });
  await rest.getByRole("button", { name: "Nghỉ qua đêm", exact: true }).click();
  await expect(rest.getByRole("status")).toContainText("08:00 ngày 4");
  await expect(clock(page)).toContainText(/Ngày 4.*08:00/u);
  expect((await read(page, keys.clock)).clock.elapsedMinutes).toBe(4800);
  expect(await read(page, keys.wallet)).toEqual(paid);
  await rest.getByRole("button", { name: "Đóng", exact: true }).click();

  const phone = page.getByRole("dialog", { name: "Điện thoại Life" });
  const message = phone.getByRole("article", { name: "Tin nhắn từ Vương Lệ" });
  const openPhone = () =>
    page.getByRole("button", { name: "Điện thoại", exact: true }).click();
  await openPhone();
  await expect(message).toContainText("我房间的浴室没有热水。");
  await message
    .getByRole("button", { name: "Đánh dấu đã đọc", exact: true })
    .click();
  await expect(message).toContainText("Đã đọc");
  await phone.getByRole("button", { name: "Đóng", exact: true }).click();

  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await atScene(page, guestRoom.id);
  await expect
    .poll(() =>
      page.evaluate(() => Boolean(navigator.serviceWorker.controller)),
    )
    .toBe(true);
  const online = await bytes(page);
  expect(JSON.parse(online[3]!).walk.world).toBe(guestRoom.id);
  expect(online.slice(4)).toEqual([null, null]);
  expect(await read(page, keys.profile)).toEqual(profile);
  if (browserName !== "chromium") {
    await openPhone();
    await expect(message).toContainText("Đã đọc");
    expect(await bytes(page)).toEqual(online);
    return;
  }

  await context.setOffline(true);
  try {
    const navigation = await page.reload();
    expect(navigation?.fromServiceWorker()).toBe(true);
    await expect.poll(() => page.evaluate(() => navigator.onLine)).toBe(false);
    await atScene(page, guestRoom.id);
    await expect(clock(page)).toContainText(/Ngày 4.*08:00/u);
    expect(await bytes(page)).toEqual(online);
    await openPhone();
    await expect(message).toContainText("Đã đọc");
    await phone.getByRole("button", { name: "Đóng", exact: true }).click();
    await page
      .getByRole("button", { name: "Chờ 15 phút", exact: true })
      .click();
    await expect(clock(page)).toContainText(/Ngày 4.*08:15/u);
    const resumed = await bytes(page);
    expect(JSON.parse(resumed[1]!).clock.elapsedMinutes).toBe(4815);
    expect(resumed.filter((_, index) => index !== 1)).toEqual(
      online.filter((_, index) => index !== 1),
    );
    expect((await page.reload())?.fromServiceWorker()).toBe(true);
    await atScene(page, guestRoom.id);
    await expect(clock(page)).toContainText(/Ngày 4.*08:15/u);
    expect(await bytes(page)).toEqual(resumed);
    await stage(page).screenshot({
      path: info.outputPath("thu-room-offline.png"),
    });
  } finally {
    await context.setOffline(false);
  }
});
