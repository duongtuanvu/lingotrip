import { expect, test, type Locator, type Page } from "@playwright/test";
import {
  officeConflictKey,
  writeOfficeConflict,
} from "../../apps/web/src/life-office-conflict-storage.ts";
import { officeStoryReviewKey } from "../../apps/web/src/life-office-story-review-storage.ts";
import {
  officeShiftStorageKey,
  writeOfficeShift,
} from "../../apps/web/src/life-office-shift-storage.ts";
import {
  officeConflictReports,
  type OfficeConflictProgress,
} from "../../packages/core/life-office-conflict.ts";
import type {
  OfficeStoryBranch,
  OfficeStoryRoute,
} from "../../packages/core/life-office-story-review.ts";
import { lifeOffice } from "../../packages/core/life-office-world.ts";
import { clearWordCard } from "./helpers/life-object.ts";

const preview =
  "/?life=walk&destination=china&life-story=preview&life-clock=preview";
const profileKey = "lingotrip:life:character:v1:china";
const walkKey = "lingotrip:life:walk:v1:china";
const walletKey = "lingotrip:life:wallet:v1:china";
const clockKey = "lingotrip:life:clock:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const londonKey = "lingotrip:rpg:inventory:london:v1";
const stable = [
  profileKey,
  walletKey,
  clockKey,
  officeShiftStorageKey,
  officeConflictKey,
  travelKey,
  londonKey,
];
const maiBadge = "data-life-office-review-mai-badge";
const deskBadge = "data-life-office-review-desk-badge";
const review = (page: Page) =>
  page.getByRole("region", { name: "Ôn cách báo lịch", exact: true });
const world = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life", exact: true });
const canvas = (page: Page) => world(page).locator("canvas");
const raw = (page: Page, keys: string[]) =>
  page.evaluate((keys) => keys.map((key) => localStorage.getItem(key)), keys);
const button = (locator: Page | Locator, name: string | RegExp) =>
  locator.getByRole("button", { name, exact: typeof name === "string" });

async function fixture(
  page: Page,
  branch: OfficeStoryBranch,
  route: OfficeStoryRoute,
) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const values = new Map<string, string>();
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
  };
  const locks = {
    request: async (_: string, callback: () => unknown) => callback(),
  } as Pick<LockManager, "request">;
  const scope = {
    mode: "life",
    destination: "china",
    role: "office",
    world: lifeOffice.world,
  };
  // The completed H14 and H20 fixture is built through canonical writers.
  // No J10 review state is seeded; its actions use the actual scene below.
  expect(
    await writeOfficeShift(
      scope,
      "available",
      { at: lifeOffice.coworker, type: "receive" },
      storage,
      locks,
    ),
  ).toEqual({ state: "saved", stage: "requested" });
  expect(
    await writeOfficeShift(
      scope,
      "requested",
      { at: lifeOffice.meetingBoard, type: "read-board" },
      storage,
      locks,
    ),
  ).toEqual({ state: "saved", stage: "board-read" });
  expect(
    await writeOfficeShift(
      scope,
      "board-read",
      {
        at: lifeOffice.meetingBoard,
        type: "book",
        room: "302",
        time: "16:00",
      },
      storage,
      locks,
    ),
  ).toEqual({ state: "saved", stage: "booked" });
  expect(
    await writeOfficeShift(
      scope,
      "booked",
      {
        at: lifeOffice.coworker,
        type: "report",
        choice: "confirmed",
      },
      storage,
      locks,
    ),
  ).toEqual({ state: "saved", stage: "completed" });

  const h20 = async (
    expected: OfficeConflictProgress,
    action: Parameters<typeof writeOfficeConflict>[2],
  ) =>
    expect(
      (await writeOfficeConflict(scope, expected, action, storage, locks))
        .state,
    ).toBe("saved");
  await h20(
    { stage: "available" },
    { at: lifeOffice.coworker, type: "receive" },
  );
  await h20(
    { stage: "requested" },
    { at: lifeOffice.meetingBoard, type: "read-board" },
  );
  await h20(
    { stage: "board-read" },
    { at: lifeOffice.meetingBoard, type: "select", choice: branch },
  );
  await h20(
    { stage: "selected", branch },
    { at: lifeOffice.coworker, type: "report", choice: branch },
  );

  const store = (key: string, value: unknown) =>
    values.set(key, JSON.stringify(value));
  store(profileKey, {
    version: 1,
    revision: 1,
    character: {
      destination: "china",
      role: "office",
      look: "traveler-male",
      beginning: "settling",
      goal: route === "partner" ? "friends" : "career",
      name: "Lữ khách An",
    },
  });
  // Start near the first real interaction, not at a completed review.
  store(walkKey, {
    version: 1,
    walk: { world: lifeOffice.world, position: { x: 4.8, y: 2.7 } },
  });
  store(clockKey, {
    version: 1,
    destination: "china",
    clock: { version: 1, elapsedMinutes: 4 * 1440 + 8 * 60 },
  });
  store(walletKey, {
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
  });
  store(travelKey, "untouched Travel");
  store(londonKey, "untouched London");
  expect(values.has(officeStoryReviewKey)).toBe(false);
  await page.addInitScript(
    (pairs) => {
      for (const [key, value] of pairs)
        if (localStorage.getItem(key) === null)
          localStorage.setItem(key, value);
    },
    [...values],
  );
  await page.goto(preview);
  await expect(canvas(page)).toHaveAttribute("data-scene", lifeOffice.world);
}

async function press(control: Locator, mobile: boolean) {
  if (mobile) await control.tap();
  else await control.click();
}

