import { expect, test, type Page } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import {
  lifeOffice,
  lifeOfficeWorld,
} from "../../packages/core/life-office-world.ts";
import type { Point } from "../../packages/core/world.ts";

const save = "lingotrip:life:career:v1:china:office-meeting";
const walk = "lingotrip:life:walk:v1:china";
const travel = "lingotrip:rpg:inventory:beijing:v1";
const preservedKeys = [
  "lingotrip:life:character:v1:china",
  "lingotrip:life:wallet:v1:china",
  "lingotrip:life:clock:v1:china",
  travel,
];
const stage = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" }).locator("canvas");
const coworker = lifeOfficeWorld.entities.find(
  (entity) => entity.id === lifeOffice.coworker,
)!;
const board = lifeOfficeWorld.entities.find(
  (entity) => entity.id === lifeOffice.meetingBoard,
)!;
const middle = { x: 4.8, y: 2.7 };

async function tap(page: Page, mobile: boolean, at: Point, lift = 0) {
  const canvas = stage(page);
  await expect(canvas).toBeAttached();
  await canvas.scrollIntoViewIfNeeded();
  await expect(canvas).toHaveAttribute("data-scene", lifeOffice.world);
  await expect(canvas).toHaveAttribute("data-camera-zoom", /\d/);
  const box = (await canvas.boundingBox())!;
  const projected = layerProject(at);
  const camera = async (part: string) =>
    Number(await canvas.getAttribute("data-camera-" + part));
  const z = await camera("zoom");
  const x = box.x + box.width / 2 + (projected.x - (await camera("x"))) * z;
  const y =
    box.y + box.height / 2 + (projected.y - lift - (await camera("y"))) * z;
  expect(x).toBeGreaterThan(box.x);
  expect(x).toBeLessThan(box.x + box.width);
  expect(y).toBeGreaterThan(box.y);
  expect(y).toBeLessThan(box.y + box.height);
  if (mobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

async function middleAisle(page: Page, mobile: boolean) {
  await tap(page, mobile, middle);
  await expect
    .poll(() =>
      page.evaluate(
        ({ walk, point, world }) => {
          const saved = JSON.parse(localStorage.getItem(walk) ?? "null")?.walk;
          return saved?.world === world
            ? Math.hypot(saved.position.x - point.x, saved.position.y - point.y)
            : Infinity;
        },
        { walk, point: middle, world: lifeOffice.world },
      ),
    )
    .toBeLessThan(0.22);
}

test("a new office employee reschedules a meeting from the real board and reports it to Lý Mai after reloading", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(90_000);
  await page.addInitScript((key) => {
    if (localStorage.getItem(key) === null)
      localStorage.setItem(key, "unchanged-travel");
  }, travel);
  await page.goto("/?life=create&destination=china");
  await page.getByLabel("Tên hiển thị").fill("Lữ khách An");
  await page.getByLabel("Nghề nghiệp").selectOption("office");
  await page.getByLabel("Hoàn cảnh khởi đầu").selectOption("settling");
  await page.getByRole("button", { name: "Lưu nhân vật mới" }).click();
  await page.getByRole("link", { name: "Đi thử với nhân vật đã lưu" }).click();
  await expect(stage(page)).toHaveAttribute("data-scene", lifeOffice.world);
  await expect(stage(page)).toHaveAttribute("data-renderer", "layered");
  const preserved = () =>
    page.evaluate(
      (keys) => keys.map((key) => localStorage.getItem(key)),
      preservedKeys,
    );
  const baseline = await preserved();
  const read = () =>
    page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key) ?? "null"),
      save,
    );
  const expectSaved = (stage: string) =>
    expect.poll(read).toEqual({ version: 1, stage });
  const lyMai = page.getByRole("region", { name: "Lý Mai", exact: true });
  const schedule = page.getByRole("region", {
    name: "Bảng lịch phòng họp",
    exact: true,
  });
  const close = (panel: typeof lyMai) =>
    panel.getByRole("button", { name: "Quay lại văn phòng" }).click();

  await tap(page, isMobile, coworker, 12);
  await expect(lyMai).toContainText("请把下午三点的会议改到下午四点");
  await lyMai
    .getByRole("button", { name: "Nhận yêu cầu dời cuộc họp" })
    .click();
  await expectSaved("requested");
  await close(lyMai);
  await middleAisle(page, isMobile);
  await tap(page, isMobile, board, 27);
  await schedule.getByRole("button", { name: "Xem lịch phòng họp" }).click();
  await expectSaved("board-read");

  await page.reload();
  await expectSaved("board-read");
  await tap(page, isMobile, board, 27);
  await expect(
    schedule.getByRole("table", { name: "Lịch phòng họp hôm nay" }),
  ).toBeVisible();
  const select = (room: string, time: string) =>
    schedule
      .getByRole("button", {
        name: new RegExp(`Chọn phòng họp ${room} lúc ${time}`),
      })
      .click();
  await select("201", "15:00");
  await expect(schedule.getByRole("status")).toContainText(
    "15:00 là giờ họp ban đầu",
  );
  await expectSaved("board-read");
  await select("201", "16:00");
  await expect(schedule.getByRole("status")).toContainText(
    "Phòng họp 201 đã có người đặt",
  );
  await expectSaved("board-read");
  await select("302", "16:00");
  await expectSaved("booked");
  await expect(schedule).toContainText(
    "Phòng họp 302 đã được đặt cho khung giờ 16:00.",
  );
  await close(schedule);

  await middleAisle(page, isMobile);
  await tap(page, isMobile, coworker, 12);
  await lyMai.getByRole("button", { name: /下午三点的302号会议室/ }).click();
  await expect(lyMai.getByRole("status")).toContainText(
    "Câu này nói cuộc họp lúc 15:00",
  );
  await expectSaved("booked");
  await lyMai.getByRole("button", { name: /并预订了201号会议室/ }).click();
  await expect(lyMai.getByRole("status")).toContainText(
    "Câu này nói bạn đã đặt phòng họp 201",
  );
  await expectSaved("booked");
  await lyMai.getByRole("button", { name: /并预订了302号会议室/ }).click();
  await expectSaved("completed");
  await expect(lyMai).toContainText(
    "Cuộc họp sẽ diễn ra lúc 16:00 tại phòng họp 302.",
  );

  await page.reload();
  await tap(page, isMobile, coworker, 12);
  await expect(lyMai).toContainText(
    "Cuộc họp sẽ diễn ra lúc 16:00 tại phòng họp 302.",
  );
  await expect(
    lyMai.getByRole("button", { name: "Nhận yêu cầu dời cuộc họp" }),
  ).toHaveCount(0);
  await expectSaved("completed");
  expect(await preserved()).toEqual(baseline);
});
