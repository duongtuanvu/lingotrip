import { expect, test, type Page } from "@playwright/test";
import {
  hotelFixtureHeight,
  hotelInterior,
} from "../../apps/web/src/hotel-interior.ts";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { worldById } from "../../packages/core/content.ts";
import type { Point } from "../../packages/core/world.ts";

const keys = {
  character: "lingotrip:life:character:v1:china",
  walk: "lingotrip:life:walk:v1:china",
  clock: "lingotrip:life:clock:v1:china",
  wallet: "lingotrip:life:wallet:v1:china",
  checkout: "lingotrip:life:career:v1:china:hotel-checkout",
  late: "lingotrip:life:career:v1:china:hotel-late-checkout",
  travel: "lingotrip:rpg:inventory:beijing:v1",
};
const trainingDay = 3;
const travelSentinel = "unchanged-travel-inventory";
const entities = hotelInterior(worldById.get("hotel")!).entities;
const wang = entities.find(({ id }) => id === "wang")!;
const serviceBoard = entities.find(({ id }) => id === "guest-services")!;
const lobby = { x: 6.15, y: 3.95 };
const eastAisle = { x: 8.85, y: 3.43 };
const stagedCanvas = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" }).locator("canvas");
const frontDesk = (page: Page) =>
  page.getByRole("dialog", { name: "Thực hành với Vương Lệ" });
const stores = (page: Page, key: string) =>
  page.evaluate((name) => localStorage.getItem(name), key);

async function startAtHotel(page: Page) {
  await page.addInitScript(
    ({ keys, travelSentinel, trainingDay }) => {
      const initialize = (key: string, value: unknown) => {
        if (localStorage.getItem(key) === null)
          localStorage.setItem(key, JSON.stringify(value));
      };
      initialize(keys.character, {
        version: 1,
        revision: 1,
        character: {
          destination: "china",
          look: "traveler-male",
          role: "hospitality",
          beginning: "settling",
          goal: "career",
          name: "Lữ khách An",
        },
      });
      initialize(keys.walk, {
        version: 1,
        walk: { world: "hotel", position: { x: 3.7, y: 4 } },
      });
      initialize(keys.clock, {
        version: 1,
        destination: "china",
        clock: { version: 1, elapsedMinutes: (trainingDay - 1) * 1440 + 840 },
      });
      // Non-Life isolation probe only. No wages, career progress or booking is seeded.
      initialize(keys.travel, travelSentinel);
    },
    { keys, travelSentinel, trainingDay },
  );
  await page.goto("/?life=walk&destination=china");
}

