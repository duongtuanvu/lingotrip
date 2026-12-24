import { expect, test, type Locator, type Page } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { designMarketFloor } from "../../apps/web/src/market-floor-plan.ts";
import { worldById } from "../../packages/core/content.ts";
import {
  lifeOffice,
  lifeOfficeWorld,
} from "../../packages/core/life-office-world.ts";
import type { Point, World } from "../../packages/core/world.ts";
import { clearWordCard } from "./helpers/life-object.ts";

const flags = "&life-clock=preview&life-story=preview";
const base = "/?life=walk&destination=china";
const preview = base + flags;
const character = "lingotrip:life:character:v1:china";
const wallet = "lingotrip:life:wallet:v1:china";
const travel = "lingotrip:rpg:inventory:beijing:v1";
const london = "lingotrip:rpg:inventory:london:v1";
const clock = "lingotrip:life:clock:v1:china";
const walkKey = "lingotrip:life:walk:v1:china";
const officeSave = "lingotrip:life:career:v1:china:office-meeting";
const logisticsSave = "lingotrip:life:career:logistics:v2:china";
const stored = (page: Page, keys: string[]) =>
  page.evaluate((names) => names.map((key) => localStorage.getItem(key)), keys);
const savedJson = async (page: Page, key: string): Promise<unknown> => {
  const [raw] = await stored(page, [key]);
  return JSON.parse(raw ?? "null");
};
const officeStage = (page: Page, milestone: string) =>
  expect
    .poll(() => savedJson(page, officeSave))
    .toEqual({
      version: 1,
      stage: milestone,
    });
const logisticsPhase = (page: Page, phase: string) =>
  expect.poll(() => savedJson(page, logisticsSave)).toMatchObject({ phase });
const stage = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life", exact: true });
const canvas = (page: Page) => stage(page).locator("canvas");
const story = (page: Page) =>
  page
    .getByRole("dialog")
    .filter({
      has: page.getByRole("button", { name: "Đóng kế hoạch", exact: true }),
    })
    .getByRole("region");
const openStory = (page: Page) =>
  page.getByRole("button", { name: "Kế hoạch cuộc sống", exact: true });
const step = (page: Page, id: "office-reported" | "logistics-paid") =>
  story(page).locator(`[data-life-story-step="${id}"]`);
const button = (container: Locator, name: string | RegExp) =>
  container.getByRole("button", { name, exact: typeof name === "string" });

function entityOf(world: World, id: string) {
  const match = world.entities.find((entry) => entry.id === id);
  if (!match) throw Error(`Missing ${id} in ${world.id}`);
  return match;
}

async function press(control: Locator, mobile: boolean) {
  if (mobile) await control.tap();
  else await control.click();
}

async function createThroughStudio(
  page: Page,
  mobile: boolean,
  config: {
    destination: "china" | "uk";
    role: "office" | "logistics" | "student";
    beginning: "settling" | "arrival";
    goal: "career" | "friends";
    name: string;
  },
) {
  await page.goto(`/?life=create&destination=${config.destination}`);
  await page.getByLabel("Tên hiển thị").fill(config.name);
  await page.getByLabel("Nghề nghiệp").selectOption(config.role);
  await page.getByLabel("Hoàn cảnh khởi đầu").selectOption(config.beginning);
  await page.getByLabel("Mục tiêu").selectOption(config.goal);
  await press(
    page.getByRole("button", { name: "Lưu nhân vật mới", exact: true }),
    mobile,
  );
  await expect(page.getByRole("status")).toContainText(
    "Đã lưu nhân vật trên thiết bị này.",
  );
  await expect(
    page.getByRole("link", { name: "Đi thử với nhân vật đã lưu" }),
  ).toBeVisible();
}

async function seedIsolationOnly(page: Page) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(
    (keys) => {
      for (const key of keys)
        if (localStorage.getItem(key) === null)
          localStorage.setItem(key, JSON.stringify("untouched " + key));
    },
    [travel, london],
  );
}

