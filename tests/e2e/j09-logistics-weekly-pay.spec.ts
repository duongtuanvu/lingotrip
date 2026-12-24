import { expect, test, type Page } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import {
  applyLogistics,
  claimLogisticsWage,
} from "../../apps/web/src/life-logistics-storage.ts";
import { designMarketFloor } from "../../apps/web/src/market-floor-plan.ts";
import { worldById } from "../../packages/core/content.ts";
import {
  newLogisticsProduct,
  type LogisticsAction,
} from "../../packages/core/life-logistics-shift.ts";
import { clearWordCard } from "./helpers/life-object.ts";

const query = "/?life=walk&destination=china&life-clock=preview";
const request = "Nhận công theo tuần";
const confirm = "Xác nhận nhận công";
const walletKey = "lingotrip:life:wallet:v1:china";
const careerKey = "lingotrip:life:career:logistics:v2:china";
const clockKey = "lingotrip:life:clock:v1:china";
const profileKey = "lingotrip:life:character:v1:china";
const walkKey = "lingotrip:life:walk:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const londonKey = "lingotrip:rpg:inventory:london:v1";
const invariantKeys = [careerKey, clockKey, profileKey, travelKey, londonKey];
const scope = {
  destination: "china",
  world: "market",
  role: "logistics",
} as const;
const vendor = designMarketFloor(worldById.get("market")!).entities.find(
  ({ id }) => id === "sun",
)!;
const canvas = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" }).locator("canvas");
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const bytes = (page: Page, keys: string[]) =>
  page.evaluate((names) => names.map((key) => localStorage.getItem(key)), keys);
const payPanel = (page: Page) =>
  page.getByRole("region", { name: "Tiền công theo tuần", exact: true });
const mark = (day: number) => `life-wage-logistics-day-${day}`;
const ledger = (page: Page) =>
  page.evaluate(
    (key) =>
      JSON.parse(localStorage.getItem(key)!).inventory as {
        fen: number;
        applied: string[];
        wallet: { id: string; deltaFen: number; afterFen: number }[];
      },
    walletKey,
  );

async function seed(
  page: Page,
  days: number[],
  paid?: number,
  role = "logistics",
) {
  const data = new Map<string, string>();
  const io = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
  const locks = {
    request: async (_: string, callback: () => unknown) => callback(),
  } as Pick<LockManager, "request">;
  const save = (key: string, value: unknown) =>
    data.set(key, JSON.stringify(value));
  const atDay = (day: number) =>
    save(clockKey, {
      version: 1,
      destination: "china",
      clock: { version: 1, elapsedMinutes: (day - 1) * 1440 + 480 },
    });
  for (const day of days) {
    atDay(day);
    const product = newLogisticsProduct(day);
    const actions: LogisticsAction[] = [
      { type: "accept", at: "sun" },
      { type: "label", at: "packing-station", choice: `daily-${product}` },
    ];
    if (product === "sugar")
      actions.push({ type: "weigh", at: "market-scale", grams: 500 });
    actions.push({ type: "handoff", at: "sun" });
    for (const action of actions)
      expect((await applyLogistics(scope, action, day, io, locks)).state).toBe(
        "saved",
      );
    if (day === paid)
      expect(await claimLogisticsWage(scope, day, io, locks)).toBe("paid");
  }
  atDay(8);
  save(profileKey, {
    version: 1,
    revision: 1,
    character: {
      destination: "china",
      name: "An",
      role,
      goal: "career",
      beginning: "settling",
      look: "traveler-male",
    },
  });
  save(walkKey, {
    version: 1,
    walk: { world: "market", position: { x: 7.55, y: 9.1 } },
  });
  save(travelKey, "travel-intact");
  save(londonKey, "london-intact");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(
    (entries) => {
      for (const [key, value] of entries)
        if (localStorage.getItem(key) === null)
          localStorage.setItem(key, value);
    },
    [...data],
  );
}

