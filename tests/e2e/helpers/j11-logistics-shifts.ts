import { expect, type Locator, type Page } from "@playwright/test";
import { layerProject } from "../../../apps/web/src/layered-market.ts";
import { designMarketFloor } from "../../../apps/web/src/market-floor-plan.ts";
import { worldById } from "../../../packages/core/content.ts";
import type { Point } from "../../../packages/core/world.ts";
import { travelFromHotelToFreshMarket } from "./j11-logistics-route.ts";
import { clearWordCard } from "./life-object.ts";

const preview =
  "/?life=walk&destination=china&life-clock=preview&life-story=preview&life-weekly-pay=preview";
const studio = "/?life=create&destination=china";
const clockKey = "lingotrip:life:clock:v1:china";
const profileKey = "lingotrip:life:character:v1:china";
const wageKey = "lingotrip:life:wallet:v1:china";
const shiftKey = "lingotrip:life:career:logistics:v2:china";
const oldShiftKey = "lingotrip:life:career:logistics:v1:china";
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
/** Create a blank Life profile via Studio, then actually enter the market from the hotel. */
export async function startFreshLogisticsWeek(page: Page, mobile: boolean) {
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
  await travelFromHotelToFreshMarket(page, mobile);
  await expect(clock(page)).toContainText(/Ngày 1.*Thứ hai.*08:00/iu);
  await expect(ui(page)).toHaveAttribute("data-position", "7.25,8.25");
}

/** Tap the actual market NPC from the arrival point or the previous shift's endpoint. */
export async function atFreshSun(page: Page, mobile: boolean) {
  await tap(page, mobile, vendor, 34);
  await expect(shop(page)).toBeVisible();
}

/** Play one complete shift without seeding its career record or wages. */
export async function completeFreshLogisticsShift(
  page: Page,
  mobile: boolean,
  day: number,
  { claim }: { claim: boolean },
) {
  const salt = day % 2 === 1;
  const product = salt ? "salt" : "sugar";
  const vietnamese = salt ? "muối" : "đường trắng";
  await expect(clock(page)).toContainText(
    new RegExp(`Ngày ${day} ·.*08:00`, "u"),
  );
  const beforeWage = await references(page, [wageKey]);
  await atFreshSun(page, mobile);
  await press(button(shop(page), "Nhận yêu cầu đóng gói"), mobile);
  await phase(page, day, "accepted", product);
  await closeShop(page, mobile);
  await walk(page, mobile, path);
  await tap(page, mobile, packing, 19);
  await press(button(shop(page), salt ? "盐" : "白糖"), mobile);
  await phase(page, day, "labeled", product);
  await expect(canvas(page)).toHaveAttribute(
    "data-life-logistics-parcel",
    product,
  );
  await closeShop(page, mobile);

  if (!salt) {
    await walk(page, mobile, [path[2]]);
    await tap(page, mobile, scale, 19);
    await expect(shop(page)).toContainText("túi đường trắng nặng 500 g");
    await press(button(shop(page), "500 g"), mobile);
    await phase(page, day, "weighed", product);
    await expect(shop(page)).toContainText("Túi đường trắng đã đủ 500 g");
    await closeShop(page, mobile);
  }

  await walk(page, mobile, [...path].reverse());
  await atFreshSun(page, mobile);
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

  // Completion cannot pay by itself: only the separate claim is allowed to credit.
  expect(await references(page, [wageKey])).toEqual(beforeWage);
  if (!claim) return;

  await atFreshSun(page, mobile);
  const pay = button(shop(page), `Nhận 6 CNY tiền công ca ngày ${day}`);
  await expect(pay).toBeVisible();
  await press(pay, mobile);
  await expect(shop(page).getByRole("status")).toContainText(
    "Ví Life đã ghi nhận 6 CNY",
  );
  const id = `life-wage-logistics-day-${day}`;
  await expect
    .poll(async () => {
      const wallet = await saved(page, wageKey);
      return wallet?.inventory?.wallet?.filter(
        (entry: { id: string }) => entry.id === id,
      );
    })
    .toEqual([expect.objectContaining({ id, deltaFen: 600 })]);
  await expect(pay).toHaveCount(0);
  await closeShop(page, mobile);
}

/** Explicitly finish the current window; then employ the route-specific next-shift control. */
export async function waitForNextLogisticsWorkday(
  page: Page,
  mobile: boolean,
  currentDay: number,
  expectedNextDay: number,
) {
  const clockAt = (day: number, time: string) =>
    expect(clock(page)).toContainText(
      new RegExp(`Ngày ${day} ·.*${time}`, "u"),
    );
  const wait = button(page, "Chờ 15 phút");
  const next = button(page, "Chờ đến ca làm tiếp theo");
  const warning = page.getByRole("group", {
    name: "Chờ qua mốc ca",
    exact: true,
  });
  await clockAt(currentDay, "08:00");
  await expect(next).toHaveCount(0);
  const before = await references(page, [wageKey, shiftKey]);
  for (let n = 1; n <= 15; n++) {
    await press(wait, mobile);
    const minutes = 480 + n * 15;
    const hour = Math.floor(minutes / 60)
      .toString()
      .padStart(2, "0");
    const minute = (minutes % 60).toString().padStart(2, "0");
    await clockAt(currentDay, `${hour}:${minute}`);
  }
  const beforeConfirmation = await references(page, [clockKey]);
  await press(wait, mobile);
  await expect(warning).toContainText(
    "Khoảng chờ này sẽ làm kết thúc ca đang diễn ra.",
  );
  expect(await references(page, [clockKey])).toEqual(beforeConfirmation);
  await press(button(warning, "Xác nhận chờ"), mobile);
  await clockAt(currentDay, "12:00");
  await expect(next).toBeEnabled();
  await press(next, mobile);
  await clockAt(expectedNextDay, "08:00");
  await expect(next).toHaveCount(0);
  await expect
    .poll(() => saved(page, clockKey))
    .toMatchObject({
      clock: { elapsedMinutes: (expectedNextDay - 1) * 1440 + 480 },
    });
  expect(await references(page, [wageKey, shiftKey])).toEqual(before);
}
