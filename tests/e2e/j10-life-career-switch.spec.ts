import { expect, test, type Locator, type Page } from "@playwright/test";
import {
  applyLogistics,
  claimLogisticsWage,
  logisticsKey,
} from "../../apps/web/src/life-logistics-storage.ts";
import {
  officeShiftStorageKey,
  writeOfficeShift,
} from "../../apps/web/src/life-office-shift-storage.ts";
import { lifeOffice } from "../../packages/core/life-office-world.ts";

const studio = "/?life=create&destination=china";
const base = "/?life=walk&destination=china&life-clock=preview";
const preview = base + "&life-story=preview";
const profileKey = "lingotrip:life:character:v1:china";
const clockKey = "lingotrip:life:clock:v1:china";
const walletKey = "lingotrip:life:wallet:v1:china";
const walkKey = "lingotrip:life:walk:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const londonKey = "lingotrip:rpg:inventory:london:v1";
const protectedKeys = [
  clockKey,
  walletKey,
  logisticsKey,
  officeShiftStorageKey,
  travelKey,
  londonKey,
];
const currentWorld = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life", exact: true });
const canvas = (page: Page) => currentWorld(page).locator("canvas");
const story = (page: Page) =>
  page.getByRole("dialog", { name: "Kế hoạch cuộc sống", exact: true });
const button = (container: Locator | Page, name: string) =>
  container.getByRole("button", { name, exact: true });
const startSwitch = (page: Page) => button(story(page), "Đổi nghề");
const confirm = (page: Page) => button(story(page), "Xác nhận đổi nghề");
const openStory = async (page: Page, mobile: boolean) => {
  await press(button(page, "Kế hoạch cuộc sống"), mobile);
  await expect(story(page)).toBeVisible();
};
const read = (page: Page, keys: string[]) =>
  page.evaluate((keys) => keys.map((key) => localStorage.getItem(key)), keys);

async function press(control: Locator, mobile: boolean) {
  if (mobile) await control.tap();
  else await control.click();
}
async function profile(page: Page) {
  const [raw] = await read(page, [profileKey]);
  if (!raw) throw Error("China profile missing");
  return JSON.parse(raw);
}
async function records(
  shift: "paid" | "held" | "unpaid",
  at: "street" | "office",
) {
  const state = new Map<string, string>();
  const storage = {
    getItem: (key: string) => state.get(key) ?? null,
    setItem: (key: string, value: string) => void state.set(key, value),
  };
  const locks = {
    request: async (_: string, callback: () => unknown) => callback(),
  } as Pick<LockManager, "request">;
  const market = {
    destination: "china",
    world: "market",
    role: "logistics",
  } as const;
  // Prepare real storage records, not a mocked receipt or quest.
  await applyLogistics(
    market,
    { type: "accept", at: "sun" },
    1,
    storage,
    locks,
  );
  await applyLogistics(
    market,
    { type: "label", at: "packing-station", choice: "daily-salt" },
    1,
    storage,
    locks,
  );
  if (shift !== "held")
    await applyLogistics(
      market,
      { type: "handoff", at: "sun" },
      1,
      storage,
      locks,
    );
  if (shift === "paid")
    expect(await claimLogisticsWage(market, 1, storage, locks)).toBe("paid");
  const logistics = JSON.parse(state.get(logisticsKey)!);
  expect(logistics.phase).toBe(shift === "held" ? "labeled" : "handed-off");
  if (shift !== "paid") expect(state.get(walletKey)).toBeUndefined();
  else
    expect(JSON.parse(state.get(walletKey)!).inventory.wallet).toEqual([
      { id: "life-wage-logistics-day-1", deltaFen: 600, afterFen: 600 },
    ]);

  const office = {
    mode: "life",
    destination: "china",
    world: lifeOffice.world,
    role: "office",
  };
  expect(
    await writeOfficeShift(
      office,
      "available",
      { type: "receive", at: lifeOffice.coworker },
      storage,
      locks,
    ),
  ).toEqual({ state: "saved", stage: "requested" });
  expect(
    await writeOfficeShift(
      office,
      "requested",
      { type: "read-board", at: lifeOffice.meetingBoard },
      storage,
      locks,
    ),
  ).toEqual({ state: "saved", stage: "board-read" });
  expect(
    await writeOfficeShift(
      office,
      "board-read",
      { type: "book", at: lifeOffice.meetingBoard, room: "302", time: "16:00" },
      storage,
      locks,
    ),
  ).toEqual({ state: "saved", stage: "booked" });
  expect(
    await writeOfficeShift(
      office,
      "booked",
      { type: "report", at: lifeOffice.coworker, choice: "confirmed" },
      storage,
      locks,
    ),
  ).toEqual({ state: "saved", stage: "completed" });

  const set = (key: string, value: unknown) =>
    state.set(key, JSON.stringify(value));
  set(clockKey, {
    version: 1,
    destination: "china",
    clock: {
      version: 1,
      elapsedMinutes: (shift === "held" ? 0 : 1440) + 8 * 60,
    },
  });
  set(walkKey, {
    version: 1,
    walk:
      at === "street"
        ? { world: lifeOffice.street, position: lifeOffice.doorstep }
        : { world: lifeOffice.world, position: { x: 4.8, y: 2.7 } },
  });
  set(travelKey, "unmodified Travel");
  set(londonKey, "unmodified London");
  return [...state];
}
async function setup(
  page: Page,
  mobile: boolean,
  shift: "paid" | "held" | "unpaid",
  at: "street" | "office",
  role: "logistics" | "office" = "logistics",
  query = preview,
) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(
    (entries) => {
      for (const [key, value] of entries)
        if (localStorage.getItem(key) === null)
          localStorage.setItem(key, value);
    },
    await records(shift, at),
  );
  await page.goto(studio);
  await page.getByLabel("Tên hiển thị").fill("Lữ khách An");
  await page.getByLabel("Nghề nghiệp").selectOption(role);
  await page.getByLabel("Hoàn cảnh khởi đầu").selectOption("settling");
  await page.getByLabel("Mục tiêu").selectOption("career");
  await press(button(page, "Lưu nhân vật mới"), mobile);
  await expect(page.getByRole("status")).toContainText(
    "Đã lưu nhân vật trên thiết bị này.",
  );
  await page.goto(query);
  await expect(canvas(page)).toHaveAttribute(
    "data-scene",
    at === "street" ? lifeOffice.street : lifeOffice.world,
  );
}
async function closeStory(page: Page, mobile: boolean) {
  await press(button(story(page), "Đóng kế hoạch"), mobile);
  await expect(story(page)).not.toBeVisible();
}

