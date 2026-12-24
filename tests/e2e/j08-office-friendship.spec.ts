import { expect, test, type Locator, type Page } from "@playwright/test";
import {
  officeShiftStorageKey,
  writeOfficeShift,
} from "../../apps/web/src/life-office-shift-storage.ts";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import {
  lifeOffice,
  lifeOfficeWorld,
} from "../../packages/core/life-office-world.ts";
import type { Point } from "../../packages/core/world.ts";
import { clearWordCard } from "./helpers/life-object.ts";

const base = "/?life=walk&destination=china&life-clock=preview";
const preview = base + "&life-office-friendship=preview";
const save = "lingotrip:life:event:v1:china:office-friendship";
const phoneState = "lingotrip:life:event:v1:china:home-checkin";
const birthday = "lingotrip:life:event:v1:china:sun-friendship-birthday";
const clock = "lingotrip:life:clock:v1:china";
const profile = "lingotrip:life:character:v1:china";
const walk = "lingotrip:life:walk:v1:china";
const lifeWallet = "lingotrip:life:wallet:v1:china";
const travel = "lingotrip:rpg:inventory:beijing:v1";
const london = "lingotrip:rpg:inventory:london:v1";
const oldKeys = [
  profile,
  clock,
  lifeWallet,
  travel,
  london,
  officeShiftStorageKey,
  "lingotrip:life:career:v1:china:office-conflict",
  phoneState,
  birthday,
];
const maiBadge = "data-life-office-friendship-mai-badge";
const cabinetBadge = "data-life-office-friendship-cabinet-badge";
const officeDoor = "data-life-office-door-hit";
const cabinet = "Biên bản cuộc họp";
const wrongFolder = "Danh sách khách đến văn phòng";
const region = (page: Page) =>
  page.getByRole("region", { name: "Giúp Lý Mai ở văn phòng", exact: true });
const stage = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
const canvas = (page: Page) => stage(page).locator("canvas");
const button = (page: Page, name: string) =>
  region(page).getByRole("button", { name, exact: true });
const values = (page: Page, keys = oldKeys) =>
  page.evaluate((keys) => keys.map((key) => localStorage.getItem(key)), keys);

async function seed(
  page: Page,
  mobile: boolean,
  { completed = true, enabled = true } = {},
) {
  const records = new Map<string, string>();
  const storage = {
    getItem: (key: string) => records.get(key) ?? null,
    setItem: (key: string, value: string) => void records.set(key, value),
  };
  const locks = {
    request: async (_: string, callback: () => unknown) => callback(),
  } as Pick<LockManager, "request">;
  if (completed) {
    const scope = {
      mode: "life",
      destination: "china",
      world: lifeOffice.world,
      role: "office",
    };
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
        { at: lifeOffice.coworker, type: "report", choice: "confirmed" },
        storage,
        locks,
      ),
    ).toEqual({ state: "saved", stage: "completed" });
  }
  const record = (key: string, value: unknown) =>
    records.set(key, JSON.stringify(value));
  record(profile, {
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
  });
  record(clock, {
    version: 1,
    destination: "china",
    clock: { version: 1, elapsedMinutes: 1440 + 600 },
  });
  record(walk, {
    version: 1,
    walk: { world: lifeOffice.street, position: { x: 8.24, y: 4.7 } },
  });
  record(lifeWallet, {
    version: 1,
    destination: "china",
    inventory: {
      version: 1,
      journey: "beijing",
      fen: 0,
      openingFen: 0,
      applied: [],
      wallet: [],
      lines: [],
    },
  });
  record(travel, "travel-intact");
  record(london, "london-intact");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(
    (data) => {
      for (const [key, value] of data)
        if (localStorage.getItem(key) === null)
          localStorage.setItem(key, value);
    },
    [...records],
  );
  await page.goto(enabled ? preview : base);
  await expect(canvas(page)).toHaveAttribute("data-scene", lifeOffice.street);
  await tap(page, officeDoor, mobile);
  await expect(canvas(page)).toHaveAttribute("data-scene", lifeOffice.world, {
    timeout: 15_000,
  });
}

