import { expect, test, type Page } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import {
  lifeOffice,
  lifeOfficeWorld,
} from "../../packages/core/life-office-world.ts";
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
      [heritage[2]]: "unchanged-travel",
      [heritage[3]]: { version: 1, stage: "completed" },
    },
  );
}

async function tap(
  page: Page,
  mobile: boolean,
  world: string,
  coworker = false,
) {
  const render = canvas(page);
  await expect(render).toBeAttached();
  await render.scrollIntoViewIfNeeded();
  await expect(render).toHaveAttribute("data-scene", world);
  await expect(render).toHaveAttribute("data-renderer", "layered");
  await expect(render).toHaveAttribute("data-camera-zoom", /\d/);
  const box = (await render.boundingBox())!;
  const view = await render.evaluate((element) => ({
    x: Number(element.dataset.cameraX),
    y: Number(element.dataset.cameraY),
    zoom: Number(element.dataset.cameraZoom),
  }));
  let px: number;
  let py: number;
  if (coworker) {
    const at = layerProject(
      lifeOfficeWorld.entities.find(({ id }) => id === lifeOffice.coworker)!,
    );
    px = at.x;
    py = at.y - 12;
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

test("the same Life office profile reaches Saturday with working Friday, a real exit and a closed venue", async ({
  page,
  isMobile,
}, info) => {
  test.setTimeout(95_000);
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

  await tap(page, isMobile, shop, true);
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
  for (let slot = 1; slot <= 48; slot++) {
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

  await expect(output(page)).toContainText(/Ngày 6.*00:00/);
  await expect(schedule(page)).toContainText("Hôm nay bạn được nghỉ.");
  await expect(sign(page)).toContainText("đang đóng cửa");
  await expect(sign(page)).toContainText("09:00");
  const weekendClock = await read(page, [clockKey]);
  await page.reload();
  await expect(world).toHaveAttribute("data-scene", exterior);
  await expect(stage(page)).toHaveAttribute("data-position", "8.24,3.59");
  await expect(output(page)).toContainText(/Ngày 6.*00:00/);
  await expect(schedule(page)).toContainText("Hôm nay bạn được nghỉ.");
  await sign(page).screenshot({
    path: info.outputPath("office-closed-saturday.png"),
    scale: "css",
  });
  // Advisory hours must not strand a player or erase the route into the office.
  await tap(page, isMobile, exterior);
  await expect(world).toHaveAttribute("data-scene", shop);
  await expect(world).not.toHaveAttribute("data-life-office-work-pose", /.+/);
  expect(await read(page, [clockKey])).toEqual(weekendClock);
  expect(await read(page, heritage)).toEqual(stable);
});