async function clickSun(page: Page, mobile: boolean) {
  const el = canvas(page);
  await expect(el).toHaveAttribute("data-scene", "market");
  await expect(el).toHaveAttribute("data-camera-zoom", /\d/u);
  await el.scrollIntoViewIfNeeded();
  const anchor = layerProject(vendor);
  const point = await el.evaluate((node, target) => {
    const { x, y, width, height } = node.getBoundingClientRect();
    const zoom = Number(node.dataset.cameraZoom);
    return {
      x: x + width / 2 + (target.x - Number(node.dataset.cameraX)) * zoom,
      y: y + height / 2 + (target.y - Number(node.dataset.cameraY) - 34) * zoom,
    };
  }, anchor);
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

test("Tôn Mỹ pays two unpaid days from the finished week only after confirmation", async ({
  page,
  isMobile,
  browserName,
}, testInfo) => {
  await seed(page, [1, 2, 3, 8], 2);
  await page.goto(query + "&life-weekly-pay=preview");
  const before = await bytes(page, [walletKey, ...invariantKeys]);
  expect((await ledger(page)).applied).toEqual([mark(2)]);
  await clickSun(page, isMobile);
  await expect(button(page, request)).toBeVisible();
  await button(page, request).click();
  await expect(button(page, confirm)).toBeEnabled();
  await expect(
    payPanel(page).getByText("Ca ngày 1: 6 CNY", { exact: true }),
  ).toBeVisible();
  await expect(
    payPanel(page).getByText("Ca ngày 3: 6 CNY", { exact: true }),
  ).toBeVisible();
  await expect(
    payPanel(page).getByText("Tổng tiền công: 12 CNY.", { exact: true }),
  ).toBeVisible();
  await expect(payPanel(page).getByText(/Ca ngày [28]:/u)).toHaveCount(0);
  if (browserName === "chromium" && isMobile)
    await page.screenshot({
      path: testInfo.outputPath("weekly-pay-mobile.png"),
    });
  expect(await bytes(page, [walletKey, ...invariantKeys])).toEqual(before);
  await button(page, "Hủy").click();
  await expect(button(page, confirm)).toHaveCount(0);
  expect(await bytes(page, [walletKey, ...invariantKeys])).toEqual(before);
  await button(page, request).click();
  await button(page, confirm).click();
  await expect
    .poll(() => ledger(page))
    .toMatchObject({
      fen: 1800,
      applied: [mark(2), mark(1), mark(3)],
      wallet: [
        { id: mark(2), deltaFen: 600, afterFen: 600 },
        { id: mark(1), deltaFen: 600, afterFen: 1200 },
        { id: mark(3), deltaFen: 600, afterFen: 1800 },
      ],
    });
  const [careerAfter, ...others] = await bytes(page, invariantKeys);
  expect(others).toEqual(before.slice(2));
  const careerBefore = JSON.parse(before[1]!);
  expect(JSON.parse(careerAfter!)).toEqual({
    ...careerBefore,
    earnedDays: careerBefore.earnedDays.filter(
      (day: number) => day !== 1 && day !== 3,
    ),
  });
  await page.reload();
  await clickSun(page, isMobile);
  await expect(button(page, request)).toHaveCount(0);
  for (const day of [1, 2, 3])
    await expect(
      button(page, `Nhận 6 CNY tiền công ca ngày ${day}`),
    ).toHaveCount(0);
  await expect(button(page, "Nhận 6 CNY tiền công ca ngày 8")).toBeVisible();
  expect((await ledger(page)).applied).toEqual([mark(2), mark(1), mark(3)]);
});

for (const scenario of ["only current week", "flag off"] as const) {
  test(`weekly logistics pay remains unavailable: ${scenario}`, async ({
    page,
    isMobile,
  }) => {
    const currentWeek = scenario === "only current week";
    await seed(page, currentWeek ? [8] : [1, 8]);
    await page.goto(query + (currentWeek ? "&life-weekly-pay=preview" : ""));
    const before = await bytes(page, [walletKey, ...invariantKeys]);
    await clickSun(page, isMobile);
    const daily = button(
      page,
      `Nhận 6 CNY tiền công ca ngày ${currentWeek ? 8 : 1}`,
    );
    await expect(daily).toBeVisible();
    await expect(button(page, request)).toHaveCount(0);
    expect(await bytes(page, [walletKey, ...invariantKeys])).toEqual(before);
    if (!currentWeek) {
      await daily.click();
      await expect
        .poll(() => ledger(page))
        .toMatchObject({
          fen: 600,
          applied: [mark(1)],
        });
      await expect(
        button(page, "Nhận 6 CNY tiền công ca ngày 8"),
      ).toBeVisible();
    }
  });
}
