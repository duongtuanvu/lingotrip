import { expect, test, type Locator, type Page } from "@playwright/test";
import { lifeHome, lifeWorldById } from "../../packages/core/life-worlds.ts";
import { playFreshPayrollWeek } from "./helpers/j11-fresh-payroll-week.ts";
import {
  completeFreshLogisticsShift,
  waitForNextLogisticsWorkday,
} from "./helpers/j11-logistics-shifts.ts";
import {
  clickAt,
  walkFromFreshMarketToApartment,
} from "./helpers/j11-market-to-apartment.ts";

const wallet = "lingotrip:life:wallet:v1:china";
const clock = "lingotrip:life:clock:v1:china";
const other = [
  "lingotrip:life:character:v1:china",
  "lingotrip:life:career:logistics:v2:china",
  "lingotrip:rpg:inventory:beijing:v1",
  "lingotrip:rpg:inventory:london:v1",
];
const bytes = (page: Page, names: string[]) =>
  page.evaluate((keys) => keys.map((key) => localStorage.getItem(key)), names);
const balance = async (page: Page) =>
  JSON.parse((await bytes(page, [wallet]))[0]!).inventory;
const btn = (target: Locator | Page, name: string) =>
  target.getByRole("button", { name, exact: true });
const act = (target: Locator, mobile: boolean) =>
  mobile ? target.tap({ timeout: 12_000 }) : target.click({ timeout: 12_000 });

