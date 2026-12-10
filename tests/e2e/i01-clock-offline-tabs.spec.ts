import { expect, test, type Page } from "@playwright/test";
import {
  lifeOffice,
  lifeOfficeWorld,
} from "../../packages/core/life-office-world.ts";

const url = "/?life=walk&destination=china&life-clock=preview";
const clockKey = "lingotrip:life:clock:v1:china";
const staticKeys = [
  "lingotrip:life:character:v1:china",
  "lingotrip:life:wallet:v1:china",
  "lingotrip:rpg:inventory:beijing:v1",
];
const initial = 8 * 60;

async function seed(page: Page) {
  await page.addInitScript(
    (records) => {
      for (const [key, value] of Object.entries(records))
        if (localStorage.getItem(key) === null)
          localStorage.setItem(key, JSON.stringify(value));
    },
    {
      [staticKeys[0]]: {
        version: 1,
        revision: 1,
        character: {
          destination: "china",
          look: "traveler-male",
          role: "office",
          beginning: "settling",
          goal: "career",
          name: "Lữ khách An",
        },
      },
      [staticKeys[2]]: "unchanged-travel",
      "lingotrip:life:walk:v1:china": {
        version: 1,
        walk: { world: lifeOffice.world, position: lifeOfficeWorld.spawn },
      },
      [clockKey]: {
        version: 1,
        destination: "china",
        clock: { version: 1, elapsedMinutes: initial },
      },
    },
  );
}
const stored = (page: Page, keys: string[]) =>
  page.evaluate((keys) => keys.map((key) => localStorage.getItem(key)), keys);
const raw = (page: Page) => stored(page, [clockKey]);
const minute = async (page: Page) =>
  Number(JSON.parse((await raw(page))[0] ?? "null")?.clock?.elapsedMinutes);
const play = (page: Page) =>
  page.getByRole("button", { name: "Chạy đồng hồ", exact: true });
const pause = (page: Page) =>
  page.getByRole("button", { name: "Tạm dừng đồng hồ", exact: true });
const world = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" }).locator("canvas");
const validateMap = (page: Page) =>
  expect(world(page)).toHaveAttribute("data-scene", lifeOffice.world, {
    timeout: 20_000,
  });

async function waitForFocused(page: Page, focused: boolean) {
  await expect
    .poll(() => page.evaluate(() => document.hasFocus()))
    .toBe(focused);
  if (focused)
    await expect
      .poll(() => page.evaluate(() => document.visibilityState))
      .toBe("visible");
}
async function fastForward(page: Page, from: number) {
  await page.getByLabel("Tốc độ đồng hồ").selectOption("fast");
  await play(page).click();
  await expect
    .poll(() => minute(page), { timeout: 15_000 })
    .toBeGreaterThan(from);
}
async function noAccrual(page: Page) {
  const before = await raw(page);
  // Fast accrues a game minute every three active real seconds. Check for
  // longer than that, without asserting exact browser scheduling on resume.
  await page.waitForTimeout(3_400);
  expect(await raw(page)).toEqual(before);
}
const lease = (page: Page) =>
  page.evaluate(async (key) => {
    const locks = await navigator.locks.query();
    return (locks.held ?? [])
      .filter(({ name }) => name === key + ":foreground")
      .map(({ mode, clientId }) => ({ mode, clientId }));
  }, clockKey);

test("a real second-tab Web Lock prevents any concurrent clock write until released", async ({
  page,
  context,
}) => {
  test.setTimeout(80_000);
  await seed(page);
  await page.goto(url);
  await validateMap(page);
  const second = await context.newPage();
  try {
    await second.goto(url);
    await validateMap(second);
    // Headless Chromium may report both pages focused. Use direct contention
    // on the same real Web Lock; do not simulate visibility or app writes.
    await second.evaluate((key) => {
      const control = window as Window & { releaseTestClockLease?: () => void };
      void navigator.locks.request(
        key + ":foreground",
        () =>
          new Promise<void>((resolve) => {
            control.releaseTestClockLease = resolve;
          }),
      );
    }, clockKey);
    await expect.poll(() => lease(second)).toHaveLength(1);
    const firstOwner = (await lease(second))[0].clientId;
    await page.bringToFront();
    await waitForFocused(page, true);
    await page.getByLabel("Tốc độ đồng hồ").selectOption("fast");
    await play(page).click();
    await noAccrual(page);
    expect(await minute(page)).toBe(initial);
    expect((await lease(page))[0].clientId).toBe(firstOwner);

    await second.evaluate(() => {
      (
        window as Window & { releaseTestClockLease?: () => void }
      ).releaseTestClockLease?.();
    });
    await expect
      .poll(() => minute(page), { timeout: 15_000 })
      .toBeGreaterThan(initial);
    const acquired = await lease(page);
    expect(acquired).toHaveLength(1);
    expect(acquired[0].mode).toBe("exclusive");
    expect(acquired[0].clientId).not.toBe(firstOwner);
    await pause(page).click();
    await expect.poll(() => lease(page)).toEqual([]);
    await noAccrual(page);
  } finally {
    await second.close();
  }
});

test("offline service-worker reopen restores a paused canonical clock and can continue locally", async ({
  page,
  context,
}) => {
  test.setTimeout(85_000);
  await seed(page);
  await page.goto(url);
  await validateMap(page);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect
    .poll(() =>
      page.evaluate(() => Boolean(navigator.serviceWorker.controller)),
    )
    .toBe(true);
  await validateMap(page);
  await page.bringToFront();
  await waitForFocused(page, true);
  await fastForward(page, initial);
  await pause(page).click();
  const saved = await raw(page);
  const protectedRecords = await stored(page, staticKeys);
  const pausedMinute = await minute(page);

  await context.setOffline(true);
  try {
    const navigation = await page.reload();
    expect(navigation?.fromServiceWorker()).toBe(true);
    await expect.poll(() => page.evaluate(() => navigator.onLine)).toBe(false);
    await validateMap(page);
    await expect(play(page)).toBeVisible();
    expect(await raw(page)).toEqual(saved);
    await noAccrual(page);

    await page.bringToFront();
    await waitForFocused(page, true);
    await fastForward(page, pausedMinute);
    await pause(page).click();
    const continued = await raw(page);
    expect(continued).not.toEqual(saved);
    expect(JSON.parse(continued[0]!)).toEqual({
      version: 1,
      destination: "china",
      clock: { version: 1, elapsedMinutes: await minute(page) },
    });
    await page.reload();
    await validateMap(page);
    await expect(play(page)).toBeVisible();
    expect(await raw(page)).toEqual(continued);
    expect(await stored(page, staticKeys)).toEqual(protectedRecords);
  } finally {
    await context.setOffline(false);
  }
});