async function tapAt(page: Page, mobile: boolean, point: Point, lift = 0) {
  const canvas = stagedCanvas(page);
  await expect(canvas).toBeAttached();
  await canvas.scrollIntoViewIfNeeded();
  await expect(canvas).toHaveAttribute("data-scene", "hotel");
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await expect(canvas).toHaveAttribute("data-camera-zoom", /\d/);
  const box = (await canvas.boundingBox())!;
  const camera = await canvas.evaluate((el) => {
    const stage = el as HTMLCanvasElement;
    return {
      x: Number(stage.dataset.cameraX),
      y: Number(stage.dataset.cameraY),
      zoom: Number(stage.dataset.cameraZoom),
    };
  });
  const projected = layerProject(point);
  const x = box.x + box.width / 2 + (projected.x - camera.x) * camera.zoom;
  const y =
    box.y + box.height / 2 + (projected.y - lift - camera.y) * camera.zoom;
  expect(x).toBeGreaterThan(box.x);
  expect(x).toBeLessThan(box.x + box.width);
  expect(y).toBeGreaterThan(box.y);
  expect(y).toBeLessThan(box.y + box.height);
  if (mobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

async function walkTo(page: Page, mobile: boolean, point: Point) {
  await tapAt(page, mobile, point);
  await expect
    .poll(async () => {
      const saved = JSON.parse((await stores(page, keys.walk)) ?? "null")?.walk;
      return saved?.world === "hotel"
        ? Math.hypot(saved.position.x - point.x, saved.position.y - point.y)
        : Infinity;
    })
    .toBeLessThan(0.2);
}

test("paid hotel training unlocks standard checkout and then late checkout through the physical lobby", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(110_000);
  await startAtHotel(page);
  for (const key of [keys.wallet, keys.checkout, keys.late])
    expect(await stores(page, key)).toBeNull();
  const activeClock = await stores(page, keys.clock);
  const travel = await stores(page, keys.travel);
  expect(travel).toBe(JSON.stringify(travelSentinel));

  const wallet = page.getByRole("region", { name: "Ví Life" });
  await wallet.getByRole("button", { name: "Mở ví Life" }).click();
  await expect(
    wallet.getByRole("status", { name: "Số dư ví Life" }),
  ).toHaveText("0,00 CNY");
  const talk = () =>
    tapAt(page, isMobile, wang, hotelFixtureHeight(wang.id) + 8);
  const modal = frontDesk(page);
  const checkoutButton = modal.getByRole("button", {
    name: "Làm ca trả phòng",
    exact: true,
  });
  const lateButton = modal.getByRole("button", {
    name: "Xử lý yêu cầu trả phòng muộn",
    exact: true,
  });
  const standard = modal.getByRole("region", {
    name: "Ca lễ tân: khách trả phòng",
  });
  const late = modal.getByRole("region", { name: "Ca lễ tân: trả phòng muộn" });
  const close = (panel: typeof modal) =>
    panel.getByRole("button", { name: "Đóng", exact: true }).click();
  const stage = (key: string, value: string) =>
    expect
      .poll(async () => JSON.parse((await stores(page, key)) ?? "null"))
      .toMatchObject({
        version: 1,
        trainingDay,
        stage: value,
      });

  await talk();
  await expect(modal).toBeVisible();
  await expect(checkoutButton).toHaveCount(0);
  await expect(lateButton).toHaveCount(0);
  await modal.getByRole("button", { name: "Nhận ca thực hành" }).click();
  await modal.getByRole("button", { name: "Bắt đầu hội thoại" }).click();
  await modal.getByRole("button", { name: /tôi đã đặt một phòng/ }).click();
  await modal
    .getByRole("button", { name: /tra thông tin đặt phòng theo tên của tôi/ })
    .click();
  await expect(checkoutButton).toHaveCount(0);
  await modal
    .getByRole("button", { name: "Nhận tiền công", exact: true })
    .click();
  await expect(checkoutButton).toBeVisible();
  await expect(lateButton).toHaveCount(0);
  const paidWallet = await stores(page, keys.wallet);
  expect(JSON.parse(paidWallet ?? "null")?.inventory).toMatchObject({
    fen: 800,
    applied: ["life-wage-hotel-wang-training-d3-s840"],
    wallet: [
      {
        id: "life-wage-hotel-wang-training-d3-s840",
        deltaFen: 800,
        afterFen: 800,
      },
    ],
  });

  await checkoutButton.click();
  await standard
    .getByRole("button", {
      name: /sẽ làm thủ tục trả phòng cho quý khách ngay/,
    })
    .click();
  await expect(standard.getByRole("status")).toContainText(
    "chỉ nói khách sắp đi",
  );
  expect(await stores(page, keys.checkout)).toBeNull();
  await standard
    .getByRole("button", { name: /hay chỉ ra ngoài một lát/ })
    .click();
  await stage(keys.checkout, "request-card");
  await standard.getByRole("button", { name: "Để sau", exact: true }).click();
  await expect(lateButton).toHaveCount(0);

  await page.reload();
  await talk();
  await checkoutButton.click();
  await expect(standard).toContainText("Bước 2 / 2");
  await standard
    .getByRole("button", { name: /đưa lại thẻ phòng cho tôi/ })
    .click();
  await stage(keys.checkout, "completed");
  const checkedOut = await stores(page, keys.checkout);
  await standard
    .getByRole("button", { name: "Quay lại Vương Lệ", exact: true })
    .click();
  await expect(lateButton).toBeVisible();
  expect(await stores(page, keys.late)).toBeNull();
  await lateButton.click();
  await late.getByRole("button", { name: "Nhận yêu cầu của khách" }).click();
  await stage(keys.late, "requested");
  await expect(
    late.getByRole("button", { name: "Đồng ý cho khách trả phòng lúc 15:00" }),
  ).toHaveCount(0);
  await close(modal);

  await walkTo(page, isMobile, lobby);
  await walkTo(page, isMobile, eastAisle);
  await tapAt(
    page,
    isMobile,
    serviceBoard,
    hotelFixtureHeight(serviceBoard.id) + 8,
  );
  const policy = page.getByRole("dialog", { name: "Bảng dịch vụ khách sạn" });
  await expect(policy).toContainText("12:00");
  await expect(policy).toContainText("14:00");
  await policy
    .getByRole("button", { name: "Đã kiểm tra giờ trả phòng" })
    .click();
  await stage(keys.late, "policy-read");
  await close(policy);

  await page.reload();
  await stage(keys.late, "policy-read");
  await walkTo(page, isMobile, lobby);
  await talk();
  await lateButton.click();
  await late
    .getByRole("button", { name: "Đồng ý cho khách trả phòng lúc 15:00" })
    .click();
  await expect(late.getByRole("status")).toContainText("15:00 muộn hơn");
  await stage(keys.late, "policy-read");
  await late
    .getByRole("button", {
      name: "Hẹn trả phòng chậm nhất 14:00 và hướng dẫn gửi hành lý",
    })
    .click();
  const completion = "Đã xác nhận cách xử lý yêu cầu trả phòng muộn.";
  await expect(late.getByRole("status")).toContainText(completion);
  await stage(keys.late, "completed");
  const checkedOutLate = await stores(page, keys.late);

  await page.reload();
  await talk();
  await lateButton.click();
  await expect(late.getByRole("status")).toContainText(completion);
  await expect(
    late.getByRole("button", { name: "Nhận yêu cầu của khách" }),
  ).toHaveCount(0);
  expect(await stores(page, keys.late)).toBe(checkedOutLate);
  expect(await stores(page, keys.checkout)).toBe(checkedOut);
  expect(await stores(page, keys.wallet)).toBe(paidWallet);
  expect(await stores(page, keys.clock)).toBe(activeClock);
  expect(await stores(page, keys.travel)).toBe(travel);
});