test("fresh logistics earnings fund an initial lease and one renewal across the real rental boundary", async ({
  page,
  isMobile: mobile,
  browserName,
}, info) => {
  test.setTimeout(840_000);
  await playFreshPayrollWeek(page, mobile, browserName, info, {
    capture: false,
  });
  const sun = page.getByRole("region", {
    name: "Thực hành logistics ở chợ",
    exact: true,
  });
  await act(btn(sun, "Đóng"), mobile);
  const days = [8, 9, 10, 11, 12, 15, 16];
  for (const [i, day] of days.entries()) {
    await test.step(`Earn wages in-game on day ${day}`, async () => {
      await completeFreshLogisticsShift(page, mobile, day, { claim: true });
      expect((await balance(page)).fen).toBe(3000 + 600 * (i + 1));
      if (i + 1 < days.length)
        await waitForNextLogisticsWorkday(page, mobile, day, days[i + 1]!);
    });
  }
  const pristine = await balance(page);
  expect(pristine.fen).toBe(7200);
  expect(pristine.wallet).toHaveLength(12);
  const preserved = await bytes(page, other);

  const url = new URL(page.url());
  url.searchParams.set("life-apartment-renewal", "preview");
  await page.goto(url.href);
  await walkFromFreshMarketToApartment(page, mobile);
  const canvas = page
    .getByRole("region", { name: "Khu đi thử Life" })
    .locator("canvas");
  const panel = page.getByRole("region", {
    name: "Thuê căn hộ Đông Thành",
    exact: true,
  });
  const rest = page.getByRole("region", {
    name: "Nghỉ tại căn hộ",
    exact: true,
  });
  const clockUi = page.getByLabel("Thời gian trong game");
  const openDesk = async () => {
    const marker = "data-life-apartment-renewal-desk-badge";
    await expect(canvas).toHaveAttribute(marker, /,/u);
    const [x, y] = (await canvas.getAttribute(marker))!.split(",").map(Number);
    await clickAt(page, mobile, lifeHome.world, { x: x!, y: y! }, 0, true);
    await expect(panel).toBeVisible();
  };
  await openDesk();
  await act(btn(panel, "Xác nhận thuê 14 đêm"), mobile);
  await expect(panel).toContainText("Hợp đồng hiện tại: đến 12:00 ngày 30.");
  await expect(btn(panel, "Gia hạn căn hộ")).toHaveCount(0);
  const leased = await balance(page);
  expect(leased.fen).toBe(3700);
  expect(leased.wallet).toEqual([
    ...pristine.wallet,
    { id: "life-expense-apartment-lease-d16", deltaFen: -3500, afterFen: 3700 },
  ]);
  await act(btn(panel, "Đóng"), mobile);

  const bed = lifeWorldById("china", lifeHome.world)!.entities.find(
    ({ id }) => id === lifeHome.bed,
  )!;
  await clickAt(page, mobile, lifeHome.world, bed, 29);
  for (let day = 17; day <= 29; day++) {
    await act(btn(rest, "Nghỉ qua đêm ở căn hộ"), mobile);
    await expect(clockUi).toContainText(new RegExp(`Ngày ${day}.*08:00`, "u"));
    expect(await balance(page)).toEqual(leased);
  }
  await act(btn(rest, "Đóng"), mobile);
  await openDesk();
  const before = await bytes(page, [wallet, clock, ...other]);
  await act(btn(panel, "Gia hạn căn hộ"), mobile);
  await expect(btn(panel, "Xác nhận gia hạn")).toBeEnabled();
  await act(btn(panel, "Hủy"), mobile);
  expect(await bytes(page, [wallet, clock, ...other])).toEqual(before);
  await act(btn(panel, "Gia hạn căn hộ"), mobile);
  await act(btn(panel, "Xác nhận gia hạn"), mobile);
  await expect(panel).toContainText(
    "Kỳ đã gia hạn: từ 12:00 ngày 30 đến 12:00 ngày 44.",
  );
  const renewed = await balance(page);
  expect(renewed.fen).toBe(200);
  expect(renewed.wallet).toEqual([
    ...leased.wallet,
    { id: "life-expense-apartment-lease-d30", deltaFen: -3500, afterFen: 200 },
  ]);
  await page.reload();
  await openDesk();
  await expect(panel).toContainText("Hợp đồng hiện tại: đến 12:00 ngày 30.");
  await expect(btn(panel, "Gia hạn căn hộ")).toHaveCount(0);
  await act(btn(panel, "Đóng"), mobile);
  await clickAt(page, mobile, lifeHome.world, bed, 29);
  const sleep = btn(rest, "Nghỉ qua đêm ở căn hộ");
  await act(sleep, mobile);
  await expect(clockUi).toContainText(/Ngày 30.*08:00/u);
  await expect(sleep).toHaveCount(0);
  await expect(rest).toContainText("Lượt thuê có hiệu lực đến 12:00 ngày 30.");
  expect(await balance(page)).toEqual(renewed);
  await act(btn(rest, "Đóng"), mobile);

  // The next term is prepaid, but starts at noon, not at midnight.
  // Let the normal clock cross checkout instead of skipping the boundary from bed.
  const wait = btn(page, "Chờ 15 phút");
  const confirmWait = btn(page, "Xác nhận chờ");
  for (let i = 1; i <= 16; i++) {
    const minutes = 480 + i * 15;
    const label = `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
    const tick = clockUi
      .filter({ hasText: `Ngày 30` })
      .filter({ hasText: label });
    await act(wait, mobile);
    await expect(tick.or(confirmWait)).toBeVisible();
    if (await confirmWait.isVisible()) await act(confirmWait, mobile);
    await expect(tick).toBeVisible();
  }
  await openDesk();
  await expect(panel).toContainText("Hợp đồng hiện tại: đến 12:00 ngày 44.");
  expect(await balance(page)).toEqual(renewed);
  await act(btn(panel, "Đóng"), mobile);
  await clickAt(page, mobile, lifeHome.world, bed, 29);
  await expect(sleep).toBeEnabled();
  await act(sleep, mobile);
  await expect(clockUi).toContainText(/Ngày 31.*08:00/u);
  expect(await balance(page)).toEqual(renewed);
  await act(btn(rest, "Đóng"), mobile);
  await openDesk();
  await expect(panel).toContainText("Hợp đồng hiện tại: đến 12:00 ngày 44.");
  await expect(btn(panel, "Xác nhận gia hạn")).toHaveCount(0);
  expect(await balance(page)).toEqual(renewed);
  expect(await bytes(page, other)).toEqual(preserved);
});
