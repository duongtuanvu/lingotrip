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

const phonePreview =
  "/?life=walk&destination=china&life-clock=preview&life-phone=preview&life-home-meal=preview";
const checkinPreview = phonePreview + "&life-home-checkin=preview";
const wallet = "lingotrip:life:wallet:v1:china";
const clock = "lingotrip:life:clock:v1:china";
const profile = "lingotrip:life:character:v1:china";
const walk = "lingotrip:life:walk:v1:china";
const travel = "lingotrip:rpg:inventory:beijing:v1";
const london = "lingotrip:rpg:inventory:london:v1";
const stable = [wallet, clock, profile, travel, london];
const checkinKey = "lingotrip:life:event:v1:china:home-checkin";
const stage = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
const canvas = (page: Page) => stage(page).locator("canvas");
const phone = (page: Page) =>
  page.getByRole("dialog", { name: "Điện thoại Life", exact: true });
const button = (scope: Page | Locator, name: string) =>
  scope.getByRole("button", { name, exact: true });
const stored = (page: Page, keys = stable) =>
  page.evaluate((keys) => keys.map((key) => localStorage.getItem(key)), keys);

async function seed(
  page: Page,
  { leased = true, expired = false, flag = true } = {},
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
    shiftId: "checkin-test",
    amountFen: 10_000,
  });
  if (!paid.ok) throw Error("Cannot build the canonical Life wallet fixture");
  const firstDay = { version: 1, elapsedMinutes: 480 } as const;
  const current = {
    version: 1,
    elapsedMinutes: (expired ? 14 : 1) * 1440 + 18 * 60,
  } as const;
  let inventory = paid.state;
  if (leased) {
    const quote = quoteApartmentLease(scope, inventory, firstDay);
    if (!quote) throw Error("No G16 lease quote from the canonical wallet");
    const confirmation = confirmApartmentLease(
      scope,
      inventory,
      firstDay,
      quote,
    );
    if (!confirmation.ok) throw Error("Could not confirm the G16 fixture");
    inventory = confirmation.state;
    expect(Boolean(readApartmentLease(scope, inventory, current))).toBe(
      !expired,
    );
  }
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
  await page.goto(flag ? checkinPreview : phonePreview);
  await expect(canvas(page)).toHaveAttribute("data-scene", lifeHome.street);
}

async function enterHome(page: Page, mobile: boolean) {
  const board = canvas(page);
  const marker = "data-life-home-route-portal";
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
  await expect(board).toHaveAttribute("data-scene", lifeHome.world, {
    timeout: 15_000,
  });
}

async function press(action: Locator, mobile: boolean) {
  if (mobile) await action.tap();
  else await action.click();
}

async function openPhone(page: Page, mobile: boolean) {
  await press(button(page, "Điện thoại"), mobile);
  await expect(phone(page)).toBeVisible();
}

async function openCheckin(page: Page, mobile: boolean) {
  await openPhone(page, mobile);
  await press(button(phone(page), "Hỏi thăm"), mobile);
}

const section = (page: Page) =>
  phone(page).getByRole("region", { name: "Hỏi thăm trong Life", exact: true });
const recipient = (page: Page, name: string) => button(section(page), name);
const completed = (page: Page) =>
  section(page).getByRole("heading", { name: "Đã hỏi thăm", exact: true });