async function tapScene(
  page: Page,
  mobile: boolean,
  world: string,
  point: Point,
  lift = 0,
) {
  const view = canvas(page);
  await expect(view).toHaveAttribute("data-scene", world);
  await expect(view).toHaveAttribute("data-renderer", "layered");
  await expect(view).toHaveAttribute("data-camera-zoom", /\d/u);
  await view.scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      view.evaluate(async (el) => {
        const measure = () => {
          const box = el.getBoundingClientRect();
          return [
            el.dataset.cameraX,
            el.dataset.cameraY,
            el.dataset.cameraZoom,
            box.x,
            box.y,
            box.width,
            box.height,
          ].join(",");
        };
        const before = measure();
        for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
        return before === measure();
      }),
    )
    .toBe(true);
  const target = await view.evaluate(
    (el, { point, lift }) => {
      const box = el.getBoundingClientRect();
      const zoom = Number(el.dataset.cameraZoom);
      return {
        x:
          box.x + box.width / 2 + (point.x - Number(el.dataset.cameraX)) * zoom,
        y:
          box.y +
          box.height / 2 +
          (point.y - lift - Number(el.dataset.cameraY)) * zoom,
      };
    },
    { point: layerProject(point), lift },
  );
  await clearWordCard(page, target);
  expect(
    await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.tagName,
      target,
    ),
  ).toBe("CANVAS");
  if (mobile) await page.touchscreen.tap(target.x, target.y);
  else await page.mouse.click(target.x, target.y);
}

async function walkTo(
  page: Page,
  mobile: boolean,
  world: string,
  points: Point[],
  tolerance = 0.24,
) {
  for (const point of points) {
    await tapScene(page, mobile, world, point);
    await expect
      .poll(
        async () => {
          const value = await stage(page).getAttribute("data-position");
          if (!value) return Infinity;
          const [x, y] = value.split(",").map(Number);
          return Math.hypot(x - point.x, y - point.y);
        },
        { timeout: 15_000 },
      )
      .toBeLessThan(tolerance);
  }
}

async function verifyStatus(
  page: Page,
  mobile: boolean,
  id: "office-reported" | "logistics-paid",
  completed: boolean,
) {
  await press(openStory(page), mobile);
  await expect(story(page)).toBeVisible();
  await expect(
    step(page, id).getByText(completed ? "Đã hoàn thành" : "Chưa hoàn thành", {
      exact: true,
    }),
  ).toBeVisible();
  if (completed)
    await expect(step(page, id)).toHaveAttribute("data-complete", "true");
  else
    await expect(step(page, id)).not.toHaveAttribute("data-complete", "true");
  await expect(
    step(page, id === "office-reported" ? "logistics-paid" : "office-reported"),
  ).toHaveCount(0);
}

async function dismissStory(page: Page, mobile: boolean) {
  await press(button(story(page), "Đóng kế hoạch"), mobile);
  await expect(story(page)).toHaveCount(0);
}

