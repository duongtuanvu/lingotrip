import { expect, test, type Locator, type Page } from "@playwright/test";
import { lifeOffice } from "../../packages/core/life-office-world.ts";

const studio = "/?life=create&destination=china";
const preview =
  "/?life=walk&destination=china&life-story=preview&life-clock=preview";
const profileKey = "lingotrip:life:character:v1:china";
const clockKey = "lingotrip:life:clock:v1:china";
const walletKey = "lingotrip:life:wallet:v1:china";
const officeKey = "lingotrip:life:career:v1:china:office-meeting";
const otherCareerKey = "lingotrip:life:career:logistics:v2:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const londonKey = "lingotrip:rpg:inventory:london:v1";
const flowKey = "lingotrip:life:walk:v1:china";
const lockedKeys = [
  clockKey,
  walletKey,
  officeKey,
  otherCareerKey,
  travelKey,
  londonKey,
  flowKey,
];
const read = (page: Page, keys: string[]) =>
  page.evaluate((keys) => keys.map((key) => localStorage.getItem(key)), keys);
const button = (container: Page | Locator, name: string) =>
  container.getByRole("button", { name, exact: true });
const story = (page: Page) =>
  page.getByRole("dialog", { name: "Kế hoạch cuộc sống", exact: true });
const world = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life", exact: true });
const canvas = (page: Page) => world(page).locator("canvas");
const currentGoal = (page: Page) => story(page).locator(".life-story-goal");
const officeStep = (page: Page) =>
  story(page).locator("[data-life-story-step='office-reported']");
const goalField = (page: Page) =>
  story(page).getByRole("combobox", { name: "Mục tiêu mới", exact: true });
const launch = (page: Page) => button(page, "Kế hoạch cuộc sống");
async function press(control: Locator, mobile: boolean) {
  if (mobile) await control.tap();
  else await control.click();
}

async function setup(page: Page, mobile: boolean) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  // Preserve supplied inputs, not an action from B02. H14's real authored
  // journey is verified in j10-life-story.spec.ts, not repeated here.
  await page.addInitScript(
    (records) => {
      for (const [key, value] of Object.entries(records))
        if (localStorage.getItem(key) === null)
          localStorage.setItem(key, JSON.stringify(value));
    },
    {
      [clockKey]: {
        version: 1,
        destination: "china",
        clock: { version: 1, elapsedMinutes: 4 * 1440 + 8 * 60 },
      },
      [walletKey]: {
        version: 1,
        destination: "china",
        inventory: {
          version: 1,
          journey: "beijing",
          openingFen: 0,
          fen: 0,
          wallet: [],
          applied: [],
          lines: [],
        },
      },
      [officeKey]: { version: 1, stage: "completed" },
      [travelKey]: "unchanged Travel",
      [londonKey]: "unchanged London",
    },
  );
  await page.goto(studio);
  await page.getByLabel("Tên hiển thị").fill("Lữ khách An");
  await page.getByLabel("Nghề nghiệp").selectOption("office");
  await page.getByLabel("Hoàn cảnh khởi đầu").selectOption("settling");
  await page.getByLabel("Mục tiêu").selectOption("career");
  await press(button(page, "Lưu nhân vật mới"), mobile);
  await expect(page.getByRole("status")).toContainText(
    "Đã lưu nhân vật trên thiết bị này.",
  );
  await page.goto(preview);
  await expect(canvas(page)).toHaveAttribute("data-scene", lifeOffice.world);
  await expect(world(page)).toHaveAttribute("data-position", /\d+,/);
  await expect(launch(page)).toBeEnabled();
}
async function open(page: Page, mobile: boolean) {
  await press(launch(page), mobile);
  await expect(story(page)).toBeVisible();
}
async function edit(page: Page, mobile: boolean) {
  await press(button(story(page), "Đổi mục tiêu"), mobile);
  await expect(goalField(page)).toBeVisible();
}
async function profile(page: Page) {
  const [record] = await read(page, [profileKey]);
  if (!record) throw Error("Missing China profile");
  return JSON.parse(record);
}