test("an optional family check-in requires real apartment entry and persists without sending HTTP writes", async ({
  page,
  isMobile,
  browserName,
}, info) => {
  test.setTimeout(70_000);
  const writes: string[] = [];
  page.on("request", (request) => {
    if (!["GET", "HEAD", "OPTIONS"].includes(request.method()))
      writes.push(request.method() + " " + request.url());
  });
  await seed(page);
  const before = await stored(page);
  await openCheckin(page, isMobile);
  await expect(section(page)).toBeVisible();
  await expect(recipient(page, "Người thân")).toHaveCount(0);
  await expect(recipient(page, "Bạn bè")).toHaveCount(0);
  await expect(completed(page)).toHaveCount(0);
  expect(await stored(page)).toEqual(before);
  expect(await stored(page, [checkinKey])).toEqual([null]);
  await press(button(phone(page), "Đóng"), isMobile);

  await enterHome(page, isMobile);
  await openCheckin(page, isMobile);
  await expect(recipient(page, "Người thân")).toBeEnabled();
  await press(recipient(page, "Người thân"), isMobile);
  const response = recipient(
    page,
    "Tôi đã dần quen với chỗ ở mới. Cảm ơn bạn đã hỏi thăm.",
  );
  await expect(response).toBeEnabled();
  await press(response, isMobile);
  await expect(completed(page)).toBeVisible();
  await expect(section(page)).toContainText(
    "Vậy thì tốt rồi. Khi rảnh, bạn có thể đi dạo quanh khu nhà.",
  );
  const checkinSaved = await stored(page, [checkinKey]);
  expect(checkinSaved[0]).not.toBeNull();
  expect(await stored(page)).toEqual(before);
  if (browserName === "chromium")
    await phone(page).screenshot({
      path: info.outputPath("life-home-checkin.png"),
      scale: "css",
    });
  await press(button(phone(page), "Đóng"), isMobile);
  await page.reload();
  await expect(canvas(page)).toHaveAttribute("data-scene", lifeHome.world);
  await openCheckin(page, isMobile);
  await expect(completed(page)).toBeVisible();
  await expect(response).toHaveCount(0);
  expect(await stored(page)).toEqual(before);
  expect(await stored(page, [checkinKey])).toEqual(checkinSaved);
  expect(writes).toEqual([]);
});

test("deferring a check-in preserves all other saves and leaves the friend option", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(65_000);
  await seed(page);
  const before = await stored(page);
  await enterHome(page, isMobile);
  await openCheckin(page, isMobile);
  await press(recipient(page, "Để lúc khác"), isMobile);
  await expect(completed(page)).toHaveCount(0);
  expect(await stored(page)).toEqual(before);
  await press(button(phone(page), "Đóng"), isMobile);
  await page.reload();
  await expect(canvas(page)).toHaveAttribute("data-scene", lifeHome.world);
  await openCheckin(page, isMobile);
  await expect(completed(page)).toHaveCount(0);
  await press(recipient(page, "Chọn lại"), isMobile);
  await expect(recipient(page, "Bạn bè")).toBeEnabled();
  await press(recipient(page, "Bạn bè"), isMobile);
  await press(
    recipient(
      page,
      "Được, tôi muốn luyện cách hỏi xem gần đây có siêu thị không.",
    ),
    isMobile,
  );
  await expect(completed(page)).toBeVisible();
  await expect(section(page)).toContainText(
    "Cho tôi hỏi, gần đây có siêu thị không ạ?",
  );
  expect(await stored(page)).toEqual(before);
});

for (const [name, options] of [
  ["no lease", { leased: false }],
  ["expired lease", { expired: true }],
  ["flag disabled", { flag: false }],
] as const) {
  test(`home check-in remains unavailable with ${name}`, async ({
    page,
    isMobile,
  }) => {
    await seed(page, options);
    const before = await stored(page);
    await enterHome(page, isMobile);
    await openPhone(page, isMobile);
    const tab = button(phone(page), "Hỏi thăm");
    if (name === "flag disabled") await expect(tab).toHaveCount(0);
    else {
      await press(tab, isMobile);
      await expect(section(page)).toBeVisible();
      await expect(recipient(page, "Người thân")).toHaveCount(0);
      await expect(recipient(page, "Bạn bè")).toHaveCount(0);
      await expect(completed(page)).toHaveCount(0);
    }
    expect(await stored(page)).toEqual(before);
    expect(await stored(page, [checkinKey])).toEqual([null]);
  });
}
