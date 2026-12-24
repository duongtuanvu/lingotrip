import { expect, test, type Page } from "@playwright/test";
import {
  applyLogistics,
  claimLogisticsWage,
} from "../../apps/web/src/life-logistics-storage.ts";

import {
  completeFreshLogisticsShift,
  startFreshLogisticsWeek,
  waitForNextLogisticsWorkday,
} from "./helpers/j11-logistics-shifts.ts";
import { clearWordCard } from "./helpers/life-object.ts";

const query = "/?life=walk&destination=china&life-clock=preview";
const visit = query + "&life-friendship=preview";
const profileKey = "lingotrip:life:character:v1:china";
const walletKey = "lingotrip:life:wallet:v1:china";
const clockKey = "lingotrip:life:clock:v1:china";
const walkKey = "lingotrip:life:walk:v1:china";
const travel = "lingotrip:rpg:inventory:beijing:v1";
const london = "lingotrip:rpg:inventory:london:v1";
const sun = "data-life-sun-birthday-sun-badge";
const card = "data-life-sun-birthday-card-badge";
const stage = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
const canvas = (page: Page) => stage(page).locator("canvas");
const panel = (page: Page) =>
  page.getByRole("region", { name: "Sinh nhật của Tôn Mỹ", exact: true });
const control = (page: Page, name: string) =>
  panel(page).getByRole("button", { name, exact: true });
const bytes = (page: Page, keys: string[]) =>
  page.evaluate((keys) => keys.map((k) => localStorage.getItem(k)), keys);

async function seed(page: Page, role = "logistics", proof = true) {
  const data = new Map<string, string>();
  const io = {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  };
  const locks = {
    request: async (_: string, callback: () => unknown) => callback(),
  } as Pick<LockManager, "request">;
  const scope = {
    destination: "china",
    world: "market",
    role: "logistics",
  } as const;
  if (proof) {
    await applyLogistics(scope, { type: "accept", at: "sun" }, 1, io, locks);
    await applyLogistics(
      scope,
      { type: "label", at: "packing-station", choice: "daily-salt" },
      1,
      io,
      locks,
    );
    await applyLogistics(scope, { type: "handoff", at: "sun" }, 1, io, locks);
    expect(await claimLogisticsWage(scope, 1, io, locks)).toBe("paid");
    expect(data.has(walletKey)).toBe(true);
  }
  const save = (key: string, value: unknown) =>
    data.set(key, JSON.stringify(value));
  save(profileKey, {
    version: 1,
    revision: 1,
    character: {
      destination: "china",
      name: "An",
      role,
      goal: "friends",
      beginning: "settling",
      look: "traveler-male",
    },
  });
  save(walkKey, {
    version: 1,
    walk: { world: "market", position: { x: 7.55, y: 9.1 } },
  });
  save(clockKey, {
    version: 1,
    destination: "china",
    clock: { version: 1, elapsedMinutes: 2 * 1440 + 11 * 60 + 45 },
  });
  save(travel, "travel-intact");
  save(london, "london-intact");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(
    (records) => {
      for (const [key, value] of records)
        if (localStorage.getItem(key) === null)
          localStorage.setItem(key, value);
    },
    [...data],
  );
  return [...data.keys()]
    .filter((key) => key !== walkKey)
    .concat([
      "lingotrip:life:event:v1:china:sun-market-appointment",
      "lingotrip:life:event:v1:china:sun-restaurant-invitation",
    ]);
}

async function ready(page: Page, url = visit) {
  await page.goto(url);
  await expect(canvas(page)).toHaveAttribute("data-scene", "market");
  await expect(canvas(page)).toHaveAttribute("data-camera-zoom", /\d/u);
}

