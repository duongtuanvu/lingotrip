import { expect, test, type Locator, type Page } from "@playwright/test";
import {
  confirmApartmentLease,
  quoteApartmentLease,
  readApartmentLease,
} from "../../packages/core/life-apartment-lease.ts";
import type { InventoryState } from "../../packages/core/inventory.ts";
import { postLifeWalletEntry } from "../../packages/core/life-wallet.ts";
import { lifeHome } from "../../packages/core/life-worlds.ts";
import { clearWordCard } from "./helpers/life-object.ts";

const homePreview =
  "/?life=walk&destination=china&life-clock=preview&life-home-meal=preview";
const renewalPreview = homePreview + "&life-apartment-renewal=preview";
const wallet = "lingotrip:life:wallet:v1:china";
const clock = "lingotrip:life:clock:v1:china";
const profile = "lingotrip:life:character:v1:china";
const walk = "lingotrip:life:walk:v1:china";
const travel = "lingotrip:rpg:inventory:beijing:v1";
const london = "lingotrip:rpg:inventory:london:v1";
const stable = [clock, profile, travel, london];
const door = "data-life-home-route-portal";
const desk = "data-life-apartment-renewal-desk-badge";
const stage = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
const canvas = (page: Page) => stage(page).locator("canvas");
const panel = (page: Page) =>
  page.getByRole("region", { name: "Thuê căn hộ Đông Thành", exact: true });
const button = (scope: Page | Locator, name: string) =>
  scope.getByRole("button", { name, exact: true });
const stored = (page: Page, keys = stable) =>
  page.evaluate((keys) => keys.map((key) => localStorage.getItem(key)), keys);

async function seed(
  page: Page,
  { funds = 10_000, elapsed = 14 * 1440 + 11 * 60 + 45, flag = true } = {},
) {
  const scope = { destination: "china", world: lifeHome.world } as const;
  const starting: InventoryState = {
    version: 1,
    journey: "beijing",
    fen: 0,
    openingFen: 0,
    applied: [],
    wallet: [],
    lines: [],
  };
  const paid = postLifeWalletEntry("china", starting, {
    kind: "wage",
    shiftId: "apartment-renewal-test",
    amountFen: funds,
  });
  if (!paid.ok) throw Error("Cannot build the canonical Life wallet fixture");
  const firstDay = { version: 1, elapsedMinutes: 480 } as const;
  const current = { version: 1, elapsedMinutes: elapsed } as const;
  const quote = quoteApartmentLease(scope, paid.state, firstDay);
  if (!quote) throw Error("No G16 lease quote from canonical wallet");
  const confirmation = confirmApartmentLease(
    scope,
    paid.state,
    firstDay,
    quote,
  );
  if (!confirmation.ok) throw Error("Could not confirm the G16 fixture");
  const inventory = confirmation.state;
  expect(readApartmentLease(scope, inventory, current)).toEqual({
    id: "life-expense-apartment-lease-d1",
    startDay: 1,
    checkoutDay: 15,
  });
  const records = {
    [profile]: {
      version: 1,
      revision: 1,
      character: {
        destination: "china",
        name: "An",
        role: "office",
        goal: "friends",
        beginning: "settling",
        look: "traveler-male",
      },
    },
    [walk]: {
      version: 1,
      walk: { world: lifeHome.street, position: lifeHome.doorstep },
    },
    [clock]: { version: 1, destination: "china", clock: current },
    [wallet]: { version: 1, destination: "china", inventory },
    [travel]: "travel-intact",
    [london]: "london-intact",
  };
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript((records) => {
    for (const [key, value] of Object.entries(records))
      if (localStorage.getItem(key) === null)
        localStorage.setItem(key, JSON.stringify(value));
  }, records);
  await page.goto(flag ? renewalPreview : homePreview);
  await expect(canvas(page)).toHaveAttribute("data-scene", lifeHome.street);
}

async function tapBadge(page: Page, mobile: boolean, marker: string) {
  const board = canvas(page);
  await expect(board).toHaveAttribute(marker, /,/u);
  await expect(board).toHaveAttribute("data-camera-zoom", /\d/u);
  await board.scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      board.evaluate(async (el) => {
        const sample = () => {
          const rect = el.getBoundingClientRect();
          return [el.dataset.cameraX, el.dataset.cameraY, rect.x, rect.y].join(
            ",",
          );
        };
        const before = sample();
        await new Promise(requestAnimationFrame);
        await new Promise(requestAnimationFrame);
        return sample() === before;
      }),
    )
    .toBe(true);
  const point = await board.evaluate((el, marker) => {
    const [x, y] = el.getAttribute(marker)!.split(",").map(Number);
    const box = el.getBoundingClientRect();
    const zoom = Number(el.dataset.cameraZoom);
    return {
      x: box.x + box.width / 2 + (x - Number(el.dataset.cameraX)) * zoom,
      y: box.y + box.height / 2 + (y - Number(el.dataset.cameraY)) * zoom,
    };
  }, marker);
  await clearWordCard(page, point);
  expect(
    await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.tagName,
      point,
    ),
  ).toBe("CANVAS");
  if (mobile) await page.touchscreen.tap(point.x, point.y);
  else await page.mouse.click(point.x, point.y);
}

async function press(action: Locator, mobile: boolean) {
  if (mobile) await action.tap();
  else await action.click();
}

