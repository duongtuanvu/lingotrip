import { expect, test, type Page } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import {
  lifeFactory,
  lifeFactoryWorld,
} from "../../packages/core/life-factory-world.ts";
import type { Point } from "../../packages/core/world.ts";

const quarantineKey = "lingotrip:life:career:v1:china:factory-quarantine";
const qualityKey = "lingotrip:life:career:v1:china:factory-quality";
const profileKey = "lingotrip:life:character:v1:china";
const walkKey = "lingotrip:life:walk:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const preservedKeys = [
  profileKey,
  travelKey,
  "lingotrip:life:wallet:v1:china",
  "lingotrip:life:clock:v1:china",
  "lingotrip:life:career:v1:china:office-meeting",
];
const scene = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" }).locator("canvas");
const supervisor = lifeFactoryWorld.entities.find(
  (entity) => entity.id === lifeFactory.supervisor,
)!;
const bench = lifeFactoryWorld.entities.find(
  (entity) => entity.id === lifeFactory.bench,
)!;

async function tap(
  page: Page,
  mobile: boolean,
  target: Point,
  lift = 0,
  world: string = lifeFactory.world,
) {
  const canvas = scene(page);
  await expect(canvas).toBeAttached();
  await canvas.scrollIntoViewIfNeeded();
  await expect(canvas).toHaveAttribute("data-scene", world);
  await expect(canvas).toHaveAttribute("data-camera-zoom", /\d/);
  const box = (await canvas.boundingBox())!;
  const projected = layerProject(target);
  const camera = async (part: string) =>
    Number(await canvas.getAttribute("data-camera-" + part));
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

async function walk(page: Page, mobile: boolean, point: Point) {
  await tap(page, mobile, point);
  await expect
    .poll(() =>
      page.evaluate(
        ({ point, walkKey, world }) => {
          const walk = JSON.parse(
            localStorage.getItem(walkKey) ?? "null",
          )?.walk;
          return walk?.world === world
            ? Math.hypot(point.x - walk.position.x, point.y - walk.position.y)
            : Infinity;
        },
        { point, walkKey, world: lifeFactory.world },
      ),
    )
    .toBeLessThan(0.22);
}

test("factory employee earns the quality report, then physically quarantines only the mismarked carton", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(155_000);
  await page.addInitScript((travelKey) => {
    if (localStorage.getItem(travelKey) === null)
      localStorage.setItem(travelKey, "unchanged-travel");
  }, travelKey);
  await page.goto("/?life=create&destination=china");
  await page.getByLabel("Tên hiển thị").fill("Lữ khách An");
  await page.getByLabel("Nghề nghiệp").selectOption("factory");
  await page.getByLabel("Hoàn cảnh khởi đầu").selectOption("settling");
  await page.getByRole("button", { name: "Lưu nhân vật mới" }).click();
  await page.getByRole("link", { name: "Đi thử với nhân vật đã lưu" }).click();
  await expect(scene(page)).toHaveAttribute("data-scene", lifeFactory.world);
  await expect(scene(page)).toHaveAttribute("data-renderer", "layered");

  const preserved = () =>
    page.evaluate(
      (keys) => keys.map((key) => localStorage.getItem(key)),
      preservedKeys,
    );
  const baseline = await preserved();
  const saved = (key: string) =>
    page.evaluate((key) => localStorage.getItem(key), key);
  expect(await saved(qualityKey)).toBeNull();
  expect(await saved(quarantineKey)).toBeNull();
  const quality = () =>
    page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key) ?? "null"),
      qualityKey,
    );
  const mask = (inspectedMask: number) => ({
    version: 1,
    attempt: { version: 1, day: 1, inspectedMask },
    completion: null,
  });
  const middle = { x: 4.35, y: 5.9 };
  const manager = page.getByRole("region", {
    name: "Thực hành với quản ca Lâm",
  });
  const samples = page.getByRole("region", {
    name: "Bàn kiểm tra nhãn thùng giấy",
  });
  const openManager = () => tap(page, isMobile, supervisor, 12);
  const openBench = () => tap(page, isMobile, bench, 22);
  const close = (panel: typeof manager) =>
    panel.getByRole("button", { name: "Đóng", exact: true }).click();

  await openManager();
  await manager
    .getByRole("button", { name: "Nhận yêu cầu kiểm tra nhãn" })
    .click();
  await expect(manager).toContainText("đọc nhãn trên từng thùng giấy");
  await expect(
    manager.getByRole("button", { name: "Gửi báo cáo cho quản ca" }),
  ).toHaveCount(0);
  await close(manager);
  await walk(page, isMobile, middle);
  await openBench();
  for (const i of [1, 2]) {
    await samples
      .getByRole("button", { name: `Đọc nhãn thùng giấy số ${i}`, exact: true })
      .click();
    await expect(
      samples.getByRole("button", {
        name: `Đã đọc nhãn thùng giấy số ${i}`,
        exact: true,
      }),
    ).toBeDisabled();
  }
  await expect(samples).toContainText("2 trong 4 thùng giấy");
  await expect.poll(quality).toEqual(mask(0b0011));
  await page.reload();
  await openBench();
  await expect(samples).toContainText("2 trong 4 thùng giấy");
  await expect.poll(quality).toEqual(mask(0b0011));
  for (const i of [3, 4]) {
    await samples
      .getByRole("button", { name: `Đọc nhãn thùng giấy số ${i}`, exact: true })
      .click();
    await expect(
      samples.getByRole("button", {
        name: `Đã đọc nhãn thùng giấy số ${i}`,
        exact: true,
      }),
    ).toBeDisabled();
  }
  await expect(samples).toContainText("4 trong 4 thùng giấy");
  await expect.poll(quality).toEqual(mask(0b1111));
  await close(samples);
  await walk(page, isMobile, middle);
  await openManager();

  const submit = manager.getByRole("button", {
    name: "Gửi báo cáo cho quản ca",
  });
  await manager.getByLabel("Bạn đã kiểm tra bao nhiêu thùng giấy?").fill("3");
  await manager
    .getByLabel("Có bao nhiêu thùng giấy ghi sai màu trên nhãn?")
    .fill("1");
  await manager.getByLabel("Thùng giấy nào có nhãn sai?").selectOption("1");
  await manager
    .getByLabel("Bạn phát hiện vấn đề gì ở thùng giấy này?")
    .selectOption("wrong-label-color");
  await submit.click();
  await expect(manager.getByRole("status")).toContainText(
    "Số thùng bạn báo chưa khớp",
  );
  expect(await quality()).toEqual(mask(0b1111));
  await manager.getByLabel("Bạn đã kiểm tra bao nhiêu thùng giấy?").fill("4");
  await submit.click();
  const complete = "Bạn đã hoàn thành báo cáo kiểm tra nhãn của ca này.";
  await expect(manager).toContainText(complete);
  const completed = await quality();
  expect(completed).toMatchObject({
    version: 1,
    completion: { version: 1, day: 1, stage: "reported" },
  });
  await page.reload();
  await openManager();
  await expect(manager).toContainText(complete);
  await expect(
    manager.getByRole("button", { name: "Nhận yêu cầu kiểm tra nhãn" }),
  ).toHaveCount(0);
  await expect(submit).toHaveCount(0);
  await manager
    .getByText("Xem hai cách báo cáo bằng tiếng Trung", { exact: true })
    .click();
  await expect(manager.locator('[lang="zh-Hans"]').first()).toBeVisible();
  expect(await quality()).toEqual(completed);
  const earned = await saved(qualityKey);
  expect(await saved(quarantineKey)).toBeNull();

  const day = 1;
  const box = 1;
  const panel = page.getByRole("region", {
    name: "Xử lý thùng giấy có nhãn sai",
  });
  const closeQuarantine = () =>
    panel.getByRole("button", { name: "Đóng bài thực hành" }).click();
  const checkSave = (stage: string) =>
    expect
      .poll(async () => JSON.parse((await saved(quarantineKey)) ?? "null"))
      .toEqual({ version: 1, day, box, stage });
  const checkCartons = (location: "bench" | "carry" | "pallet") =>
    expect(scene(page)).toHaveAttribute(
      "data-life-factory-cartons",
      [1, 2, 3, 4]
        .map((i) => `${i}:${i === box ? location : "bench"}`)
        .join(","),
    );

  await page
    .getByRole("button", { name: "Xử lý thùng giấy có nhãn sai", exact: true })
    .click();
  await panel
    .getByRole("button", { name: "Nhận hướng dẫn của quản ca" })
    .click();
  await checkSave("received");
  await closeQuarantine();

  await walk(page, isMobile, middle);
  await openBench();
  await panel.getByRole("button", { name: /^Thùng giấy số 2:/ }).click();
  await expect(panel.getByRole("status")).toContainText(
    "Thùng giấy này có nhãn đúng.",
  );
  await checkSave("received");
  await checkCartons("bench");
  await panel.getByRole("button", { name: /^Thùng giấy số 1:/ }).click();
  await checkSave("carrying");
  await checkCartons("carry");
  await page.reload();
  await checkSave("carrying");
  await checkCartons("carry");

  await walk(page, isMobile, middle);
  await tap(page, isMobile, lifeFactory.pallet, 3);
  await panel
    .getByRole("button", { name: "Đặt thùng giấy vào khu vực chờ xử lý" })
    .click();
  await checkSave("parked");
  await checkCartons("pallet");
  await closeQuarantine();

  await openManager();
  await panel
    .getByRole("button", { name: "Đề nghị gửi thùng giấy đi ngay" })
    .click();
  await expect(panel.getByRole("status")).toContainText(
    "Không gửi thùng giấy có nhãn sai đi.",
  );
  await checkSave("parked");
  await checkCartons("pallet");
  await panel
    .getByRole("button", {
      name: /我已经把一个标签颜色不对的纸箱放在待处理区了/,
    })
    .click();
  await expect(panel).toContainText("Bạn đã báo cho quản ca Lâm.");
  await checkSave("reported");
  await checkCartons("pallet");
  await page.reload();
  await openManager();
  await expect(panel).toContainText("Thùng giấy vẫn ở khu vực chờ xử lý");
  await expect(
    panel.getByRole("button", { name: "Nhận hướng dẫn của quản ca" }),
  ).toHaveCount(0);
  await checkSave("reported");
  await checkCartons("pallet");
  expect(await saved(qualityKey)).toBe(earned);
  expect(await preserved()).toEqual(baseline);
});