async function tapBadge(page: Page, mobile: boolean, attr: string) {
  const el = canvas(page);
  await expect(el).toHaveAttribute(attr, /,/u);
  await el.scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      el.evaluate(async (node) => {
        const read = () => {
          const box = node.getBoundingClientRect();
          return [
            node.dataset.cameraX,
            node.dataset.cameraY,
            node.dataset.cameraZoom,
            box.x,
            box.y,
          ].join(",");
        };
        const saved = read();
        await new Promise(requestAnimationFrame);
        await new Promise(requestAnimationFrame);
        return read() === saved;
      }),
    )
    .toBe(true);
  const point = await el.evaluate((node, attr) => {
    const rect = node.getBoundingClientRect();
    const [x, y] = node.getAttribute(attr)!.split(",").map(Number);
    const zoom = Number(node.dataset.cameraZoom);
    return {
      x: rect.x + rect.width / 2 + (x - Number(node.dataset.cameraX)) * zoom,
      y: rect.y + rect.height / 2 + (y - Number(node.dataset.cameraY)) * zoom,
    };
  }, attr);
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
async function press(page: Page, mobile: boolean, name: string) {
  const button = control(page, name);
  if (mobile) await button.tap();
  else await button.click();
}
async function dismiss(page: Page, mobile: boolean) {
  if (await control(page, "Đóng").isVisible()) {
    await press(page, mobile, "Đóng");
    await expect(panel(page)).toHaveCount(0);
  }
}

test("give Tôn Mỹ one birthday card by visiting both real places", async ({
  page,
  isMobile,
  browserName,
}, info) => {
  test.setTimeout(90_000);
  const keys = await seed(page);
  await ready(page);
  const before = await bytes(page, keys);
  await tapBadge(page, isMobile, sun);
  await expect(control(page, "Làm thiệp")).toBeEnabled();
  await expect(control(page, "Trao thiệp")).toHaveCount(0);
  await press(page, isMobile, "Làm thiệp");
  await expect(canvas(page)).toHaveAttribute(card, /,/u);
  expect(await bytes(page, keys)).toEqual(before);
  await dismiss(page, isMobile);
  await tapBadge(page, isMobile, card);
  await expect(control(page, "Chúc mừng sinh nhật!")).toBeEnabled();
  await expect(panel(page)).toContainText("生日快乐");
  await press(page, isMobile, "Chúc mừng sinh nhật!");
  await expect(control(page, "Chúc mừng sinh nhật!")).toHaveCount(0);
  await expect(panel(page)).toContainText(
    "Bạn hãy mang tấm thiệp tới chỗ Tôn Mỹ trong chợ.",
  );
  expect(await bytes(page, keys)).toEqual(before);
  if (browserName === "chromium")
    await stage(page).screenshot({
      path: info.outputPath("sun-birthday-card.png"),
      scale: "css",
    });
  await dismiss(page, isMobile);
  await tapBadge(page, isMobile, sun);
  await expect(control(page, "Trao thiệp")).toBeEnabled();
  await press(page, isMobile, "Trao thiệp");
  await expect(control(page, "Trao thiệp")).toHaveCount(0);
  expect(await bytes(page, keys)).toEqual(before);
  await page.reload();
  await expect(canvas(page)).toHaveAttribute("data-scene", "market");
  await tapBadge(page, isMobile, sun);
  await expect(panel(page)).toContainText("Tôi vẫn nhớ lời chúc của bạn.");
  await expect(control(page, "Làm thiệp")).toHaveCount(0);
  await expect(control(page, "Trao thiệp")).toHaveCount(0);
  expect(await bytes(page, keys)).toEqual(before);
});

test("declining the birthday offer is durable and has no penalty", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(70_000);
  const keys = await seed(page);
  await ready(page);
  const before = await bytes(page, keys);
  await tapBadge(page, isMobile, sun);
  await press(page, isMobile, "Không tham gia");
  await expect(panel(page)).toContainText("Tôn Mỹ hiểu lựa chọn của bạn.");
  await expect(control(page, "Làm thiệp")).toHaveCount(0);
  expect(await bytes(page, keys)).toEqual(before);
  await page.reload();
  await expect(canvas(page)).toHaveAttribute("data-scene", "market");
  await tapBadge(page, isMobile, sun);
  await expect(control(page, "Làm thiệp")).toHaveCount(0);
  await expect(control(page, "Chúc mừng sinh nhật!")).toHaveCount(0);
  await expect(control(page, "Trao thiệp")).toHaveCount(0);
  expect(await bytes(page, keys)).toEqual(before);
});