async function tapBadge(page: Page, mobile: boolean, attribute: string) {
  const view = canvas(page);
  await expect(view).toHaveAttribute("data-scene", lifeOffice.world);
  await expect(view).toHaveAttribute("data-camera-zoom", /\d/u);
  await expect(view).toHaveAttribute(attribute, /,/u);
  await view.scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      view.evaluate(async (el) => {
        const frame = () => {
          const rect = el.getBoundingClientRect();
          return [
            el.dataset.cameraX,
            el.dataset.cameraY,
            el.dataset.cameraZoom,
            rect.x,
            rect.y,
            rect.width,
            rect.height,
          ].join(",");
        };
        const prior = frame();
        for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
        return prior === frame();
      }),
    )
    .toBe(true);
  const at = await view.evaluate((el, key) => {
    const rect = el.getBoundingClientRect();
    const [x, y] = el.getAttribute(key)!.split(",").map(Number);
    const zoom = Number(el.dataset.cameraZoom);
    return {
      x: rect.x + rect.width / 2 + (x - Number(el.dataset.cameraX)) * zoom,
      y: rect.y + rect.height / 2 + (y - Number(el.dataset.cameraY)) * zoom,
    };
  }, attribute);
  await clearWordCard(page, at);
  expect(
    await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.tagName,
      at,
    ),
  ).toBe("CANVAS");
  if (mobile) await page.touchscreen.tap(at.x, at.y);
  else await page.mouse.click(at.x, at.y);
}

async function openAt(page: Page, mobile: boolean, attribute: string) {
  await tapBadge(page, mobile, attribute);
  const cta = button(page, "Ôn cách báo lịch");
  await expect(cta.or(review(page)).first()).toBeVisible({ timeout: 15_000 });
  if (await cta.isVisible()) await press(cta, mobile);
  await expect(review(page)).toBeVisible();
}
async function close(page: Page, mobile: boolean) {
  await press(button(review(page), "Đóng phần ôn"), mobile);
  await expect(review(page)).not.toBeVisible();
}
async function readReview(page: Page) {
  const [value] = await raw(page, [officeStoryReviewKey]);
  return JSON.parse(value ?? "null");
}

const scenarios = [
  {
    route: "solo",
    branch: "change-room",
    alternate: "change-time",
    name: "Tự ôn tại bàn làm việc",
    target: deskBadge,
  },
  {
    route: "partner",
    branch: "change-time",
    alternate: "change-room",
    name: "Luyện với Lý Mai",
    target: maiBadge,
  },
] as const;
for (const { route, branch, alternate, name, target } of scenarios) {
  test(`office review uses ${route} at its real target and remembers ${branch} without mutating H20`, async ({
    page,
    isMobile,
    browserName,
  }, info) => {
    test.setTimeout(110_000);
    await fixture(page, branch, route);
    const baseline = await raw(page, stable);
    const reports = officeConflictReports;
    const expected = { version: 1, branch, route, stage: "chosen" };
    const reportButton = (zh: string) =>
      review(page)
        .getByRole("button")
        .filter({
          has: page.getByText(zh, { exact: true }),
        });
    const correct = reportButton(reports[branch].zh);
    const wrong = reportButton(reports[alternate].zh);
    await openAt(page, isMobile, maiBadge);
    expect(await readReview(page)).toBeNull();
    await expect(button(review(page), "Tự ôn tại bàn làm việc")).toBeVisible();
    await expect(button(review(page), "Luyện với Lý Mai")).toBeVisible();
    await press(button(review(page), name), isMobile);
    await expect.poll(() => readReview(page)).toEqual(expected);
    if (route === "solo") {
      // A chosen station has no valid answer at the coworker's position.
      await expect(correct).toHaveCount(0);
    }
    await close(page, isMobile);

    await page.reload();
    await expect(canvas(page)).toHaveAttribute("data-scene", lifeOffice.world);
    await openAt(page, isMobile, target);
    await expect(correct).toBeVisible();
    await press(wrong, isMobile);
    await expect(review(page).getByRole("status")).not.toBeEmpty();
    expect(await readReview(page)).toEqual(expected);
    expect(await raw(page, stable)).toEqual(baseline);
    await press(correct, isMobile);
    await expect
      .poll(() => readReview(page))
      .toEqual({ ...expected, stage: "completed" });
    const [written] = await raw(page, [officeStoryReviewKey]);
    await expect(review(page)).toContainText(
      "Bạn đã chọn đúng câu báo lịch họp đã chốt.",
    );
    await expect(review(page)).toContainText(reports[branch].pinyin);
    await expect(correct).toHaveCount(0);
    if (browserName === "chromium")
      await review(page).screenshot({
        path: info.outputPath(`office-review-${route}.png`),
        scale: "css",
      });
    await close(page, isMobile);
    await page.reload();
    await expect(canvas(page)).toHaveAttribute("data-scene", lifeOffice.world);
    await openAt(page, isMobile, target);
    await expect(review(page)).toContainText(reports[branch].zh);
    await expect(review(page)).toContainText(reports[branch].vi);
    await expect(correct).toHaveCount(0);
    await expect(button(review(page), name)).toHaveCount(0);
    expect(await raw(page, [officeStoryReviewKey])).toEqual([written]);
    expect(await raw(page, stable)).toEqual(baseline);
    await close(page, isMobile);
    await press(button(page, "Kế hoạch cuộc sống"), isMobile);
    const journal = page.getByRole("dialog", { name: "Kế hoạch cuộc sống" });
    await press(
      journal.getByText("Câu báo lịch đã ôn", { exact: true }),
      isMobile,
    );
    await expect(
      journal.getByText(reports[branch].zh, { exact: true }),
    ).toBeVisible();
    await expect(
      journal.getByText(reports[branch].vi, { exact: true }),
    ).toBeVisible();
  });
}
