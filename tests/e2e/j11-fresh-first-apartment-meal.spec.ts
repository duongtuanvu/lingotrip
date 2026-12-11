import { expect, test, type Page } from "@playwright/test";
import { leaseCookAndCleanFirstMeal } from "./helpers/j11-apartment-meal.ts";
import { playFreshPayrollWeek } from "./helpers/j11-fresh-payroll-week.ts";
import {
  completeFreshLogisticsShift,
  waitForNextLogisticsWorkday,
} from "./helpers/j11-logistics-shifts.ts";
import { buyMealGroceriesAndWalkHome } from "./helpers/j11-market-to-apartment.ts";

const walletKey = "lingotrip:life:wallet:v1:china";
const walkKey = "lingotrip:life:walk:v1:china";
const profileKey = "lingotrip:life:character:v1:china";
const careerKey = "lingotrip:life:career:logistics:v2:china";
const clockKey = "lingotrip:life:clock:v1:china";
const travelKeys = [
  "lingotrip:rpg:inventory:beijing:v1",
  "lingotrip:rpg:inventory:london:v1",
] as const;
const stored = (page: Page, keys: readonly string[]) =>
  page.evaluate((keys) => keys.map((key) => localStorage.getItem(key)), keys);
const save = async (page: Page, key: string) =>
  JSON.parse((await stored(page, [key]))[0] ?? "null");

test("fresh logistics character earns rent and cooks their first meal in the Beijing apartment", async ({
  page,
  context,
  isMobile,
  browserName,
}, info) => {
  test.setTimeout(600_000);
  // Only fresh Studio and actual gameplay controls write this browser's saves.
  await page.goto("/?life=create&destination=china");
  const travelBefore = await stored(page, travelKeys);
  await playFreshPayrollWeek(page, isMobile, browserName, info, {
    capture: false,
  });

  const sun = page.getByRole("region", {
    name: "Thực hành logistics ở chợ",
    exact: true,
  });
  const closeSun = sun.getByRole("button", { name: "Đóng", exact: true });
  if (isMobile) await closeSun.tap();
  else await closeSun.click();
  await expect(sun).not.toBeVisible();
  const retainedKeys = [walletKey, careerKey, clockKey, walkKey, profileKey];
  const beforePreview = await stored(page, retainedKeys);

  await test.step("Enable the grocery and home previews on the same saved journey", async () => {
    const url = new URL(page.url());
    for (const [flag, value] of [
      ["life-market-food", "mixed-preview"],
      ["life-home-meal", "preview"],
      ["life-home-cleaning", "preview"],
      ["life-apartment-renewal", "preview"],
    ]) {
      url.searchParams.set(flag, value);
    }
    await page.goto(url.href);
    await expect(
      page.getByRole("region", { name: "Khu đi thử Life" }).locator("canvas"),
    ).toHaveAttribute("data-scene", "market");
    await expect(page.getByLabel("Thời gian trong game")).toContainText(
      /Tuần 2.*Ngày 8.*08:00/u,
    );
    expect(await stored(page, retainedKeys)).toEqual(beforePreview);
  });

  await test.step("Work and claim two actual Monday and Tuesday shifts", async () => {
    await completeFreshLogisticsShift(page, isMobile, 8, { claim: true });
    await expect
      .poll(() => save(page, walletKey))
      .toMatchObject({
        inventory: { fen: 3600 },
      });
    await waitForNextLogisticsWorkday(page, isMobile, 8, 9);
    await completeFreshLogisticsShift(page, isMobile, 9, { claim: true });
    await expect
      .poll(() => save(page, walletKey))
      .toMatchObject({
        inventory: {
          journey: "beijing",
          fen: 4200,
          wallet: [1, 2, 3, 4, 5, 8, 9].map((day, index) => ({
            id: `life-wage-logistics-day-${day}`,
            deltaFen: 600,
            afterFen: 600 * (index + 1),
          })),
        },
      });
  });

  await test.step("Buy ingredients, leave the market and walk into the apartment", async () => {
    await buyMealGroceriesAndWalkHome(page, isMobile, {
      interruptBeforePayment: browserName === "chromium",
    });
  });
  await test.step("Pay rent once, cook, eat, clean up and restore the save after reload", async () => {
    await leaseCookAndCleanFirstMeal(page, isMobile);
  });

  const canvas = page
    .getByRole("region", { name: "Khu đi thử Life" })
    .locator("canvas");
  await expect(canvas).toHaveAttribute("data-scene", "beijing-life-apartment");
  await expect(page.getByLabel("Thời gian trong game")).toContainText(
    /Tuần 2.*Ngày 9.*08:05/u,
  );
  expect(await save(page, walletKey)).toMatchObject({
    destination: "china",
    inventory: { journey: "beijing", openingFen: 0, fen: 200 },
  });
  expect(await stored(page, [profileKey])).toEqual([beforePreview[4]]);
  expect(await stored(page, travelKeys)).toEqual(travelBefore);
  if (browserName === "chromium") {
    await canvas.screenshot({
      path: info.outputPath("fresh-first-apartment-meal.png"),
      scale: "css",
    });
    await test.step("Restore the same apartment and wallet twice without network", async () => {
      const preserved = [...retainedKeys, ...travelKeys];
      const beforeOffline = await stored(page, preserved);
      await expect
        .poll(() =>
          page.evaluate(() => Boolean(navigator.serviceWorker.controller)),
        )
        .toBe(true);
      await context.setOffline(true);
      try {
        for (let attempt = 0; attempt < 2; attempt++) {
          expect((await page.reload())?.fromServiceWorker()).toBe(true);
          await expect
            .poll(() => page.evaluate(() => navigator.onLine))
            .toBe(false);
          await expect(canvas).toHaveAttribute(
            "data-scene",
            "beijing-life-apartment",
          );
          await expect(page.getByLabel("Thời gian trong game")).toContainText(
            /Tuần 2.*Ngày 9.*08:05/u,
          );
          expect(await stored(page, preserved)).toEqual(beforeOffline);
        }
        await canvas.screenshot({
          path: info.outputPath("first-apartment-meal-offline.png"),
          scale: "css",
        });
      } finally {
        await context.setOffline(false);
      }
      await page.reload();
      await expect(canvas).toHaveAttribute(
        "data-scene",
        "beijing-life-apartment",
      );
      expect(await stored(page, preserved)).toEqual(beforeOffline);
    });
  }
});
