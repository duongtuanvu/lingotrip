import { expect, test, type Locator, type Page } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { designMarketFloor } from "../../apps/web/src/market-floor-plan.ts";
import { worldById } from "../../packages/core/content.ts";
import type { Point } from "../../packages/core/world.ts";
import { travelFromHotelToFreshMarket } from "./helpers/j11-logistics-route.ts";
import { clearWordCard } from "./helpers/life-object.ts";

const preview =
  "/?life=walk&destination=china&life-clock=preview&life-story=preview";
const studio = "/?life=create&destination=china";
const clockKey = "lingotrip:life:clock:v1:china";
const profileKey = "lingotrip:life:character:v1:china";
const wageKey = "lingotrip:life:wallet:v1:china";
const shiftKey = "lingotrip:life:career:logistics:v2:china";
const oldShiftKey = "lingotrip:life:career:logistics:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const londonKey = "lingotrip:rpg:inventory:london:v1";
const market = designMarketFloor(worldById.get("market")!);
function item(id: string) {
  const result = market.entities.find((entity) => entity.id === id);
  if (!result) throw Error(`Missing market entity: ${id}`);
  return result;
}
const vendor = item("sun");
const packing = item("packing-station");
const scale = item("market-scale");
const path = [
  { x: 9.25, y: 9.85 },
  { x: 11.85, y: 10.65 },
  { x: 14.85, y: 10.0 },
];
const ui = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life", exact: true });
const canvas = (page: Page) => ui(page).locator("canvas");
const shop = (page: Page) =>
  page.getByRole("region", { name: "Thực hành logistics ở chợ", exact: true });
const clock = (page: Page) => page.getByLabel("Thời gian trong game");
const button = (parent: Page | Locator, name: string) =>
  parent.getByRole("button", { name, exact: true });
const closeShop = (page: Page, mobile: boolean) =>
  press(button(shop(page), "Đóng"), mobile);
const references = (page: Page, keys: string[]) =>
  page.evaluate((keys) => keys.map((key) => localStorage.getItem(key)), keys);
async function saved(page: Page, key: string) {
  const [value] = await references(page, [key]);
  return JSON.parse(value ?? "null");
}
async function press(control: Locator, mobile: boolean) {
  if (mobile) await control.tap();
  else await control.click();
}

async function tap(page: Page, mobile: boolean, to: Point, lift = 0) {
  const view = canvas(page);
  await expect(view).toHaveAttribute("data-scene", "market");
  await expect(view).toHaveAttribute("data-renderer", "layered");
  await expect(view).toHaveAttribute("data-camera-zoom", /\d/u);
  await view.scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      view.evaluate(async (el) => {
        const frame = () => {
          const r = el.getBoundingClientRect();
          return [
            el.dataset.cameraX,
            el.dataset.cameraY,
            el.dataset.cameraZoom,
            r.x,
            r.y,
            r.width,
            r.height,
          ].join(",");
        };
        const before = frame();
        for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
        return frame() === before;
      }),
    )
    .toBe(true);
  const projected = layerProject(to);
  const at = await view.evaluate(
    (el, { projected, lift }) => {
      const r = el.getBoundingClientRect();
      const zoom = Number(el.dataset.cameraZoom);
      return {
        x:
          r.x + r.width / 2 + (projected.x - Number(el.dataset.cameraX)) * zoom,
        y:
          r.y +
          r.height / 2 +
          (projected.y - lift - Number(el.dataset.cameraY)) * zoom,
      };
    },
    { projected, lift },
  );
  await clearWordCard(page, at);
  expect(
    await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.tagName,
      at,
    ),
  ).toBe("CANVAS");
  if (mobile) await page.touchscreen.tap(at.x, at.y);
  else await page.mouse.click(at.x, at.y);
}
async function walk(page: Page, mobile: boolean, points: Point[]) {
  for (const point of points) {
    await tap(page, mobile, point);
    await expect
      .poll(
        async () => {
          const [x, y] = ((await ui(page).getAttribute("data-position")) ?? "")
            .split(",")
            .map(Number);
          return Math.hypot(x - point.x, y - point.y);
        },
        { timeout: 15_000 },
      )
      .toBeLessThan(0.24);
  }
}

const phase = (page: Page, day: number, stage: string, product: string) =>
  expect
    .poll(() => saved(page, shiftKey))
    .toMatchObject({ version: 2, day, phase: stage, product });