test("J10 safe career round trip changes role only and preserves the same Dongcheng point and both work records", async ({
  page,
  isMobile,
  browserName,
}, info) => {
  test.setTimeout(150_000);
  await setup(page, isMobile, "paid", "street");
  const original = await profile(page);
  const [originalBytes] = await read(page, [profileKey]);
  const stable = await read(page, protectedKeys);
  await expect(currentWorld(page)).toHaveAttribute(
    "data-position",
    "8.24,3.59",
  );
  await openStory(page, isMobile);
  await expect(
    story(page).locator("[data-life-story-step='logistics-paid']"),
  ).toHaveAttribute("data-complete", "true");
  await press(startSwitch(page), isMobile);
  await expect(confirm(page)).toBeVisible();
  expect(await read(page, [profileKey])).toEqual([originalBytes]);
  await press(button(story(page), "Hủy đổi nghề"), isMobile);
  await expect(confirm(page)).toHaveCount(0);
  expect(await read(page, [profileKey])).toEqual([originalBytes]);
  expect(await read(page, protectedKeys)).toEqual(stable);

  await press(startSwitch(page), isMobile);
  await press(confirm(page), isMobile);
  await expect
    .poll(() => profile(page))
    .toEqual({
      ...original,
      revision: original.revision + 1,
      character: { ...original.character, role: "office" },
    });
  await expect(canvas(page)).toHaveAttribute("data-scene", lifeOffice.street);
  await expect(canvas(page)).toHaveAttribute("data-career-model", /-office$/, {
    timeout: 15000,
  });
  await expect(currentWorld(page)).toHaveAttribute(
    "data-position",
    "8.24,3.59",
  );
  const plan = story(page);
  if (!(await plan.isVisible())) await openStory(page, isMobile);
  await expect(
    plan.locator("[data-life-story-step='office-reported']"),
  ).toHaveAttribute("data-complete", "true");
  await expect(
    plan.locator("[data-life-story-step='logistics-paid']"),
  ).toHaveCount(0);
  expect(await read(page, protectedKeys)).toEqual(stable);
  if (browserName === "chromium")
    await plan.screenshot({
      path: info.outputPath("life-career-switch-office.png"),
      scale: "css",
    });

  await press(startSwitch(page), isMobile);
  await press(confirm(page), isMobile);
  await expect
    .poll(() => profile(page))
    .toEqual({ ...original, revision: original.revision + 2 });
  await expect(canvas(page)).toHaveAttribute(
    "data-career-model",
    /-logistics$/,
    { timeout: 30000 },
  );
  await expect(canvas(page)).toHaveAttribute("data-scene", lifeOffice.street);
  await expect(currentWorld(page)).toHaveAttribute(
    "data-position",
    "8.24,3.59",
  );
  if (await plan.isVisible()) await closeStory(page, isMobile);
  await page.reload();
  await expect(canvas(page)).toHaveAttribute("data-scene", lifeOffice.street);
  await expect(currentWorld(page)).toHaveAttribute(
    "data-position",
    "8.24,3.59",
  );
  await openStory(page, isMobile);
  await expect(
    plan.locator("[data-life-story-step='logistics-paid']"),
  ).toHaveAttribute("data-complete", "true");
  expect(await read(page, protectedKeys)).toEqual(stable);
});

for (const shift of ["held", "unpaid"] as const) {
  test(`J10 won't let a logistics profile switch roles while a shift is ${shift}`, async ({
    page,
    isMobile,
  }) => {
    test.setTimeout(60_000);
    await setup(page, isMobile, shift, "street");
    const stable = await read(page, [profileKey, ...protectedKeys]);
    await openStory(page, isMobile);
    await press(startSwitch(page), isMobile);
    await expect(story(page)).toContainText(
      shift === "held"
        ? "Bạn còn ca logistics chưa bàn giao."
        : "Bạn còn tiền công logistics chưa lĩnh.",
    );
    await expect(confirm(page)).toHaveCount(0);
    expect(await read(page, [profileKey, ...protectedKeys])).toEqual(stable);
  });
}

test("J10 does not offer a career switch inside the office or without story preview", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(65_000);
  await setup(page, isMobile, "paid", "office", "office");
  const stable = await read(page, [profileKey, ...protectedKeys]);
  await openStory(page, isMobile);
  if (await startSwitch(page).count())
    await expect(startSwitch(page)).toBeDisabled();
  await expect(confirm(page)).toHaveCount(0);
  await closeStory(page, isMobile);
  await page.goto(base);
  await expect(canvas(page)).toHaveAttribute("data-scene", lifeOffice.world);
  await expect(button(page, "Kế hoạch cuộc sống")).toHaveCount(0);
  expect(await read(page, [profileKey, ...protectedKeys])).toEqual(stable);
});
