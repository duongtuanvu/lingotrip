import { expect, test, type Page } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import {
  lifeOffice,
  lifeOfficeWorld,
} from "../../packages/core/life-office-world.ts";
import { clearWordCard } from "./helpers/life-object.ts";

const normal = "/?life=walk&destination=china";
const preview = normal + "&life-clock=preview";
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

async function seed(page: Page, ending: boolean) {
  const elapsedMinutes = ending ? 4 * 1440 + 16 * 60 + 45 : 8 * 60 + 45;
  await page.emulateMedia({ reducedMotion: "reduce" });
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
        walk: ending
          ? { world: shop, position: { x: 4.5, y: 7.1 } }
          : { world: exterior, position: { x: 8.24, y: 4.7 } },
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

test("the preview office opens at 09:00 and preserves Lý Mai’s H20 handoff", async ({
  page,
  isMobile,
}) => {
  await seed(page, false);
  await page.goto(normal);
  await expect(canvas(page)).toHaveAttribute("data-scene", exterior);
  await expect(sign(page)).toHaveCount(0);
  const stable = await read(page, heritage);

  await page.goto(preview);
  await expect(output(page)).toContainText("08:45");
  await expect(sign(page)).toContainText(/chưa mở cửa|đang đóng cửa/i);
  await expect(sign(page)).toContainText("09:00");
  await wait(page).click();
  await expect(output(page)).toContainText("09:00");
  await expect(sign(page)).toContainText(/đang mở cửa/i);
  await expect(sign(page)).toContainText("17:00");
  await tap(page, isMobile, exterior);
  await expect(canvas(page)).toHaveAttribute("data-scene", shop);
  await expect(sign(page)).toHaveCount(0);
  await tap(page, isMobile, shop, true);
  await page
    .getByRole("region", { name: "Lý Mai", exact: true })
    .getByRole("button", { name: "Xử lý trùng lịch phòng họp", exact: true })
    .click();
  await expect(
    page
      .getByRole("region", { name: "Xử lý trùng lịch phòng họp" })
      .getByRole("button", { name: "Nhận thông báo trùng lịch phòng họp" }),
  ).toBeVisible();
  expect(await read(page, heritage)).toEqual(stable);
});

test("the office closes Friday at 17:00, remains accessible, and shows Monday as its next opening", async ({
  page,
  isMobile,
}) => {
  await seed(page, true);
  await page.goto(preview);
  await expect(canvas(page)).toHaveAttribute("data-scene", shop);
  await expect(output(page)).toContainText("16:45");
  const stable = await read(page, heritage);
  await wait(page).click();
  await expect(output(page)).toContainText("17:00");
  const savedClock = await read(page, [clockKey]);
  await page.reload();
  await expect(canvas(page)).toHaveAttribute("data-scene", shop);
  await expect(output(page)).toContainText("17:00");
  await tap(page, isMobile, shop);
  await expect(canvas(page)).toHaveAttribute("data-scene", exterior);
  await expect(stage(page)).toHaveAttribute("data-position", "8.24,3.59");
  await expect(sign(page)).toContainText(/đang đóng cửa|đã đóng cửa/i);
  await expect(sign(page)).toContainText(/Ngày 8|thứ Hai/i);
  await expect(sign(page)).toContainText("09:00");
  // Office hours are advisory; convenience-store gating must not leak here.
  await tap(page, isMobile, exterior);
  await expect(canvas(page)).toHaveAttribute("data-scene", shop);
  expect(await read(page, [clockKey])).toEqual(savedClock);
  expect(await read(page, heritage)).toEqual(stable);
});
