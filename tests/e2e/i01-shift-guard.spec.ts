import { expect, test, type Page } from "@playwright/test";
import {
  lifeOffice,
  lifeOfficeWorld,
} from "../../packages/core/life-office-world.ts";

const clockKey = "lingotrip:life:clock:v1:china";
const epoch = 11 * 60 + 59;
const url = "/?life=walk&destination=china";
const preview = url + "&life-clock=preview";
const record = (elapsedMinutes: number) => ({
  version: 1,
  destination: "china",
  clock: { version: 1, elapsedMinutes },
});
const clock = (page: Page) => page.getByLabel("Thời gian trong game");
const wait = (page: Page) =>
  page.getByRole("button", { name: "Chờ 15 phút", exact: true });
const confirm = (page: Page) =>
  page.getByRole("button", { name: "Xác nhận chờ", exact: true });
const read = (page: Page) =>
  page.evaluate((key) => localStorage.getItem(key), clockKey);
const expectClockSave = (page: Page, minute: number) =>
  expect.poll(() => read(page)).toBe(JSON.stringify(record(minute)));

async function seed(page: Page) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(
    (records) => {
      for (const [key, value] of Object.entries(records))
        if (localStorage.getItem(key) === null)
          localStorage.setItem(key, JSON.stringify(value));
    },
    {
      "lingotrip:life:character:v1:china": {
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
      "lingotrip:life:walk:v1:china": {
        version: 1,
        walk: { world: lifeOffice.world, position: lifeOfficeWorld.spawn },
      },
      [clockKey]: record(epoch),
    },
  );
}

test("waiting across an office shift end needs confirmation only in preview", async ({
  page,
  context,
}) => {
  await seed(page);
  await page.goto(preview);
  await expect(clock(page)).toContainText("11:59");
  const initial = await read(page);
  await wait(page).click();
  await expect(confirm(page)).toBeVisible();
  await expect(clock(page)).toContainText("11:59");
  expect(await read(page)).toBe(initial);
  await page.getByRole("button", { name: "Không chờ", exact: true }).click();
  await expect(confirm(page)).toHaveCount(0);
  expect(await read(page)).toBe(initial);

  await wait(page).click();
  await confirm(page).click();
  await expectClockSave(page, 12 * 60 + 14);
  await expect(clock(page)).toContainText("12:14");
  await expect(confirm(page)).toHaveCount(0);
  await page.reload();
  await expect(clock(page)).toContainText("12:14");
  await expectClockSave(page, 12 * 60 + 14);

  // Fresh non-preview local save: the legacy manual action still advances
  // directly, without the preview-only confirmation.
  const plainContext = await context.browser()!.newContext();
  try {
    const plain = await plainContext.newPage();
    await seed(plain);
    await plain.goto(url);
    await expect(clock(plain)).toContainText("11:59");
    await wait(plain).click();
    await expectClockSave(plain, 12 * 60 + 14);
    await expect(confirm(plain)).toHaveCount(0);
  } finally {
    await plainContext.close();
  }
});

test("the fast preview clock stops before noon until the player explicitly crosses", async ({
  page,
}) => {
  test.setTimeout(50_000);
  await seed(page);
  await page.goto(preview);
  await expect(clock(page)).toContainText("11:59");
  await page.getByLabel("Tốc độ đồng hồ").selectOption("fast");
  await page.getByRole("button", { name: "Chạy đồng hồ", exact: true }).click();
  const cross = page.getByRole("button", {
    name: "Chạy qua mốc ca",
    exact: true,
  });
  await expect(cross).toBeVisible({ timeout: 15_000 });
  await expect(clock(page)).toContainText("11:59");
  expect(await read(page)).toBe(JSON.stringify(record(epoch)));
  // Fast speed earns a full game minute over 3 seconds. Remaining parked for
  // longer than that verifies the pending boundary cannot progress by itself.
  await page.waitForTimeout(3_300);
  expect(await read(page)).toBe(JSON.stringify(record(epoch)));
  await expect(cross).toBeVisible();

  await cross.click();
  await expectClockSave(page, 12 * 60);
  await expect(clock(page)).toContainText("12:00");
  await expect(cross).toHaveCount(0);
});