test("J10 office Studio route reflects the real H14 handoff only after reporting to Lý Mai", async ({
  page,
  isMobile,
  browserName,
}, info) => {
  test.setTimeout(130_000);
  await seedIsolationOnly(page);
  await createThroughStudio(page, isMobile, {
    destination: "china",
    role: "office",
    beginning: "settling",
    goal: "career",
    name: "Lữ khách An",
  });
  await page.goto(preview);
  const world = lifeOffice.world;
  await expect(canvas(page)).toHaveAttribute("data-scene", world);
  expect(await stored(page, [officeSave, logisticsSave, wallet])).toEqual([
    null,
    null,
    null,
  ]);
  const stableKeys = [character, wallet, clock, travel, london];
  const stableBefore = await stored(page, stableKeys);
  const position = await stage(page).getAttribute("data-position");
  await verifyStatus(page, isMobile, "office-reported", false);
  await dismissStory(page, isMobile);
  await expect(stage(page)).toHaveAttribute("data-position", position!);
  expect(await stored(page, [officeSave, logisticsSave])).toEqual([null, null]);

  const colleague = entityOf(lifeOfficeWorld, lifeOffice.coworker);
  const scheduleBoard = entityOf(lifeOfficeWorld, lifeOffice.meetingBoard);
  const lyMai = page.getByRole("region", { name: "Lý Mai", exact: true });
  const schedule = page.getByRole("region", {
    name: "Bảng lịch phòng họp",
    exact: true,
  });
  const middle = { x: 4.8, y: 2.7 };
  await tapScene(page, isMobile, world, colleague, 12);
  await press(button(lyMai, "Nhận yêu cầu dời cuộc họp"), isMobile);
  await officeStage(page, "requested");
  await press(button(lyMai, "Quay lại văn phòng"), isMobile);
  await walkTo(page, isMobile, world, [middle], 0.22);
  await tapScene(page, isMobile, world, scheduleBoard, 27);
  await press(button(schedule, "Xem lịch phòng họp"), isMobile);
  await officeStage(page, "board-read");
  await press(button(schedule, /Chọn phòng họp 302 lúc 16:00/u), isMobile);
  await officeStage(page, "booked");
  const [booked] = await stored(page, [officeSave]);
  expect(JSON.parse(booked!)).toEqual({ version: 1, stage: "booked" });
  await press(button(schedule, "Quay lại văn phòng"), isMobile);
  await verifyStatus(page, isMobile, "office-reported", false);
  await dismissStory(page, isMobile);
  expect(await stored(page, [officeSave])).toEqual([booked]);

  await walkTo(page, isMobile, world, [middle], 0.22);
  await tapScene(page, isMobile, world, colleague, 12);
  await press(button(lyMai, /并预订了302号会议室/u), isMobile);
  await expect(lyMai).toContainText(
    "Cuộc họp sẽ diễn ra lúc 16:00 tại phòng họp 302.",
  );
  await officeStage(page, "completed");
  const [done] = await stored(page, [officeSave]);
  expect(JSON.parse(done!)).toEqual({ version: 1, stage: "completed" });
  await press(button(lyMai, "Quay lại văn phòng"), isMobile);
  await verifyStatus(page, isMobile, "office-reported", true);
  if (browserName === "chromium")
    await story(page).screenshot({
      path: info.outputPath("life-story-office.png"),
      scale: "css",
    });
  await dismissStory(page, isMobile);
  await page.reload();
  await expect(canvas(page)).toHaveAttribute("data-scene", world);
  await verifyStatus(page, isMobile, "office-reported", true);
  expect(await stored(page, [officeSave, logisticsSave])).toEqual([done, null]);
  expect(await stored(page, stableKeys)).toEqual(stableBefore);
});