async function enterHome(page: Page, mobile: boolean) {
  await tapBadge(page, mobile, door);
  await expect(canvas(page)).toHaveAttribute("data-scene", lifeHome.world, {
    timeout: 15_000,
  });
}
async function openDesk(page: Page, mobile: boolean) {
  await tapBadge(page, mobile, desk);
  await expect(panel(page)).toBeVisible();
}
const renewal = (page: Page) => button(panel(page), "Gia hạn căn hộ");
const confirm = (page: Page) => button(panel(page), "Xác nhận gia hạn");
const history = (page: Page) =>
  panel(page).getByText("Kỳ đã gia hạn", { exact: false });
async function currentWallet(page: Page): Promise<InventoryState> {
  const [row] = await stored(page, [wallet]);
  expect(row).not.toBeNull();
  return JSON.parse(row!).inventory as InventoryState;
}

test("renewing from the actual apartment desk charges exactly once and switches only at noon checkout", async ({
  page,
  isMobile,
  browserName,
}, info) => {
  test.setTimeout(85_000);
  await seed(page);
  const baseline = await stored(page);
  const start = await currentWallet(page);
  expect(start.fen).toBe(6500);
  await enterHome(page, isMobile);
  await openDesk(page, isMobile);
  await expect(panel(page)).toContainText(
    "Hợp đồng hiện tại: đến 12:00 ngày 15.",
  );
  await expect(renewal(page)).toBeEnabled();
  await expect(confirm(page)).toHaveCount(0);
  expect(await currentWallet(page)).toEqual(start);
  await press(renewal(page), isMobile);
  await expect(confirm(page)).toBeEnabled();
  expect(await currentWallet(page)).toEqual(start);
  await press(button(panel(page), "Hủy"), isMobile);
  await expect(confirm(page)).toHaveCount(0);
  expect(await currentWallet(page)).toEqual(start);
  expect(await stored(page)).toEqual(baseline);

  await press(renewal(page), isMobile);
  await press(confirm(page), isMobile);
  await expect(history(page)).toBeVisible();
  await expect(panel(page)).toContainText(
    "Hợp đồng hiện tại: đến 12:00 ngày 15.",
  );
  await expect(panel(page)).toContainText(
    "Kỳ đã gia hạn: từ 12:00 ngày 15 đến 12:00 ngày 29.",
  );
  const renewed = await currentWallet(page);
  expect(renewed.fen).toBe(3000);
  expect(renewed.wallet).toHaveLength(start.wallet.length + 1);
  expect(renewed.wallet.slice(0, start.wallet.length)).toEqual(start.wallet);
  expect(renewed.wallet.at(-1)).toEqual({
    id: "life-expense-apartment-lease-d15",
    deltaFen: -3500,
    afterFen: 3000,
  });
  expect(await stored(page)).toEqual(baseline);
  if (browserName === "chromium")
    await panel(page).screenshot({
      path: info.outputPath("apartment-renewal.png"),
      scale: "css",
    });

  await page.reload();
  await expect(canvas(page)).toHaveAttribute("data-scene", lifeHome.world);
  await openDesk(page, isMobile);
  await expect(history(page)).toBeVisible();
  await expect(renewal(page)).toHaveCount(0);
  await expect(confirm(page)).toHaveCount(0);
  expect(await currentWallet(page)).toEqual(renewed);
  await press(button(panel(page), "Đóng"), isMobile);

  await press(button(page, "Chờ 15 phút"), isMobile);
  const crossing = button(page, "Xác nhận chờ");
  await expect(
    crossing.or(
      page.getByLabel("Thời gian trong game").filter({ hasText: "12:00" }),
    ),
  ).toBeVisible();
  if (await crossing.isVisible()) await press(crossing, isMobile);
  await expect(page.getByLabel("Thời gian trong game")).toContainText(
    /Ngày 15.*12:00/iu,
  );
  await openDesk(page, isMobile);
  await expect(panel(page)).toContainText(
    "Hợp đồng hiện tại: đến 12:00 ngày 29.",
  );
  await expect(history(page)).toHaveCount(0);
  await expect(confirm(page)).toHaveCount(0);
  expect(await currentWallet(page)).toEqual(renewed);
  const current = await stored(page);
  expect(JSON.parse(current[0]!).clock.elapsedMinutes).toBe(14 * 1440 + 720);
  expect(current.slice(1)).toEqual(baseline.slice(1));
});

test("low funds do not modify the current contract or wallet", async ({
  page,
  isMobile,
}) => {
  await seed(page, { funds: 6900 });
  const before = await stored(page, [wallet, ...stable]);
  await enterHome(page, isMobile);
  await openDesk(page, isMobile);
  await expect(panel(page)).toContainText("Ví Life chưa đủ 35 CNY để gia hạn.");
  await expect(confirm(page)).toHaveCount(0);
  await expect(panel(page)).toContainText(
    "Hợp đồng hiện tại: đến 12:00 ngày 15.",
  );
  expect(await stored(page, [wallet, ...stable])).toEqual(before);
});

test("no renewal is offered outside the renewal window", async ({
  page,
  isMobile,
}) => {
  await seed(page, { elapsed: 10 * 1440 + 8 * 60 });
  const before = await stored(page, [wallet, ...stable]);
  await enterHome(page, isMobile);
  await openDesk(page, isMobile);
  await expect(panel(page)).toContainText(
    "Hợp đồng hiện tại: đến 12:00 ngày 15.",
  );
  await expect(renewal(page)).toHaveCount(0);
  await expect(confirm(page)).toHaveCount(0);
  expect(await stored(page, [wallet, ...stable])).toEqual(before);
});
