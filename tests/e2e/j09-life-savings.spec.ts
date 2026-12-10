import { expect, test, type Locator, type Page } from "@playwright/test";
import type { InventoryState } from "../../packages/core/inventory.ts";
import { postLifeWalletEntry } from "../../packages/core/life-wallet.ts";
import { lifeHome } from "../../packages/core/life-worlds.ts";

const base = "/?life=walk&destination=china&life-clock=preview";
const preview = base + "&life-savings=preview";
const walletKey = "lingotrip:life:wallet:v1:china";
const profile = "lingotrip:life:character:v1:china";
const walk = "lingotrip:life:walk:v1:china";
const clock = "lingotrip:life:clock:v1:china";
const travel = "lingotrip:rpg:inventory:beijing:v1";
const london = "lingotrip:rpg:inventory:london:v1";
const stable = [
  profile,
  clock,
  travel,
  london,
  "lingotrip:life:event:v1:china:home-checkin",
  "lingotrip:life:event:v1:china:sun-friendship-birthday",
  "lingotrip:life:event:v1:china:office-friendship",
];
const stage = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
const wallet = (page: Page) =>
  page.getByRole("region", { name: "Ví Life", exact: true });
const saved = (page: Page) =>
  wallet(page).getByLabel("Tiền đã để dành", { exact: true });
const available = (page: Page) =>
  wallet(page).getByLabel("Số dư có thể chi", { exact: true });
const action = (page: Page, name: string) =>
  wallet(page).getByRole("button", { name, exact: true });
const read = (page: Page, keys = stable) =>
  page.evaluate((keys) => keys.map((key) => localStorage.getItem(key)), keys);
const cny = (number: number) =>
  new RegExp(`^\\s*${number}(?:[,.]00)?\\s*CNY\\s*$`, "iu");
async function press(ctl: Locator, mobile: boolean) {
  if (mobile) await ctl.tap();
  else await ctl.click();
}
async function ledger(page: Page): Promise<InventoryState> {
  const [record] = await read(page, [walletKey]);
  expect(record).not.toBeNull();
  return JSON.parse(record!).inventory as InventoryState;
}
async function seed(
  page: Page,
  { amount = 1200, enabled = true, elapsed = 2 * 1440 + 10 * 60 } = {},
) {
  const empty: InventoryState = {
    version: 1,
    journey: "beijing",
    fen: 0,
    openingFen: 0,
    wallet: [],
    applied: [],
    lines: [],
  };
  const earned = postLifeWalletEntry("china", empty, {
    kind: "wage",
    shiftId: "savings-test",
    amountFen: amount,
  });
  if (!earned.ok) throw Error("Canonical Life wage fixture failed");
  const spent = postLifeWalletEntry("china", earned.state, {
    kind: "expense",
    expenseId: "savings-test-bus",
    amountFen: 200,
  });
  if (!spent.ok) throw Error("Canonical Life expense fixture failed");
  const records = {
    [profile]: {
      version: 1,
      revision: 1,
      character: {
        destination: "china",
        name: "An",
        role: "office",
        beginning: "settling",
        goal: "independence",
        look: "traveler-male",
      },
    },
    [clock]: {
      version: 1,
      destination: "china",
      clock: { version: 1, elapsedMinutes: elapsed },
    },
    [walletKey]: { version: 1, destination: "china", inventory: spent.state },
    [walk]: {
      version: 1,
      walk: { world: lifeHome.street, position: lifeHome.doorstep },
    },
    [travel]: "travel-intact",
    [london]: "london-intact",
  };
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript((records) => {
    for (const [key, value] of Object.entries(records))
      if (localStorage.getItem(key) === null)
        localStorage.setItem(key, JSON.stringify(value));
  }, records);
  await page.goto(enabled ? preview : base);
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-scene",
    lifeHome.street,
  );
}
async function assertTotals(page: Page, mobile: boolean) {
  const history = wallet(page).getByText("Lịch sử thu chi", { exact: true });
  if (!(await wallet(page).getByText("Tổng thu", { exact: true }).isVisible()))
    await press(history, mobile);
  const figure = (label: string) =>
    wallet(page)
      .getByText(label, { exact: true })
      .locator("xpath=following-sibling::dd[1]");
  await expect(figure("Tổng thu")).toHaveText(cny(12));
  await expect(figure("Tổng chi")).toHaveText(cny(2));
}

