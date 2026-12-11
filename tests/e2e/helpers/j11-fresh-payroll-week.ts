import {
  expect,
  test,
  type Locator,
  type Page,
  type TestInfo,
} from "@playwright/test";
import {
  atFreshSun,
  completeFreshLogisticsShift,
  startFreshLogisticsWeek,
  waitForNextLogisticsWorkday,
} from "./j11-logistics-shifts.ts";

const walletKey = "lingotrip:life:wallet:v1:china";
const careerKey = "lingotrip:life:career:logistics:v2:china";
const clockKey = "lingotrip:life:clock:v1:china";
const profileKey = "lingotrip:life:character:v1:china";
const walkKey = "lingotrip:life:walk:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const londonKey = "lingotrip:rpg:inventory:london:v1";
const initialKeys = [
  profileKey,
  clockKey,
  walletKey,
  careerKey,
  travelKey,
  londonKey,
];
const lifetimeStable = [profileKey, travelKey, londonKey];
const sun = (page: Page) =>
  page.getByRole("region", { name: "Thực hành logistics ở chợ", exact: true });
const pay = (page: Page) =>
  page.getByRole("region", { name: "Tiền công theo tuần", exact: true });
const clock = (page: Page) => page.getByLabel("Thời gian trong game");
const stage = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life", exact: true });
const button = (parent: Page | Locator, name: string) =>
  parent.getByRole("button", { name, exact: true });
const request = (page: Page) => button(sun(page), "Nhận công theo tuần");
const confirm = (page: Page) => button(pay(page), "Xác nhận nhận công");
const bytes = (page: Page, keys: string[]) =>
  page.evaluate((keys) => keys.map((key) => localStorage.getItem(key)), keys);
const json = async (page: Page, key: string) =>
  JSON.parse((await bytes(page, [key]))[0] ?? "null");
const receiptId = (day: number) => `life-wage-logistics-day-${day}`;

async function press(control: Locator, mobile: boolean) {
  if (mobile) await control.tap();
  else await control.click();
}
async function closeSun(page: Page, mobile: boolean) {
  await press(button(sun(page), "Đóng"), mobile);
  await expect(sun(page)).not.toBeVisible();
}
async function confirmWallet(page: Page, days: readonly number[]) {
  await expect
    .poll(() => json(page, walletKey))
    .toMatchObject({
      inventory: {
        openingFen: 0,
        fen: 600 * days.length,
        applied: days.map(receiptId),
        wallet: days.map((day, index) => ({
          id: receiptId(day),
          deltaFen: 600,
          afterFen: 600 * (index + 1),
        })),
      },
    });
}

