import { expect, test, type Page } from "@playwright/test";
import {
  hotelFixtureHeight,
  hotelInterior,
} from "../../apps/web/src/hotel-interior.ts";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { worldById } from "../../packages/core/content.ts";
import type { Point } from "../../packages/core/world.ts";

const keys = {
  wallet: "lingotrip:life:wallet:v1:china",
  clock: "lingotrip:life:clock:v1:china",
  travel: "lingotrip:rpg:inventory:beijing:v1",
  walk: "lingotrip:life:walk:v1:china",
  checkout: "lingotrip:life:career:v1:china:hotel-checkout",
  late: "lingotrip:life:career:v1:china:hotel-late-checkout",
};
const receipt = "life-wage-hotel-wang-training-d3-s840";
const entities = hotelInterior(worldById.get("hotel")!).entities;
const wang = entities.find((e) => e.id === "wang")!;
const board = entities.find((e) => e.id === "guest-services")!;
const lobby = { x: 6.15, y: 3.95 };
const eastAisle = { x: 8.85, y: 3.43 };

async function seed(page: Page) {
  await page.addInitScript(
    ({ keys, receipt }) => {
      const put = (key: string, value: unknown) => {
        if (localStorage.getItem(key) === null)
          localStorage.setItem(key, JSON.stringify(value));
      };
      put("lingotrip:life:character:v1:china", {
        version: 1,
        revision: 1,
        character: {
          destination: "china",
          look: "traveler-male",
          role: "hospitality",
          beginning: "settling",
          goal: "career",
          name: "Lữ khách An",
        },
      });
      put(keys.walk, {
        version: 1,
        walk: { world: "hotel", position: { x: 3.7, y: 4 } },
      });
      put(keys.clock, {
        version: 1,
        destination: "china",
        clock: { version: 1, elapsedMinutes: 3 * 1440 + 14 * 60 },
      });
      put(keys.wallet, {
        version: 1,
        destination: "china",
        inventory: {
          version: 1,
          journey: "beijing",
          openingFen: 0,
          fen: 800,
          applied: [receipt],
          lines: [],
          wallet: [{ id: receipt, deltaFen: 800, afterFen: 800 }],
        },
      });
      put(keys.checkout, { version: 1, trainingDay: 3, stage: "completed" });
      put(keys.travel, "unchanged-travel-inventory");
    },
    { keys, receipt },
  );
  await page.goto("/?life=walk&destination=china");
}

async function tapAt(page: Page, mobile: boolean, point: Point, lift = 0) {
  const canvas = page
    .getByRole("region", { name: "Khu đi thử Life" })
    .locator("canvas");
  await expect(canvas).toBeAttached();
  await canvas.scrollIntoViewIfNeeded();
  await expect(canvas).toHaveAttribute("data-scene", "hotel");
  await expect(canvas).toHaveAttribute("data-camera-zoom", /\d/);
  const box = (await canvas.boundingBox())!;
  const camera = async (part: string) =>
    Number(await canvas.getAttribute("data-camera-" + part));
  const projected = layerProject(point);
  const zoom = await camera("zoom");
  const x = box.x + box.width / 2 + (projected.x - (await camera("x"))) * zoom;
  const y =
    box.y + box.height / 2 + (projected.y - lift - (await camera("y"))) * zoom;
  expect(x).toBeGreaterThan(box.x);
  expect(x).toBeLessThan(box.x + box.width);
  expect(y).toBeGreaterThan(box.y);
  expect(y).toBeLessThan(box.y + box.height);
  if (mobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

const stored = (page: Page, key: string) =>
  page.evaluate((key) => localStorage.getItem(key), key);

async function walkTo(page: Page, mobile: boolean, point: Point) {
  await tapAt(page, mobile, point);
  await expect
    .poll(async () => {
      const saved = JSON.parse((await stored(page, keys.walk)) ?? "null")?.walk;
      return saved?.world === "hotel"
        ? Math.hypot(saved.position.x - point.x, saved.position.y - point.y)
        : Infinity;
    })
    .toBeLessThan(0.2);
}

test("front desk staff checks the physical policy board before resolving a late checkout", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(90_000);
  await seed(page);
  const baseline = async () =>
    Promise.all(
      [keys.wallet, keys.travel, keys.clock, keys.checkout].map((key) =>
        stored(page, key),
      ),
    );
  const unchanged = await baseline();
  const modal = page.getByRole("dialog", { name: "Thực hành với Vương Lệ" });
  const open = modal.getByRole("button", {
    name: "Xử lý yêu cầu trả phòng muộn",
    exact: true,
  });
  const work = modal.getByRole("region", {
    name: "Ca lễ tân: trả phòng muộn",
  });
  const phase = async (stage: string) =>
    expect
      .poll(async () => {
        const raw = await stored(page, keys.late);
        return raw === null ? null : JSON.parse(raw);
      })
      .toMatchObject({ version: 1, stage });
  const talk = () =>
    tapAt(page, isMobile, wang, hotelFixtureHeight(wang.id) + 8);
  const close = (dialog: typeof modal) =>
    dialog.getByRole("button", { name: "Đóng", exact: true }).click();

  await talk();
  await open.click();
  await work.getByRole("button", { name: "Nhận yêu cầu của khách" }).click();
  await phase("requested");
  await close(modal);

  await walkTo(page, isMobile, lobby);
  await walkTo(page, isMobile, eastAisle);
  await tapAt(page, isMobile, board, hotelFixtureHeight(board.id) + 8);
  const policy = page.getByRole("dialog", { name: "Bảng dịch vụ khách sạn" });
  await expect(policy).toContainText("12:00");
  await expect(policy).toContainText("14:00");
  await policy
    .getByRole("button", { name: "Đã kiểm tra giờ trả phòng" })
    .click();
  await phase("policy-read");
  await close(policy);

  await page.reload();
  await phase("policy-read");
  await walkTo(page, isMobile, lobby);
  await talk();
  await open.click();
  await work
    .getByRole("button", { name: "Đồng ý cho khách trả phòng lúc 15:00" })
    .click();
  await expect(work.getByRole("status")).toContainText("15:00 muộn hơn");
  await phase("policy-read");
  await work
    .getByRole("button", {
      name: "Hẹn trả phòng chậm nhất 14:00 và hướng dẫn gửi hành lý",
    })
    .click();
  const complete = "Đã xác nhận cách xử lý yêu cầu trả phòng muộn.";
  await expect(work.getByRole("status")).toContainText(complete);
  await phase("completed");
  const saved = await stored(page, keys.late);

  await page.reload();
  await talk();
  await open.click();
  await expect(work.getByRole("status")).toContainText(complete);
  await expect(
    work.getByRole("button", { name: "Nhận yêu cầu của khách" }),
  ).toHaveCount(0);
  expect(await stored(page, keys.late)).toBe(saved);
  expect(await baseline()).toEqual(unchanged);
});