test("an explicit weekly reserve and return each post once without inflating income or expense", async ({
  page,
  isMobile,
  browserName,
}, info) => {
  test.setTimeout(70_000);
  await seed(page, { elapsed: 7 * 1440 - 15 });
  const unchanged = await read(page);
  const [raw] = await read(page, [walletKey]);
  const original = await ledger(page);
  expect(original.fen).toBe(1000);
  await expect(saved(page)).toHaveText(cny(0));
  await expect(available(page)).toHaveText(cny(10));
  await assertTotals(page, isMobile);
  expect(await read(page, [walletKey])).toEqual([raw]);

  await press(action(page, "Để dành 5 CNY"), isMobile);
  await expect(action(page, "Xác nhận để dành")).toBeEnabled();
  await expect(available(page)).toHaveText(cny(10));
  expect(await read(page, [walletKey])).toEqual([raw]);
  await press(action(page, "Xác nhận để dành"), isMobile);
  await expect(available(page)).toHaveText(cny(5));
  await expect(saved(page)).toHaveText(cny(5));
  const reserved = await ledger(page);
  expect(reserved.fen).toBe(500);
  expect(reserved.wallet).toHaveLength(original.wallet.length + 1);
  expect(reserved.wallet.slice(0, original.wallet.length)).toEqual(
    original.wallet,
  );
  expect(reserved.wallet.at(-1)).toMatchObject({
    id: "life-savings-deposit-w1",
    deltaFen: -500,
    afterFen: 500,
  });
  expect(await read(page)).toEqual(unchanged);
  await assertTotals(page, isMobile);
  if (browserName === "chromium")
    await wallet(page).screenshot({
      path: info.outputPath("life-savings-reserved.png"),
      scale: "css",
    });

  await page.reload();
  await expect(saved(page)).toHaveText(cny(5));
  await expect(available(page)).toHaveText(cny(5));
  expect(await ledger(page)).toEqual(reserved);
  await expect(action(page, "Để dành 5 CNY")).toHaveCount(0);
  await press(action(page, "Trả lại 5 CNY"), isMobile);
  await expect(action(page, "Xác nhận trả về ví")).toBeEnabled();
  expect(await ledger(page)).toEqual(reserved);
  await press(action(page, "Xác nhận trả về ví"), isMobile);
  await expect(available(page)).toHaveText(cny(10));
  await expect(saved(page)).toHaveText(cny(0));
  const returned = await ledger(page);
  expect(returned.fen).toBe(1000);
  expect(returned.wallet).toHaveLength(original.wallet.length + 2);
  expect(returned.wallet.slice(0, reserved.wallet.length)).toEqual(
    reserved.wallet,
  );
  expect(returned.wallet.at(-1)).toMatchObject({
    id: "life-savings-return-w1",
    deltaFen: 500,
    afterFen: 1000,
  });
  await assertTotals(page, isMobile);

  await page.reload();
  await expect(saved(page)).toHaveText(cny(0));
  await expect(action(page, "Trả lại 5 CNY")).toHaveCount(0);
  await expect(action(page, "Để dành 5 CNY")).toHaveCount(0);
  expect(await ledger(page)).toEqual(returned);
  expect(await read(page)).toEqual(unchanged);

  const wait = page.getByRole("button", { name: "Chờ 15 phút", exact: true });
  await press(wait, isMobile);
  await expect(page.getByLabel("Thời gian trong game")).toContainText(
    /Tuần 2.*00:00/u,
  );
  await expect(action(page, "Để dành 5 CNY")).toBeEnabled();
  expect(await ledger(page)).toEqual(returned);
  await press(action(page, "Để dành 5 CNY"), isMobile);
  await press(action(page, "Xác nhận để dành"), isMobile);
  await expect(saved(page)).toHaveText(cny(5));
  const nextWeek = await ledger(page);
  expect(nextWeek.wallet.slice(0, returned.wallet.length)).toEqual(
    returned.wallet,
  );
  expect(nextWeek.wallet).toHaveLength(returned.wallet.length + 1);
  expect(nextWeek.wallet.at(-1)).toMatchObject({
    id: "life-savings-deposit-w2",
    deltaFen: -500,
    afterFen: 500,
  });
  await assertTotals(page, isMobile);
  const [actualClock, ...rest] = await read(page, [
    clock,
    ...stable.filter((key) => key !== clock),
  ]);
  expect(JSON.parse(actualClock!).clock.elapsedMinutes).toBe(7 * 1440);
  expect(rest).toEqual(unchanged.filter((_, index) => stable[index] !== clock));
});

test("a 4 CNY balance cannot reserve a 5 CNY tranche", async ({ page }) => {
  await seed(page, { amount: 600 });
  const before = await read(page, [walletKey, ...stable]);
  await expect(available(page)).toHaveText(cny(4));
  await expect(saved(page)).toHaveText(cny(0));
  await expect(action(page, "Để dành 5 CNY")).toBeDisabled();
  await expect(action(page, "Xác nhận để dành")).toHaveCount(0);
  await expect(action(page, "Trả lại 5 CNY")).toHaveCount(0);
  expect(await read(page, [walletKey, ...stable])).toEqual(before);
});

test("wallet remains unchanged when the savings preview is disabled", async ({
  page,
  isMobile,
}) => {
  await seed(page, { enabled: false });
  const before = await read(page, [walletKey, ...stable]);
  await expect(
    wallet(page).getByLabel("Số dư ví Life", { exact: true }),
  ).toHaveText(cny(10));
  await expect(available(page)).toHaveCount(0);
  await expect(saved(page)).toHaveCount(0);
  await expect(action(page, "Để dành 5 CNY")).toHaveCount(0);
  await assertTotals(page, isMobile);
  expect(await read(page, [walletKey, ...stable])).toEqual(before);
});
