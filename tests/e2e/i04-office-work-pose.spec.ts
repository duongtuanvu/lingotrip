import { expect, test, type Page } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import {
  lifeOffice,
  lifeOfficeWorld,
} from "../../packages/core/life-office-world.ts";
import type { Point } from "../../packages/core/world.ts";
import { clearWordCard } from "./helpers/life-object.ts";

const clockKey = "lingotrip:life:clock:v1:china";
const profileKey = "lingotrip:life:character:v1:china";
const walkKey = "lingotrip:life:walk:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const careerKey = "lingotrip:life:career:v1:china:office-meeting";
const conflictKey = "lingotrip:life:career:v1:china:office-conflict";
const stableKeys = [
  profileKey,
  travelKey,
  careerKey,
  conflictKey,
  "lingotrip:life:wallet:v1:china",
];
const main = "/?life=walk&destination=china";
const preview = main + "&life-clock=preview";
const canvas = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" }).locator("canvas");
const output = (page: Page) => page.getByLabel("Thời gian trong game");
const poseAttribute = "data-life-office-work-pose";
const working = /^(pick-schedule|read-schedule|return-schedule)$/;

async function seed(page: Page) {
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
      [walkKey]: {
        version: 1,
        walk: { world: lifeOffice.world, position: lifeOfficeWorld.spawn },
      },
      [clockKey]: {
        version: 1,
        destination: "china",
        clock: { version: 1, elapsedMinutes: 11 * 60 + 45 },
      },
      [travelKey]: "unchanged-travel",
      [careerKey]: { version: 1, stage: "completed" },
    },
  );
}
async function tap(
  page: Page,
  mobile: boolean,
  target: Point,
  lift = 0,
  world: string = lifeOffice.world,
) {
  const stage = canvas(page);
  await expect(stage).toBeAttached();
  await stage.scrollIntoViewIfNeeded();
  await expect(stage).toHaveAttribute("data-scene", world);
  await expect(stage).toHaveAttribute("data-camera-zoom", /\d/);
  const box = (await stage.boundingBox())!;
  const center = await stage.evaluate((element) => ({
    x: Number(element.dataset.cameraX),
    y: Number(element.dataset.cameraY),
    zoom: Number(element.dataset.cameraZoom),
  }));
  const at = layerProject(target);
  const x = box.x + box.width / 2 + (at.x - center.x) * center.zoom;
  const y = box.y + box.height / 2 + (at.y - lift - center.y) * center.zoom;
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
const stored = (page: Page, keys: string[]) =>
  page.evaluate((keys) => keys.map((key) => localStorage.getItem(key)), keys);

test("Lý Mai cycles through the schedule-card work pose only during opted-in office time", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(70_000);
  await seed(page);
  await page.goto(main);
  const stage = canvas(page);
  await expect(stage).toHaveAttribute("data-scene", lifeOffice.world);
  await stage.scrollIntoViewIfNeeded();
  await expect(stage).not.toHaveAttribute(poseAttribute, /.+/);
  const initial = await stored(page, [clockKey, ...stableKeys]);

  await page.goto(preview);
  await expect(stage).toHaveAttribute("data-scene", lifeOffice.world);
  await stage.scrollIntoViewIfNeeded();
  await expect(output(page)).toContainText("11:45");
  const poses = await stage.evaluateHandle((element, attribute) => {
    const seen = new Set<string>();
    const capture = () => {
      const value = element.getAttribute(attribute);
      if (value) seen.add(value);
    };
    capture();
    const observer = new MutationObserver(capture);
    observer.observe(element, {
      attributes: true,
      attributeFilter: [attribute],
    });
    return { seen, observer };
  }, poseAttribute);
  await expect
    .poll(
      () =>
        poses.evaluate(({ seen }) =>
          ["pick-schedule", "read-schedule", "return-schedule"].every((pose) =>
            seen.has(pose),
          ),
        ),
      { timeout: 20_000 },
    )
    .toBe(true);
  await poses.evaluate(({ observer }) => observer.disconnect());
  await poses.dispose();
  expect(await stored(page, [clockKey, ...stableKeys])).toEqual(initial);

  await expect(stage).toHaveAttribute(poseAttribute, "read-schedule", {
    timeout: 15_000,
  });
  await test.info().attach("ly-mai-reading-office-schedule", {
    body: await stage.screenshot(),
    contentType: "image/png",
  });
  const npc = lifeOfficeWorld.entities.find(
    ({ id }) => id === lifeOffice.coworker,
  )!;
  await tap(page, isMobile, npc, 12);
  const original = page.getByRole("region", { name: "Lý Mai", exact: true });
  await original
    .getByRole("button", { name: "Xử lý trùng lịch phòng họp", exact: true })
    .click();
  const h20 = page.getByRole("region", {
    name: "Xử lý trùng lịch phòng họp",
    exact: true,
  });
  await expect(
    h20.getByRole("button", { name: "Nhận thông báo trùng lịch phòng họp" }),
  ).toBeVisible();
  await expect(stage).not.toHaveAttribute(poseAttribute, working);
  expect(await stored(page, [clockKey, ...stableKeys])).toEqual(initial);
  await h20.getByRole("button", { name: "Quay lại văn phòng" }).click();
  await stage.scrollIntoViewIfNeeded();
  await expect(stage).toHaveAttribute(poseAttribute, working, {
    timeout: 15_000,
  });

  await page.getByRole("button", { name: "Chờ 15 phút", exact: true }).click();
  await page.getByRole("button", { name: "Xác nhận chờ", exact: true }).click();
  await expect(output(page)).toContainText("12:00");
  await stage.scrollIntoViewIfNeeded();
  await expect(stage).not.toHaveAttribute(poseAttribute, working);
  expect(await stored(page, stableKeys)).toEqual(initial.slice(1));
});