/** Play the real five-shift week from Studio and return with Sun's paid panel open. */
export async function playFreshPayrollWeek(
  page: Page,
  isMobile: boolean,
  browserName: string,
  info: TestInfo,
  { capture = true }: { capture?: boolean } = {},
): Promise<void> {
  // Blank isolated browser. No addInitScript or localStorage writes: the
  // complete character, portal route, shifts, waits and pay are player actions.
  await page.goto("/?life=create&destination=china");
  const beforeStart = await bytes(page, initialKeys);
  expect(beforeStart.slice(0, 4)).toEqual([null, null, null, null]);
  await startFreshLogisticsWeek(page, isMobile);
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-scene",
    "market",
  );
  await expect(clock(page)).toContainText(/Tuần 1.*Ngày 1.*Thứ hai.*08:00/iu);
  expect(await bytes(page, [clockKey, walletKey, careerKey])).toEqual([
    null,
    null,
    null,
  ]);
  const preserved = await bytes(page, lifetimeStable);
  expect(preserved.slice(1)).toEqual(beforeStart.slice(4));

  let firstPaid: string | null = null;
  for (const day of [1, 2, 3, 4, 5] as const) {
    await test.step(`Day ${day}: actual ${day % 2 ? "salt" : "sugar"} shift`, async () => {
      await expect(clock(page)).toContainText(
        new RegExp(`Ngày ${day}.*08:00`, "u"),
      );
      await completeFreshLogisticsShift(page, isMobile, day, {
        claim: day === 1,
      });
      await confirmWallet(page, [1]);
      await expect
        .poll(() => json(page, careerKey))
        .toMatchObject({
          version: 2,
          day,
          product: day % 2 ? "salt" : "sugar",
          phase: "handed-off",
          paidShift: true,
          earnedDays: Array.from({ length: day - 1 }, (_, index) => index + 2),
        });
      const [wallet] = await bytes(page, [walletKey]);
      if (day === 1) firstPaid = wallet;
      else expect(wallet).toBe(firstPaid);
      expect(await bytes(page, lifetimeStable)).toEqual(preserved);
    });
    if (day < 5)
      await test.step(`Advance by visible controls to day ${day + 1}`, async () => {
        await waitForNextLogisticsWorkday(page, isMobile, day, day + 1);
      });
  }
  const [fridayRecord] = await bytes(page, [careerKey]);
  await atFreshSun(page, isMobile);
  await expect(sun(page)).toBeVisible();
  await expect(
    button(sun(page), "Nhận 6 CNY tiền công ca ngày 2"),
  ).toBeVisible();
  await expect(request(page)).toHaveCount(0);
  await expect(pay(page)).toHaveCount(0);
  expect(await bytes(page, [walletKey, careerKey])).toEqual([
    firstPaid,
    fridayRecord,
  ]);
  await closeSun(page, isMobile);

  await test.step("Finish Friday and move across the non-working weekend", async () => {
    await waitForNextLogisticsWorkday(page, isMobile, 5, 8);
    await expect(clock(page)).toContainText(/Tuần 2.*Ngày 8.*Thứ hai.*08:00/iu);
    await expect
      .poll(() => json(page, clockKey))
      .toMatchObject({ clock: { elapsedMinutes: 10560 } });
    expect(await bytes(page, [walletKey, careerKey])).toEqual([
      firstPaid,
      fridayRecord,
    ]);
  });

  await atFreshSun(page, isMobile);
  await expect(sun(page)).toBeVisible();
  const invariantKeys = [
    walletKey,
    careerKey,
    clockKey,
    walkKey,
    ...lifetimeStable,
  ];
  const beforeQuote = await bytes(page, invariantKeys);
  await press(request(page), isMobile);
  await expect(confirm(page)).toBeEnabled();
  await expect(pay(page)).toContainText("Tuần 1 đã kết thúc.");
  for (const day of [2, 3, 4, 5])
    await expect(
      pay(page).getByText(`Ca ngày ${day}: 6 CNY`, { exact: true }),
    ).toBeVisible();
  await expect(pay(page).getByText(/Ca ngày [1678]:/u)).toHaveCount(0);
  await expect(
    pay(page).getByText("Tổng tiền công: 24 CNY.", { exact: true }),
  ).toBeVisible();
  expect(await bytes(page, invariantKeys)).toEqual(beforeQuote);
  if (capture && browserName === "chromium")
    await pay(page).screenshot({
      path: info.outputPath("fresh-logistics-week-quote.png"),
      scale: "css",
    });
  await press(button(pay(page), "Hủy"), isMobile);
  await expect(confirm(page)).toHaveCount(0);
  expect(await bytes(page, invariantKeys)).toEqual(beforeQuote);

  await press(request(page), isMobile);
  await press(confirm(page), isMobile);
  await confirmWallet(page, [1, 2, 3, 4, 5]);
  await expect(
    sun(page).getByText("Ví Life đã ghi nhận 24 CNY tiền công theo tuần.", {
      exact: true,
    }),
  ).toBeVisible();
  await expect
    .poll(() => json(page, careerKey))
    .toEqual({
      ...JSON.parse(fridayRecord!),
      earnedDays: [],
    });
  expect(await bytes(page, invariantKeys.slice(2))).toEqual(
    beforeQuote.slice(2),
  );
  await expect(request(page)).toHaveCount(0);
  await expect(confirm(page)).toHaveCount(0);
  const paid = await bytes(page, invariantKeys);
  if (capture && browserName === "chromium")
    await sun(page).screenshot({
      path: info.outputPath("fresh-logistics-week-paid.png"),
      scale: "css",
    });

  await closeSun(page, isMobile);
  await page.reload();
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-scene",
    "market",
  );
  await expect(clock(page)).toContainText(/Tuần 2.*Ngày 8.*08:00/u);
  await atFreshSun(page, isMobile);
  await expect(sun(page)).toBeVisible();
  await expect(request(page)).toHaveCount(0);
  for (const day of [1, 2, 3, 4, 5, 6, 7, 8])
    await expect(
      button(sun(page), `Nhận 6 CNY tiền công ca ngày ${day}`),
    ).toHaveCount(0);
  await confirmWallet(page, [1, 2, 3, 4, 5]);
  expect(await bytes(page, invariantKeys)).toEqual(paid);
}