function receipts(count: number) {
  return Array.from({ length: count }, (_, index) => ({
    id: `life-wage-logistics-day-${index + 1}`,
    deltaFen: 600,
    afterFen: 600 * (index + 1),
  }));
}
const walletCount = (page: Page, count: number) =>
  expect
    .poll(() => saved(page, wageKey))
    .toMatchObject({
      inventory: {
        fen: 600 * count,
        wallet: receipts(count),
        applied: receipts(count).map(({ id }) => id),
      },
    });

async function newProfile(page: Page, mobile: boolean) {
  // Fresh Playwright context. No init scripts, storage fixtures, developer
  // actions or clock seeds: these reads prove the start is genuinely blank.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(studio);
  expect(
    await references(page, [
      profileKey,
      clockKey,
      wageKey,
      shiftKey,
      oldShiftKey,
    ]),
  ).toEqual([null, null, null, null, null]);
  await page.getByLabel("Tên hiển thị").fill("Lữ khách An");
  await page.getByLabel("Nghề nghiệp").selectOption("logistics");
  await page.getByLabel("Hoàn cảnh khởi đầu").selectOption("settling");
  await page.getByLabel("Mục tiêu").selectOption("career");
  await press(button(page, "Lưu nhân vật mới"), mobile);
  await expect(page.getByRole("status")).toContainText(
    "Đã lưu nhân vật trên thiết bị này.",
  );
  const profile = await saved(page, profileKey);
  expect(profile).toMatchObject({
    version: 1,
    revision: 1,
    character: {
      name: "Lữ khách An",
      destination: "china",
      role: "logistics",
      beginning: "settling",
      goal: "career",
    },
  });
  // Studio's default preview link does not carry experimental flags.
  await page.goto(preview);
  await expect(canvas(page)).toHaveAttribute("data-scene", "hotel");
  await expect(clock(page)).toContainText(/Ngày 1.*Thứ hai.*08:00/iu);
}

async function earnOneShift(page: Page, mobile: boolean, day: 1 | 2) {
  const product = day === 1 ? "salt" : "sugar";
  const vietnamese = day === 1 ? "muối" : "đường trắng";
  await tap(page, mobile, vendor, 34);
  await expect(shop(page).locator("..")).toHaveClass("life-action-dock");
  const accept = button(shop(page), "Nhận yêu cầu đóng gói");
  await expect(accept).toBeInViewport();
  await press(accept, mobile);
  await phase(page, day, "accepted", product);
  await closeShop(page, mobile);
  await walk(page, mobile, path);
  await tap(page, mobile, packing, 19);
  await press(button(shop(page), day === 1 ? "盐" : "白糖"), mobile);
  await phase(page, day, "labeled", product);
  await expect(canvas(page)).toHaveAttribute(
    "data-life-logistics-parcel",
    product,
  );
  await closeShop(page, mobile);

  // Reload mid-shift, not from a prepared fixture.
  await page.reload();
  await expect(canvas(page)).toHaveAttribute("data-scene", "market");
  await expect(canvas(page)).toHaveAttribute(
    "data-life-logistics-parcel",
    product,
  );
  await phase(page, day, "labeled", product);

  if (day === 2) {
    await walk(page, mobile, [path[2]]);
    await tap(page, mobile, scale, 19);
    await expect(shop(page)).toContainText("túi đường trắng nặng 500 g");
    await press(button(shop(page), "250 g"), mobile);
    await expect(shop(page).getByRole("status")).toContainText(
      "Khối lượng chưa đúng",
    );
    await phase(page, day, "labeled", product);
    await walletCount(page, 1);
    await press(button(shop(page), "500 g"), mobile);
    await phase(page, day, "weighed", product);
    await expect(shop(page)).toContainText("Túi đường trắng đã đủ 500 g");
    await closeShop(page, mobile);
  }

  await walk(page, mobile, [...path].reverse());
  await tap(page, mobile, vendor, 34);
  await press(
    button(shop(page), `Bàn giao một túi ${vietnamese} cho Tôn Mỹ`),
    mobile,
  );
  await phase(page, day, "handed-off", product);
  await expect(shop(page)).toContainText("Bạn đã bàn giao xong");
  await expect(canvas(page)).not.toHaveAttribute(
    "data-life-logistics-parcel",
    product,
  );
  await closeShop(page, mobile);

  await tap(page, mobile, vendor, 34);
  const pay = button(shop(page), `Nhận 6 CNY tiền công ca ngày ${day}`);
  await expect(pay).toBeVisible();
  if (day === 1) expect(await references(page, [wageKey])).toEqual([null]);
  else await walletCount(page, 1);
  await press(pay, mobile);
  await expect(shop(page).getByRole("status")).toContainText(
    "Ví Life đã ghi nhận 6 CNY",
  );
  await walletCount(page, day);
  await expect(pay).toHaveCount(0);
  await closeShop(page, mobile);
}