test("J10 logistics arrival reflects the real H04 wage, not merely handing over the parcel", async ({
  page,
  isMobile,
  browserName,
}, info) => {
  test.setTimeout(135_000);
  await seedIsolationOnly(page);
  await createThroughStudio(page, isMobile, {
    destination: "china",
    role: "logistics",
    beginning: "arrival",
    goal: "career",
    name: "Lữ khách Bình",
  });
  await page.goto(preview);
  await expect(canvas(page)).toHaveAttribute("data-scene", "pek-arrivals");
  await verifyStatus(page, isMobile, "logistics-paid", false);
  await dismissStory(page, isMobile);
  expect(
    await stored(page, [officeSave, logisticsSave, wallet, clock]),
  ).toEqual([null, null, null, null]);

  // The Studio arrival itself was real and validated above. This fixture
  // shortcuts only the station trip: neither career actions, clock, nor
  // wallet/relationship progress are added by this setup.
  await page.evaluate((key) => {
    localStorage.setItem(
      key,
      JSON.stringify({
        version: 1,
        walk: { world: "market", position: { x: 7.55, y: 9.1 } },
      }),
    );
  }, walkKey);
  await page.reload();
  await expect(canvas(page)).toHaveAttribute("data-scene", "market");
  const stableKeys = [character, clock, travel, london];
  const stableBefore = await stored(page, stableKeys);
  const floor = designMarketFloor(worldById.get("market")!);
  const vendor = entityOf(floor, "sun");
  const packing = entityOf(floor, "packing-station");
  const panel = page.getByRole("region", {
    name: "Thực hành logistics ở chợ",
    exact: true,
  });
  const waypoints = [
    { x: 9.25, y: 9.85 },
    { x: 11.85, y: 10.65 },
    { x: 14.85, y: 10.0 },
  ];
  await tapScene(page, isMobile, "market", vendor, 34);
  await press(button(panel, "Nhận yêu cầu đóng gói"), isMobile);
  await logisticsPhase(page, "accepted");
  await press(button(panel, "Đóng"), isMobile);
  await walkTo(page, isMobile, "market", waypoints);
  await tapScene(page, isMobile, "market", packing, 19);
  await press(button(panel, "盐"), isMobile);
  await expect(canvas(page)).toHaveAttribute(
    "data-life-logistics-parcel",
    "salt",
  );
  await page.reload();
  await expect(canvas(page)).toHaveAttribute(
    "data-life-logistics-parcel",
    "salt",
  );
  await walkTo(page, isMobile, "market", [...waypoints].reverse());
  await tapScene(page, isMobile, "market", vendor, 34);
  await press(button(panel, "Bàn giao một túi muối cho Tôn Mỹ"), isMobile);
  await expect(panel).toContainText("Bạn đã bàn giao xong");
  await logisticsPhase(page, "handed-off");
  await press(button(panel, "Đóng"), isMobile);
  expect(await stored(page, [wallet])).toEqual([null]);
  await verifyStatus(page, isMobile, "logistics-paid", false);
  await dismissStory(page, isMobile);

  await tapScene(page, isMobile, "market", vendor, 34);
  const pay = button(panel, "Nhận 6 CNY tiền công ca ngày 1");
  await press(pay, isMobile);
  await expect(panel.getByRole("status")).toContainText(
    "Ví Life đã ghi nhận 6 CNY",
  );
  await expect
    .poll(() => savedJson(page, wallet))
    .toMatchObject({
      inventory: {
        fen: 600,
        applied: ["life-wage-logistics-day-1"],
        wallet: [
          { id: "life-wage-logistics-day-1", deltaFen: 600, afterFen: 600 },
        ],
      },
    });
  const [paid] = await stored(page, [wallet]);
  await press(button(panel, "Đóng"), isMobile);
  await verifyStatus(page, isMobile, "logistics-paid", true);
  if (browserName === "chromium")
    await story(page).screenshot({
      path: info.outputPath("life-story-logistics.png"),
      scale: "css",
    });
  await dismissStory(page, isMobile);
  await page.reload();
  await expect(canvas(page)).toHaveAttribute("data-scene", "market");
  await verifyStatus(page, isMobile, "logistics-paid", true);
  expect(await stored(page, [wallet, officeSave])).toEqual([paid, null]);
  expect(await stored(page, stableKeys)).toEqual(stableBefore);
});

test("J10 story plan stays opt-in and out of the London Life profile", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(65_000);
  await seedIsolationOnly(page);
  await createThroughStudio(page, isMobile, {
    destination: "china",
    role: "office",
    beginning: "settling",
    goal: "career",
    name: "Lữ khách An",
  });
  await page.goto(base);
  await expect(canvas(page)).toHaveAttribute("data-scene", lifeOffice.world);
  await expect(openStory(page)).toHaveCount(0);
  const slots = [
    character,
    officeSave,
    logisticsSave,
    wallet,
    clock,
    travel,
    london,
  ];
  const untouched = await stored(page, slots);
  await createThroughStudio(page, isMobile, {
    destination: "uk",
    role: "student",
    beginning: "settling",
    goal: "friends",
    name: "Lữ khách Mai",
  });
  await page.goto("/?life=walk&destination=uk" + flags);
  await expect(canvas(page)).toHaveAttribute("data-scene", "london-cafe");
  await expect(openStory(page)).toHaveCount(0);
  expect(await stored(page, slots)).toEqual(untouched);
});