test("J10 goal edit is optional, rebases one profile revision and never resets the current scene or earned evidence", async ({
  page,
  isMobile,
  browserName,
}, info) => {
  test.setTimeout(80_000);
  await setup(page, isMobile);
  const lockedBefore = await read(page, lockedKeys);
  const locationBefore = await world(page).getAttribute("data-position");
  const canvasBefore = await canvas(page).elementHandle();
  if (!canvasBefore) throw Error("Missing current world canvas");
  const [originalBytes] = await read(page, [profileKey]);
  const original = await profile(page);
  await open(page, isMobile);
  await expect(currentGoal(page)).toHaveText(
    "Mục tiêu: Giao tiếp tốt ở nơi làm việc.",
  );
  await expect(officeStep(page)).toHaveAttribute("data-complete", "true");
  await edit(page, isMobile);
  await expect(goalField(page)).toHaveValue("career");
  await goalField(page).selectOption("independence");
  expect(await read(page, [profileKey])).toEqual([originalBytes]);
  await press(button(story(page), "Hủy đổi mục tiêu"), isMobile);
  await expect(goalField(page)).toHaveCount(0);
  await expect(currentGoal(page)).toHaveText(
    "Mục tiêu: Giao tiếp tốt ở nơi làm việc.",
  );
  expect(await read(page, [profileKey])).toEqual([originalBytes]);
  expect(await read(page, lockedKeys)).toEqual(lockedBefore);

  await edit(page, isMobile);
  await goalField(page).selectOption("friends");
  await press(button(story(page), "Lưu mục tiêu"), isMobile);
  await expect(story(page)).toContainText("Đã đổi mục tiêu.");
  await expect(currentGoal(page)).toHaveText(
    "Mục tiêu: Kết bạn và làm quen với thành phố.",
  );
  await expect(officeStep(page)).toHaveAttribute("data-complete", "true");
  await expect
    .poll(() => profile(page))
    .toEqual({
      ...original,
      revision: original.revision + 1,
      character: { ...original.character, goal: "friends" },
    });
  await expect(world(page)).toHaveAttribute("data-position", locationBefore!);
  expect(
    await canvas(page).evaluate(
      (current, previous) => current === previous,
      canvasBefore,
    ),
  ).toBe(true);
  expect(await read(page, lockedKeys)).toEqual(lockedBefore);
  if (browserName === "chromium")
    await story(page).screenshot({
      path: info.outputPath("life-story-changed-goal.png"),
      scale: "css",
    });
  await press(button(story(page), "Đóng kế hoạch"), isMobile);
  await page.reload();
  await expect(canvas(page)).toHaveAttribute("data-scene", lifeOffice.world);
  await expect(world(page)).toHaveAttribute("data-position", locationBefore!);
  await open(page, isMobile);
  await expect(currentGoal(page)).toHaveText(
    "Mục tiêu: Kết bạn và làm quen với thành phố.",
  );
  await expect(officeStep(page)).toHaveAttribute("data-complete", "true");
  expect(await read(page, lockedKeys)).toEqual(lockedBefore);
});

test("J10 stale goal draft cannot overwrite a newer profile name saved in a second tab", async ({
  page,
  context,
  isMobile,
}) => {
  test.setTimeout(80_000);
  await setup(page, isMobile);
  const initialProfile = await profile(page);
  const baseline = await read(page, lockedKeys);
  await open(page, isMobile);
  await edit(page, isMobile);
  await goalField(page).selectOption("friends");
  const other = await context.newPage();
  try {
    await other.goto(studio);
    await expect(other.getByLabel("Tên hiển thị")).toHaveValue("Lữ khách An");
    await other.getByLabel("Tên hiển thị").fill("Lữ khách Bình");
    await press(button(other, "Lưu nhân vật mới"), isMobile);
    await expect(other.getByRole("status")).toContainText(
      "Đã lưu nhân vật trên thiết bị này.",
    );
    const [authoritative] = await read(other, [profileKey]);
    expect(JSON.parse(authoritative!)).toEqual({
      ...initialProfile,
      revision: initialProfile.revision + 1,
      character: { ...initialProfile.character, name: "Lữ khách Bình" },
    });
    await page.bringToFront();
    await press(button(story(page), "Lưu mục tiêu"), isMobile);
    await expect(story(page)).toContainText("Hồ sơ đã thay đổi ở tab khác.");
    expect(await read(page, [profileKey])).toEqual([authoritative]);
    expect(await read(page, lockedKeys)).toEqual(baseline);
    await expect(officeStep(page)).toHaveAttribute("data-complete", "true");
  } finally {
    await other.close();
  }
});