for (const [label, role, proof, url] of [
  ["no paid acquaintance", "logistics", false, visit],
  ["wrong Life role", "office", true, visit],
  ["opted out", "logistics", true, query],
] as const) {
  test(`the birthday interaction is locked with ${label}`, async ({
    page,
    isMobile,
  }) => {
    const keys = await seed(page, role, proof);
    await ready(page, url);
    const before = await bytes(page, keys);
    if (await canvas(page).getAttribute(sun))
      await tapBadge(page, isMobile, sun);
    await expect(panel(page)).toHaveCount(0);
    await expect(control(page, "Làm thiệp")).toHaveCount(0);
    await expect(control(page, "Trao thiệp")).toHaveCount(0);
    expect(await bytes(page, keys)).toEqual(before);
  });
}

test("fresh logistics profile resumes an unfinished birthday visit and delivers the same card once", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(250_000);
  const eventKey = "lingotrip:life:event:v1:china:sun-friendship-birthday";
  const stable = [
    profileKey,
    walletKey,
    clockKey,
    travel,
    london,
    "lingotrip:life:career:logistics:v2:china",
  ];
  await startFreshLogisticsWeek(page, isMobile);
  expect(await bytes(page, [eventKey])).toEqual([null]);
  await completeFreshLogisticsShift(page, isMobile, 1, { claim: true });
  await waitForNextLogisticsWorkday(page, isMobile, 1, 2);
  // Select this optional preview without writing clock, career or quest fixtures.
  const url = new URL(page.url());
  url.searchParams.set("life-friendship", "preview");
  await ready(page, url.toString());
  const baseline = await bytes(page, stable);
  expect(JSON.parse(baseline[1]!).inventory).toMatchObject({
    fen: 600,
    applied: ["life-wage-logistics-day-1"],
  });
  const event = async () =>
    JSON.parse((await bytes(page, [eventKey]))[0] ?? "null");
  await tapBadge(page, isMobile, sun);
  await expect(control(page, "Làm thiệp")).toBeEnabled();
  await press(page, isMobile, "Làm thiệp");
  await expect.poll(event).toEqual({
    version: 1,
    firstWorkDay: 1,
    state: "accepted",
    acceptedDay: 2,
  });
  const savedOffer = await bytes(page, [eventKey]);
  await page.reload();
  await expect(canvas(page)).toHaveAttribute("data-scene", "market");
  await expect(canvas(page)).toHaveAttribute(card, /,/u);
  expect(await bytes(page, [eventKey])).toEqual(savedOffer);
  expect(await bytes(page, stable)).toEqual(baseline);

  await tapBadge(page, isMobile, card);
  await expect(control(page, "Chúc mừng sinh nhật!")).toBeEnabled();
  await press(page, isMobile, "Chúc mừng sinh nhật!");
  await expect.poll(event).toEqual({
    version: 1,
    firstWorkDay: 1,
    state: "ready",
    acceptedDay: 2,
    cardDay: 2,
  });
  const readyCard = await bytes(page, [eventKey]);
  await page.reload();
  await expect(canvas(page)).toHaveAttribute("data-scene", "market");
  expect(await bytes(page, [eventKey])).toEqual(readyCard);
  await tapBadge(page, isMobile, sun);
  await expect(control(page, "Trao thiệp")).toBeEnabled();
  await press(page, isMobile, "Trao thiệp");
  await expect.poll(event).toEqual({
    version: 1,
    firstWorkDay: 1,
    state: "delivered",
    acceptedDay: 2,
    cardDay: 2,
    deliveredDay: 2,
  });

  const delivered = await bytes(page, [eventKey]);
  await page.reload();
  await expect(canvas(page)).toHaveAttribute("data-scene", "market");
  await tapBadge(page, isMobile, sun);
  await expect(panel(page)).toContainText("Tôi vẫn nhớ lời chúc của bạn.");
  await expect(control(page, "Trao thiệp")).toHaveCount(0);
  expect(await bytes(page, [eventKey])).toEqual(delivered);
  expect(await bytes(page, stable)).toEqual(baseline);
});