test("fresh Life logistics uses real doors, two distinct paid shifts and voluntary waiting across days", async ({
  page,
  isMobile,
  browserName,
}, info) => {
  test.setTimeout(240_000);
  await newProfile(page, isMobile);
  const stableKeys = [profileKey, oldShiftKey, travelKey, londonKey];
  const preserved = await references(page, stableKeys);
  expect(await references(page, [clockKey, wageKey, shiftKey])).toEqual([
    null,
    null,
    null,
  ]);

  await travelFromHotelToFreshMarket(page, isMobile);
  await expect(canvas(page)).toHaveAttribute("data-scene", "market");
  await expect(clock(page)).toContainText(/Ngày 1.*Thứ hai.*08:00/iu);
  // The actual Hutong door lands on a safe tile in front of the staffed row.
  await expect(ui(page)).toHaveAttribute("data-position", "7.25,8.25");
  const next = button(page, "Chờ đến ca làm tiếp theo");
  const wait = button(page, "Chờ 15 phút");
  await expect(next).toHaveCount(0);
  await earnOneShift(page, isMobile, 1);
  const [day1Paid] = await references(page, [wageKey]);

  for (let n = 1; n <= 15; n++) {
    await press(wait, isMobile);
    const minutes = 480 + n * 15;
    const hour = Math.floor(minutes / 60)
      .toString()
      .padStart(2, "0");
    const minute = (minutes % 60).toString().padStart(2, "0");
    await expect(clock(page)).toContainText(`${hour}:${minute}`);
  }
  await expect(clock(page)).toContainText(/Ngày 1.*11:45/u);
  const beforeWarning = await references(page, [clockKey, wageKey, shiftKey]);
  const warning = page.getByRole("group", {
    name: "Chờ qua mốc ca",
    exact: true,
  });
  await press(wait, isMobile);
  await expect(warning).toContainText(
    "Khoảng chờ này sẽ làm kết thúc ca đang diễn ra.",
  );
  expect(await references(page, [clockKey, wageKey, shiftKey])).toEqual(
    beforeWarning,
  );
  await press(button(warning, "Không chờ"), isMobile);
  await expect(warning).toHaveCount(0);
  await expect(clock(page)).toContainText(/Ngày 1.*11:45/u);
  expect(await references(page, [clockKey, wageKey, shiftKey])).toEqual(
    beforeWarning,
  );

  await press(wait, isMobile);
  await press(button(warning, "Xác nhận chờ"), isMobile);
  await expect(clock(page)).toContainText(/Ngày 1.*12:00/u);
  await expect
    .poll(() => saved(page, clockKey))
    .toMatchObject({ clock: { elapsedMinutes: 720 } });
  await expect(next).toBeEnabled();
  await press(next, isMobile);
  await expect(clock(page)).toContainText(/Ngày 2.*Thứ ba.*08:00/iu);
  await expect
    .poll(() => saved(page, clockKey))
    .toMatchObject({ clock: { elapsedMinutes: 1920 } });
  await expect(next).toHaveCount(0);
  expect(await references(page, [wageKey])).toEqual([day1Paid]);

  await earnOneShift(page, isMobile, 2);
  const completed = await references(page, [clockKey, wageKey, shiftKey]);
  expect(completed[1]).not.toBe(day1Paid);
  await page.reload();
  await expect(canvas(page)).toHaveAttribute("data-scene", "market");
  await expect(clock(page)).toContainText(/Ngày 2.*Thứ ba.*08:00/iu);
  await tap(page, isMobile, vendor, 34);
  await expect(shop(page)).toContainText("Bạn đã bàn giao xong");
  await expect(
    button(shop(page), "Nhận 6 CNY tiền công ca ngày 1"),
  ).toHaveCount(0);
  await expect(
    button(shop(page), "Nhận 6 CNY tiền công ca ngày 2"),
  ).toHaveCount(0);
  await walletCount(page, 2);
  expect(await references(page, [clockKey, wageKey, shiftKey])).toEqual(
    completed,
  );
  expect(await references(page, stableKeys)).toEqual(preserved);
  if (browserName === "chromium")
    await shop(page).screenshot({
      path: info.outputPath("fresh-logistics-tuesday.png"),
      scale: "css",
    });
});
