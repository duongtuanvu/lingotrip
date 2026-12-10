import { expect, test, type Page } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import {
  lifeOffice,
  lifeOfficeWorld,
} from "../../packages/core/life-office-world.ts";
import type { Point } from "../../packages/core/world.ts";

const walk = "lingotrip:life:walk:v1:china";
const travel = "lingotrip:rpg:inventory:beijing:v1";
const h14 = "lingotrip:life:career:v1:china:office-meeting";
const h20 = "lingotrip:life:career:v1:china:office-conflict";
const profile = "lingotrip:life:character:v1:china";
const preservedKeys = [
  h14,
  profile,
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

const branches = {
  "change-room": {
    option: "Đổi phòng: Phòng họp 204 lúc 16:00",
    picked: "Bạn đã chọn phòng họp 204 lúc 16:00.",
    answer: /地点改到204号会议室/,
    feedback: "Bạn đã giữ giờ họp 16:00 và chuyển sang phòng họp 204.",
    consequence: "Lý Mai sẽ báo cho người tham dự biết số phòng mới.",
  },
  "change-time": {
    option: "Đổi giờ: Phòng họp 302 lúc 16:30",
    picked: "Bạn đã chọn phòng họp 302 lúc 16:30.",
    answer: /推迟到下午四点半，地点还是302号会议室/,
    feedback: "Bạn đã giữ phòng họp 302 và lùi giờ họp đến 16:30.",
    consequence: "Lý Mai sẽ báo cho người tham dự biết giờ họp mới.",
  },
} as const;

async function seedOffice(page: Page, previous: "completed" | "booked") {
  await page.addInitScript(
    (records) => {
      for (const [key, value] of Object.entries(records))
        if (localStorage.getItem(key) === null)
          localStorage.setItem(key, JSON.stringify(value));
    },
    {
      [profile]: {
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
      [walk]: {
        version: 1,
        walk: { world: lifeOffice.world, position: lifeOfficeWorld.spawn },
      },
      [h14]: { version: 1, stage: previous },
      [travel]: "unchanged-travel",
    },
  );
  await page.goto("/?life=walk&destination=china");
}

for (const branch of ["change-room", "change-time"] as const) {
  test(`real office board resumes ${branch} and Lý Mai only accepts the corresponding Mandarin report`, async ({
    page,
    isMobile,
  }) => {
    test.setTimeout(80_000);
    await seedOffice(page, "completed");
    const stored = (keys: string[]) =>
      page.evaluate(
        (keys) => keys.map((key) => localStorage.getItem(key)),
        keys,
      );
    const baseline = await stored(preservedKeys);
    const expected = branches[branch];
    const alternate =
      branches[branch === "change-room" ? "change-time" : "change-room"];
    const panel = page.getByRole("region", {
      name: "Xử lý trùng lịch phòng họp",
    });
    const close = () =>
      panel.getByRole("button", { name: "Quay lại văn phòng" }).click();
    const openCoworker = () => tap(page, isMobile, coworker, 12);
    const openBoard = () => tap(page, isMobile, board, 27);
    const expectProgress = (progress: { stage: string; branch?: string }) =>
      expect
        .poll(async () => JSON.parse((await stored([h20]))[0] ?? "null"))
        .toEqual({ version: 1, progress });

    await openCoworker();
    await page
      .getByRole("button", { name: "Xử lý trùng lịch phòng họp", exact: true })
      .click();
    await expect(panel).toContainText("302号会议室下午四点要检查设备");
    await panel
      .getByRole("button", { name: "Nhận thông báo trùng lịch phòng họp" })
      .click();
    await expectProgress({ stage: "requested" });
    await close();
    await middleAisle(page, isMobile);
    await openBoard();
    await panel
      .getByRole("button", { name: "Xem các phương án trên bảng lịch" })
      .click();
    await expectProgress({ stage: "board-read" });
    await panel
      .getByRole("button", { name: "Giữ nguyên: Phòng họp 302 lúc 16:00" })
      .click();
    await expect(panel.getByRole("status")).toContainText(
      "Phòng họp 302 không trống lúc 16:00",
    );
    await expectProgress({ stage: "board-read" });
    await panel
      .getByRole("button", { name: expected.option, exact: true })
      .click();
    await expect(panel).toContainText(expected.picked);
    await expectProgress({ stage: "selected", branch });

    await page.reload();
    await expectProgress({ stage: "selected", branch });
    await middleAisle(page, isMobile);
    await openCoworker();
    await expect(panel).toContainText(expected.picked);
    await panel.getByRole("button", { name: alternate.answer }).click();
    await expect(panel.getByRole("status")).toContainText(expected.feedback);
    await expectProgress({ stage: "selected", branch });
    await panel.getByRole("button", { name: expected.answer }).click();
    await expect(panel).toContainText("Lý Mai đã xác nhận lịch họp mới.");
    await expect(panel).toContainText(expected.consequence);
    await expectProgress({ stage: "completed", branch });

    await page.reload();
    await openCoworker();
    await expect(panel).toContainText(expected.consequence);
    await expect(
      panel.getByRole("button", { name: expected.answer }),
    ).toHaveCount(0);
    await expectProgress({ stage: "completed", branch });
    expect(await stored(preservedKeys)).toEqual(baseline);
  });
}

test("Lý Mai still accepts the original H14 report when H14 is booked but not completed", async ({
  page,
  isMobile,
}) => {
  await seedOffice(page, "booked");
  await tap(page, isMobile, coworker, 12);
  const original = page.getByRole("region", { name: "Lý Mai", exact: true });
  await expect(
    original.getByRole("button", { name: /并预订了302号会议室/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Xử lý trùng lịch phòng họp" }),
  ).toHaveCount(0);
  expect(
    await page.evaluate((key) => localStorage.getItem(key), h20),
  ).toBeNull();
});
