import { expect, test, type Page } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import {
  lifeOffice,
  lifeOfficeWorld,
} from "../../packages/core/life-office-world.ts";

import { lifeHome, lifeWorldById } from "../../packages/core/life-worlds.ts";
import type { Point } from "../../packages/core/world.ts";

import { beihaiWeekend as outing } from "../../packages/core/life-beihai-weekend.ts";
import { clearWordCard } from "./helpers/life-object.ts";

const preview = "/?life=walk&destination=china&life-clock=preview";
const exterior = lifeOffice.street;
const shop = lifeOffice.world;
const clockKey = "lingotrip:life:clock:v1:china";
const profileKey = "lingotrip:life:character:v1:china";
const heritage = [
  profileKey,
  "lingotrip:life:wallet:v1:china",
  "lingotrip:rpg:inventory:beijing:v1",
  "lingotrip:life:career:v1:china:office-meeting",
  "lingotrip:life:career:v1:china:office-conflict",
];
const stage = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
const canvas = (page: Page) => stage(page).locator("canvas");
const sign = (page: Page) =>
  page.getByRole("region", {
    name: "Giờ mở cửa văn phòng",
    exact: true,
  });
const output = (page: Page) => page.getByLabel("Thời gian trong game");
const wait = (page: Page) =>
  page.getByRole("button", { name: "Chờ 15 phút", exact: true });
const read = (page: Page, keys: string[]) =>
  page.evaluate((keys) => keys.map((key) => localStorage.getItem(key)), keys);

async function seed(page: Page) {
  const elapsedMinutes = 4 * 1440 + 11 * 60 + 45;
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(
    (records) => {
      for (const [key, value] of Object.entries(records))
        if (localStorage.getItem(key) === null)
          localStorage.setItem(key, JSON.stringify(value));
    },
    {
      [profileKey]: {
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
        walk: { world: shop, position: lifeOfficeWorld.spawn },
      },
      [clockKey]: {
        version: 1,
        destination: "china",
        clock: { version: 1, elapsedMinutes },
      },
      // A valid pre-existing rent ledger, not a write during the journey.
      [heritage[1]]: {
        version: 1,
        destination: "china",
        inventory: {
          version: 1,
          journey: "beijing",
          fen: 6500,
          openingFen: 0,
          wallet: [
            { id: "life-credit-prior-shift", deltaFen: 10000, afterFen: 10000 },
            {
              id: "life-expense-apartment-lease-d4",
              deltaFen: -3500,
              afterFen: 6500,
            },
          ],
          lines: [],
          applied: [
            "life-credit-prior-shift",
            "life-expense-apartment-lease-d4",
          ],
        },
      },
      [heritage[2]]: "unchanged-travel",
      [heritage[3]]: { version: 1, stage: "completed" },
    },
  );
}