/** Continue the same unseeded character through a second paid week. */
export async function playSecondFreshPayrollWeek(
  page: Page,
  mobile: boolean,
): Promise<void> {
  const paidDays = [1, 2, 3, 4, 5];
  const secondWeekDays = [8, 9, 10, 11, 12];
  const snapshot = [walletKey, careerKey, clockKey, walkKey, ...lifetimeStable];
  await expect(clock(page)).toContainText(/Tuần 2.*Ngày 8.*08:00/u);
  await confirmWallet(page, paidDays);
  const [firstWeekWallet] = await bytes(page, [walletKey]);
  const preserved = await bytes(page, lifetimeStable);
  await closeSun(page, mobile);
  for (const day of secondWeekDays) {
    await test.step(`Week 2 · play shift on day ${day} without claiming early`, async () => {
      await completeFreshLogisticsShift(page, mobile, day, { claim: false });
      expect(await bytes(page, [walletKey])).toEqual([firstWeekWallet]);
      await expect
        .poll(() => json(page, careerKey))
        .toMatchObject({
          day,
          phase: "handed-off",
          earnedDays: secondWeekDays.slice(0, day - 7),
        });
      await waitForNextLogisticsWorkday(
        page,
        mobile,
        day,
        day === 12 ? 15 : day + 1,
      );
    });
  }
  await expect(clock(page)).toContainText(/Tuần 3.*Ngày 15.*Thứ hai.*08:00/iu);
  await atFreshSun(page, mobile);
  const beforeQuote = await bytes(page, snapshot);
  const quoteWeekTwo = async () => {
    await press(request(page), mobile);
    await expect(confirm(page)).toBeEnabled();
    await expect(pay(page)).toContainText("Tuần 2 đã kết thúc.");
    await expect(pay(page)).toContainText("Tổng tiền công: 30 CNY.");
    for (const day of secondWeekDays) {
      await expect(
        pay(page).getByText(`Ca ngày ${day}: 6 CNY`, { exact: true }),
      ).toBeVisible();
    }
    await expect(pay(page).getByText(/Ca ngày ([1-7]|13|14|15):/u)).toHaveCount(
      0,
    );
    expect(await bytes(page, snapshot)).toEqual(beforeQuote);
  };
  await quoteWeekTwo();
  await page.reload();
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-scene",
    "market",
  );
  expect(await bytes(page, snapshot)).toEqual(beforeQuote);
  await atFreshSun(page, mobile);
  await quoteWeekTwo();
  await press(confirm(page), mobile);
  await confirmWallet(page, [...paidDays, ...secondWeekDays]);
  const settled = await json(page, walletKey);
  expect(settled.inventory.wallet).toHaveLength(10);
  expect(settled.inventory.wallet.slice(0, 5)).toEqual(
    JSON.parse(firstWeekWallet!).inventory.wallet,
  );
  await expect
    .poll(() => json(page, careerKey))
    .toMatchObject({ earnedDays: [] });
  await expect(request(page)).toHaveCount(0);
  await closeSun(page, mobile);
  const after = await bytes(page, snapshot);
  await page.reload();
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-scene",
    "market",
  );
  await expect(clock(page)).toContainText(/Tuần 3.*Ngày 15.*08:00/u);
  await atFreshSun(page, mobile);
  await expect(request(page)).toHaveCount(0);
  expect(await bytes(page, snapshot)).toEqual(after);
  expect(await bytes(page, lifetimeStable)).toEqual(preserved);
}