async function tap(page: Page, target: string | Point, mobile = false) {
  const render = canvas(page);
  if (typeof target === "string")
    await expect(render).toHaveAttribute(target, /,/u);
  await render.scrollIntoViewIfNeeded();
  await expect(render).toHaveAttribute("data-camera-zoom", /\d/u);
  await expect
    .poll(() =>
      render.evaluate(async (el) => {
        const read = () => {
          const b = el.getBoundingClientRect();
          return [el.dataset.cameraX, el.dataset.cameraY, b.x, b.y].join(",");
        };
        const before = read();
        await new Promise(requestAnimationFrame);
        await new Promise(requestAnimationFrame);
        return read() === before;
      }),
    )
    .toBe(true);
  const at = await render.evaluate((el, target) => {
    const rect = el.getBoundingClientRect();
    const [x, y] =
      typeof target === "string"
        ? el.getAttribute(target)!.split(",").map(Number)
        : [target.x, target.y];
    const zoom = Number(el.dataset.cameraZoom);
    return {
      x: rect.x + rect.width / 2 + (x - Number(el.dataset.cameraX)) * zoom,
      y: rect.y + rect.height / 2 + (y - Number(el.dataset.cameraY)) * zoom,
    };
  }, target);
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
async function press(action: Locator, mobile: boolean) {
  if (mobile) await action.tap();
  else await action.click();
}
async function dismiss(page: Page, mobile: boolean) {
  if (await button(page, "Đóng").isVisible()) {
    await press(button(page, "Đóng"), mobile);
    await expect(region(page)).toHaveCount(0);
  }
}

test("help Lý Mai by fetching the correct physical office folder and remember it after reload", async ({
  page,
  isMobile,
  browserName,
}, info) => {
  test.setTimeout(80_000);
  await seed(page, isMobile);
  const before = await values(page);
  await tap(page, maiBadge, isMobile);
  await expect(button(page, "Giúp Lý Mai")).toBeEnabled();
  expect(await values(page, [save])).toEqual([null]);
  await press(button(page, "Giúp Lý Mai"), isMobile);
  await expect(canvas(page)).toHaveAttribute(cabinetBadge, /,/u);
  await expect(button(page, "Trao hồ sơ")).toHaveCount(0);
  await dismiss(page, isMobile);
  await tap(page, cabinetBadge, isMobile);
  await expect(button(page, wrongFolder)).toBeEnabled();
  const accepted = await values(page, [save]);
  expect(accepted[0]).not.toBeNull();
  await press(button(page, wrongFolder), isMobile);
  await expect(region(page)).toContainText(
    "Đây không phải tập hồ sơ Lý Mai cần.",
  );
  await expect(button(page, cabinet)).toBeEnabled();
  expect(await values(page, [save])).toEqual(accepted);
  await press(button(page, cabinet), isMobile);
  await expect(button(page, cabinet)).toHaveCount(0);
  await dismiss(page, isMobile);
  await tap(page, maiBadge, isMobile);
  await expect(button(page, "Trao hồ sơ")).toBeEnabled();
  await press(button(page, "Trao hồ sơ"), isMobile);
  await expect(button(page, "Trao hồ sơ")).toHaveCount(0);
  const finished = await values(page, [save]);
  expect(finished[0]).not.toBeNull();
  expect(finished).not.toEqual(accepted);
  expect(await values(page)).toEqual(before);
  await page.reload();
  await expect(canvas(page)).toHaveAttribute("data-scene", lifeOffice.world);
  await tap(page, maiBadge, isMobile);
  await expect(region(page)).toContainText(
    "Lần trước bạn đã lấy giúp tôi tập biên bản cuộc họp.",
  );
  await expect(button(page, "Giúp Lý Mai")).toHaveCount(0);
  await expect(button(page, "Trao hồ sơ")).toHaveCount(0);
  expect(await values(page, [save])).toEqual(finished);
  expect(await values(page)).toEqual(before);
  if (browserName === "chromium")
    await region(page).screenshot({
      path: info.outputPath("office-friendship-reopened.png"),
      scale: "css",
    });
  await press(button(page, "Xem công việc"), isMobile);
  await expect(
    page.getByRole("region", { name: "Lý Mai", exact: true }),
  ).toContainText("Cuộc họp sẽ diễn ra lúc 16:00 tại phòng họp 302.");
  expect(await values(page)).toEqual(before);
});

test("declining persists without penalties, rewards, or removing work progress", async ({
  page,
  isMobile,
}) => {
  await seed(page, isMobile);
  const before = await values(page);
  await tap(page, maiBadge, isMobile);
  await press(button(page, "Để lúc khác"), isMobile);
  await expect(button(page, "Giúp Lý Mai")).toHaveCount(0);
  const declined = await values(page, [save]);
  expect(declined[0]).not.toBeNull();
  await page.reload();
  await expect(canvas(page)).toHaveAttribute("data-scene", lifeOffice.world);
  await tap(page, maiBadge, isMobile);
  await expect(button(page, "Giúp Lý Mai")).toHaveCount(0);
  await expect(button(page, "Trao hồ sơ")).toHaveCount(0);
  await expect(button(page, cabinet)).toHaveCount(0);
  expect(await values(page, [save])).toEqual(declined);
  expect(await values(page)).toEqual(before);
});

for (const [label, options] of [
  ["the work is incomplete", { completed: false, enabled: true }],
  ["the preview is off", { completed: true, enabled: false }],
] as const) {
  test(`the optional friendship does not take over H14 when ${label}`, async ({
    page,
    isMobile,
  }) => {
    await seed(page, isMobile, options);
    const before = await values(page);
    const coworker = lifeOfficeWorld.entities.find(
      ({ id }) => id === lifeOffice.coworker,
    )!;
    const p = layerProject(coworker);
    await tap(page, { x: p.x, y: p.y - 12 }, isMobile);
    const old = page.getByRole("region", { name: "Lý Mai", exact: true });
    await expect(old).toBeVisible();
    if (options.completed)
      await expect(
        old.getByRole("button", {
          name: "Xử lý trùng lịch phòng họp",
          exact: true,
        }),
      ).toBeEnabled();
    else
      await expect(
        old.getByRole("button", {
          name: "Nhận yêu cầu dời cuộc họp",
          exact: true,
        }),
      ).toBeEnabled();
    await expect(region(page)).toHaveCount(0);
    expect(await values(page, [save])).toEqual([null]);
    expect(await values(page)).toEqual(before);
  });
}