async function tap(
  page: Page,
  mobile: boolean,
  world: string,
  target?: { point: Point; lift?: number } | string,
) {
  const render = canvas(page);
  await expect(render).toBeAttached();
  await render.scrollIntoViewIfNeeded();
  await expect(render).toHaveAttribute("data-scene", world);
  await expect(render).toHaveAttribute("data-renderer", "layered");
  await expect(render).toHaveAttribute("data-camera-zoom", /\d/);
  await expect
    .poll(() =>
      render.evaluate(async (el) => {
        const measure = () =>
          [
            el.dataset.cameraX,
            el.dataset.cameraY,
            el.getBoundingClientRect().x,
            el.getBoundingClientRect().y,
          ].join(",");
        const before = measure();
        for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
        return measure() === before;
      }),
    )
    .toBe(true);
  const box = (await render.boundingBox())!;
  const view = await render.evaluate((element) => ({
    x: Number(element.dataset.cameraX),
    y: Number(element.dataset.cameraY),
    zoom: Number(element.dataset.cameraZoom),
  }));
  let px: number;
  let py: number;
  if (typeof target === "string") {
    await expect(render).toHaveAttribute(target, /,/);
    [px, py] = (await render.getAttribute(target))!.split(",").map(Number);
  } else if (target) {
    const at = layerProject(target.point);
    px = at.x;
    py = at.y - (target.lift ?? 0);
  } else {
    await expect(render).toHaveAttribute("data-life-office-door-hit", /,/);
    [px, py] = (await render.getAttribute("data-life-office-door-hit"))!
      .split(",")
      .map(Number);
  }
  const x = box.x + box.width / 2 + (px - view.x) * view.zoom;
  const y = box.y + box.height / 2 + (py - view.y) * view.zoom;
  await clearWordCard(page, { x, y });
  expect(
    await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.tagName,
      { x, y },
    ),
  ).toBe("CANVAS");
  if (mobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

const schedule = (page: Page) =>
  page.getByRole("region", { name: "Lịch làm việc", exact: true });
const elapsed = (page: Page) =>
  page.evaluate(
    (key) =>
      JSON.parse(localStorage.getItem(key) ?? "null")?.clock.elapsedMinutes,
    clockKey,
  );

test("one Life profile leaves office Friday, sleeps and joins Marta on Saturday", async ({
  page,
  isMobile,
}, info) => {
  test.setTimeout(160_000);
  await seed(page);
  await page.goto(preview);
  const world = canvas(page);
  await expect(world).toHaveAttribute("data-scene", shop);
  await expect(output(page)).toContainText(/Ngày 5.*11:45/);
  await expect(schedule(page)).toContainText("Ca làm đang diễn ra");
  await expect(world).toHaveAttribute(
    "data-life-office-work-pose",
    "read-schedule",
    { timeout: 15000 },
  );
  const stable = await read(page, heritage);

  await tap(page, isMobile, shop, {
    point: lifeOfficeWorld.entities.find(
      ({ id }) => id === lifeOffice.coworker,
    )!,
    lift: 12,
  });
  await page
    .getByRole("region", { name: "Lý Mai", exact: true })
    .getByRole("button", { name: "Xử lý trùng lịch phòng họp", exact: true })
    .click();
  const handoff = page.getByRole("region", {
    name: "Xử lý trùng lịch phòng họp",
  });
  await expect(
    handoff.getByRole("button", {
      name: "Nhận thông báo trùng lịch phòng họp",
    }),
  ).toBeVisible();
  await handoff.getByRole("button", { name: "Quay lại văn phòng" }).click();
  await expect(handoff).toHaveCount(0);

  await wait(page).click();
  const warning = page.getByRole("group", { name: "Chờ qua mốc ca" });
  await expect(warning).toContainText("kết thúc ca đang diễn ra");
  await expect(output(page)).toContainText("11:45");
  await warning.getByRole("button", { name: "Không chờ" }).click();
  await expect(warning).toHaveCount(0);
  await expect(output(page)).toContainText("11:45");
  await wait(page).click();
  await warning.getByRole("button", { name: "Xác nhận chờ" }).click();
  await expect(output(page)).toContainText(/Ngày 5.*12:00/);
  await expect(schedule(page)).toContainText("Ca làm hôm nay đã kết thúc");
  const noon = 4 * 1440 + 12 * 60;
  expect(await elapsed(page)).toBe(noon);

  await tap(page, isMobile, shop);
  await expect(world).toHaveAttribute("data-scene", exterior);
  await expect(sign(page)).toContainText("đang mở cửa");
  // The office remains publicly open after this character finishes their shift.
  // Advance only the game's clock. The profile, actor, and world save remain real browser state.
  for (let slot = 1; slot <= 20; slot++) {
    await wait(page).click();
    if (slot % 4 === 0) {
      await expect.poll(() => elapsed(page)).toBe(noon + slot * 15);
    }
    if (slot === 20) {
      await expect(output(page)).toContainText(/Ngày 5.*17:00/);
      await expect(sign(page)).toContainText("đang đóng cửa");
      await expect(sign(page)).toContainText(/Ngày 8|thứ Hai/i);
    }
  }

  for (const point of [{ x: 8.24, y: 4.9 }]) {
    await tap(page, isMobile, exterior, { point });
    await expect
      .poll(
        async () => {
          const [x, y] = (
            (await stage(page).getAttribute("data-position")) ?? ""
          )
            .split(",")
            .map(Number);
          return Math.hypot(x - point.x, y - point.y);
        },
        { timeout: 7000 },
      )
      .toBeLessThan(0.33);
  }
  await tap(page, isMobile, exterior, { point: lifeHome.entrance, lift: 29 });
  await expect(world).toHaveAttribute("data-scene", lifeHome.world, {
    timeout: 12000,
  });
  const bed = lifeWorldById("china", lifeHome.world)!.entities.find(
    ({ id }) => id === lifeHome.bed,
  )!;
  await tap(page, isMobile, lifeHome.world, { point: bed, lift: 29 });
  const rest = page.getByRole("region", {
    name: "Nghỉ tại căn hộ",
    exact: true,
  });
  await rest
    .getByRole("button", { name: "Nghỉ qua đêm ở căn hộ", exact: true })
    .click();
  await expect(output(page)).toContainText(/Ngày 6.*08:00/);
  await expect(schedule(page)).toContainText("Hôm nay bạn được nghỉ.");
  const weekendClock = await read(page, [clockKey]);
  const bedPosition = await stage(page).getAttribute("data-position");
  expect(bedPosition).toMatch(/,/);
  await page.reload();
  await expect(world).toHaveAttribute("data-scene", lifeHome.world);
  await expect(stage(page)).toHaveAttribute("data-position", bedPosition!);
  await expect(output(page)).toContainText(/Ngày 6.*08:00/);
  await expect(schedule(page)).toContainText("Hôm nay bạn được nghỉ.");
  await stage(page).screenshot({
    path: info.outputPath("apartment-saturday-after-reload.png"),
    scale: "css",
  });
  expect(await read(page, [clockKey])).toEqual(weekendClock);
  expect(await read(page, heritage)).toEqual(stable);
  const walkTo = async (map: string, point: Point) => {
    await tap(page, isMobile, map, { point });
    await expect
      .poll(
        async () => {
          const [x, y] = (
            (await stage(page).getAttribute("data-position")) ?? ""
          )
            .split(",")
            .map(Number);
          return Math.hypot(x - point.x, y - point.y);
        },
        { timeout: 9_000 },
      )
      .toBeLessThan(0.34);
  };
  const leave = lifeWorldById("china", lifeHome.world)!.entities.find(
    ({ id }) => id === lifeHome.exit,
  )!;
  await tap(page, isMobile, lifeHome.world, { point: leave, lift: 29 });
  await expect(world).toHaveAttribute("data-scene", exterior);
  await expect(stage(page)).toHaveAttribute("data-position", "2.55,3.60");
  for (const point of [
    { x: 3.25, y: 5.25 },
    { x: 5.75, y: 5.25 },
    { x: 8.75, y: 5.25 },
    { x: 9.25, y: 7.75 },
    { x: 10.75, y: 9.25 },
    { x: 13.75, y: 10.75 },
  ])
    await walkTo(exterior, point);

  await tap(page, isMobile, exterior, {
    point: { x: 13.7, y: 11.7 },
    lift: 15,
  });
  await expect(world).toHaveAttribute("data-scene", outing.world);
  await expect(output(page)).toContainText(/Ngày 6.*08:00/);
  for (let slot = 1; slot <= 8; slot++) {
    await wait(page).click();
    await expect.poll(() => elapsed(page)).toBe(5 * 1440 + 480 + slot * 15);
  }
  await expect(output(page)).toContainText(/Ngày 6.*10:00/);
  for (const point of [{ x: 3.25, y: 9.25 }]) await walkTo(outing.world, point);
  await tap(page, isMobile, outing.world, "data-life-beihai-marta-badge");
  const outingPanel = page.getByRole("region", {
    name: "Dạo hồ Bắc Hải cuối tuần",
    exact: true,
  });
  await expect(outingPanel).toContainText(outing.offer.zh);
  await outingPanel
    .getByRole("button", { name: "Đi dạo cùng Marta", exact: true })
    .click();
  if (
    await outingPanel
      .getByRole("button", { name: "Quay lại công viên" })
      .isVisible()
  )
    await outingPanel
      .getByRole("button", { name: "Quay lại công viên" })
      .click();
  await expect
    .poll(
      async () => {
        const value = await world.getAttribute("data-life-beihai-marta-point");
        if (!value) return Infinity;
        const [x, y] = value.split(",").map(Number);
        return Math.hypot(x - outing.arrival.x, y - outing.arrival.y);
      },
      { timeout: 16_000 },
    )
    .toBeLessThan(0.16);
  await walkTo(outing.world, { x: 10.25, y: 9.25 });
  await tap(page, isMobile, outing.world, "data-life-beihai-lookout-badge");
  const confirm = outingPanel.getByRole("button", {
    name: "Xác nhận đã tới điểm ngắm hồ",
    exact: true,
  });
  await expect(confirm).toBeEnabled();
  await confirm.click();
  await expect(outingPanel).toContainText(outing.finish.zh);
  await world.screenshot({
    path: info.outputPath("office-home-beihai-saturday.png"),
    scale: "css",
  });
  expect(await read(page, heritage)).toEqual(stable);
});
