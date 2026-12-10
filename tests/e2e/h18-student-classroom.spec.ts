import { expect, test, type Page } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { tutorialCourtyard } from "../../apps/web/src/tutorial-courtyard.ts";
import { worldById } from "../../packages/core/content.ts";
import type { Point } from "../../packages/core/world.ts";

const classroomKey = "lingotrip:life:career:v1:china:student-classroom";
const orientationKey = "lingotrip:life:career:v1:china:student-orientation";
const lifeWalkKey = "lingotrip:life:walk:v1:china";
const courtyardWalkKey = lifeWalkKey + ":student-orientation";
const clockKey = "lingotrip:life:clock:v1:china";
const profileKey = "lingotrip:life:character:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const walletKey = "lingotrip:life:wallet:v1:china";

const courtyard = tutorialCourtyard(worldById.get("courtyard")!);
const lan = courtyard.entities.find((e) => e.id === "lan")!;
const notice = courtyard.entities.find((e) => e.id === "meeting-notice")!;
const middle = { x: 5.05, y: 8.75 };
const west = { x: 3.9, y: 11.15 };

const life = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
const canvas = (page: Page) => life(page).locator("canvas");

async function tap(page: Page, mobile: boolean, at: Point, lift = 0) {
  const target = canvas(page);
  await expect(target).toBeAttached();
  await target.scrollIntoViewIfNeeded();
  await expect(target).toHaveAttribute("data-scene", "courtyard");
  await expect(target).toHaveAttribute("data-camera-zoom", /\d/);
  const box = (await target.boundingBox())!;
  const point = layerProject(at);
  const camera = async (key: string) =>
    Number(await target.getAttribute("data-camera-" + key));
  const zoom = await camera("zoom");
  const x = box.x + box.width / 2 + (point.x - (await camera("x"))) * zoom;
  const y =
    box.y + box.height / 2 + (point.y - lift - (await camera("y"))) * zoom;
  expect(x).toBeGreaterThan(box.x);
  expect(x).toBeLessThan(box.x + box.width);
  expect(y).toBeGreaterThan(box.y);
  expect(y).toBeLessThan(box.y + box.height);
  if (mobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

async function go(page: Page, mobile: boolean, point: Point) {
  await tap(page, mobile, point);
  await expect
    .poll(() =>
      page.evaluate(
        ({ key, point }) => {
          const saved = JSON.parse(localStorage.getItem(key) ?? "null")?.walk;
          return saved?.world === "courtyard"
            ? Math.hypot(saved.position.x - point.x, saved.position.y - point.y)
            : Infinity;
        },
        { key: courtyardWalkKey, point },
      ),
    )
    .toBeLessThan(0.22);
}

async function seedStudent(
  page: Page,
  orientationStage: "completed" | "received",
) {
  await page.addInitScript(
    (records) => {
      for (const [key, value] of Object.entries(records)) {
        if (localStorage.getItem(key) === null)
          localStorage.setItem(key, JSON.stringify(value));
      }
    },
    {
      [profileKey]: {
        version: 1,
        revision: 1,
        character: {
          destination: "china",
          look: "traveler-male",
          role: "student",
          beginning: "settling",
          goal: "career",
          name: "Lữ khách An",
        },
      },
      [lifeWalkKey]: {
        version: 1,
        walk: { world: "hotel", position: { x: 3.7, y: 4 } },
      },
      [orientationKey]: { version: 1, stage: orientationStage },
      [clockKey]: {
        version: 1,
        destination: "china",
        clock: { version: 1, elapsedMinutes: 9 * 60 },
      },
      [travelKey]: "unchanged-travel",
    },
  );
}

test("student reads a real notice, recovers on reload, and confirms the updated classroom to Lan", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(95_000);
  await seedStudent(page, "completed");
  await page.goto("/?life=walk&destination=china");
  await expect(canvas(page)).toHaveAttribute("data-scene", "hotel");
  const preserved = () =>
    page.evaluate(
      (keys) => keys.map((key) => localStorage.getItem(key)),
      [profileKey, lifeWalkKey, orientationKey, clockKey, travelKey, walletKey],
    );
  const baseline = await preserved();
  await page.getByRole("link", { name: "Đến điểm hẹn tân sinh viên" }).click();
  await expect(canvas(page)).toHaveAttribute("data-scene", "courtyard");
  await expect(canvas(page)).toHaveAttribute("data-renderer", "layered");

  const panel = page.getByRole("region", {
    name: "Đổi phòng học",
    exact: true,
  });
  const close = () =>
    panel.getByRole("button", { name: "Quay lại sân ga" }).click();
  const persisted = () =>
    page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key) ?? "null"),
      classroomKey,
    );
  const expectStage = (stage: string) =>
    expect.poll(persisted).toEqual({ version: 1, stage });
  const openLan = () => tap(page, isMobile, lan, 12);
  const openNotice = () => tap(page, isMobile, notice, 24);

  await openLan();
  await page
    .getByRole("button", { name: "Xem thông báo đổi phòng học" })
    .click();
  await expect(panel).toContainText("你是第二组的学生");
  await panel
    .getByRole("button", { name: "Nhận thông báo đổi phòng học" })
    .click();
  await expectStage("requested");
  await close();

  for (const point of [middle, west]) await go(page, isMobile, point);
  await openNotice();
  await panel.getByRole("button", { name: "Đọc thông báo đổi phòng" }).click();
  await expectStage("notice-read");
  await expect(panel).toContainText("第二组从201教室改到305教室上课");
  await panel
    .getByRole("button", { name: "Nhóm 2, phòng học 201", exact: true })
    .click();
  await expect(panel.getByRole("status")).toContainText(
    "Phòng 201 là phòng cũ của nhóm 2.",
  );
  await expectStage("notice-read");

  await page.reload();
  await expectStage("notice-read");
  await openNotice();
  await panel
    .getByRole("button", { name: "Nhóm 2, phòng học 305", exact: true })
    .click();
  await expectStage("location-selected");
  await close();

  for (const point of [west, middle]) await go(page, isMobile, point);
  await openLan();
  await panel
    .getByRole("button", { name: /我是第二组的，我要去201教室上课/ })
    .click();
  await expect(panel.getByRole("status")).toContainText(
    "Phòng 201 là phòng cũ của nhóm 2.",
  );
  await expectStage("location-selected");
  await panel
    .getByRole("button", { name: /我是第二组的，我要去305教室上课/ })
    .click();
  const completed =
    "Chị Lan đã xác nhận: Em thuộc nhóm 2 và sẽ học ở phòng 305.";
  await expect(panel).toContainText(completed);
  await expectStage("completed");

  await page.reload();
  await openLan();
  await expect(panel).toContainText(completed);
  await expect(
    panel.getByRole("button", { name: "Nhận thông báo đổi phòng học" }),
  ).toHaveCount(0);
  await expectStage("completed");
  await close();
  await page.getByRole("link", { name: "Về vị trí Life trước đó" }).click();
  await expect(canvas(page)).toHaveAttribute("data-scene", "hotel");
  await expect(life(page)).toHaveAttribute("data-position", "3.70,4.00");
  expect(await preserved()).toEqual(baseline);
});

test("unfinished H13 still opens orientation, never creates classroom progress", async ({
  page,
  isMobile,
}) => {
  await seedStudent(page, "received");
  await page.goto("/?life=walk&destination=china&student-orientation=1");
  await tap(page, isMobile, lan, 12);
  await expect(
    page.getByRole("region", { name: "Điểm hẹn tân sinh viên" }),
  ).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Đổi phòng học", exact: true }),
  ).toHaveCount(0);
  const classroom = await page.evaluate(
    (key) => localStorage.getItem(key),
    classroomKey,
  );
  expect(classroom).toBeNull();
});
