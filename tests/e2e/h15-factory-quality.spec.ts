import { expect, test, type Page } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import {
  lifeFactory,
  lifeFactoryWorld,
} from "../../packages/core/life-factory-world.ts";
import type { Point } from "../../packages/core/world.ts";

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

test("a factory employee inspects all four real bench samples and submits one correct shift report after reloading", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(100_000);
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
  expect(await quality()).toEqual(completed);
  expect(await preserved()).toEqual(baseline);
});

test("the training room has a physical doorway from Dongcheng and returns to the outside landing", async ({
  page,
  isMobile,
}) => {
  await page.addInitScript(
    ({ profileKey, walkKey, doorstep, street }) => {
      if (!localStorage.getItem(profileKey))
        localStorage.setItem(
          profileKey,
          JSON.stringify({
            version: 1,
            revision: 1,
            character: {
              destination: "china",
              name: "An",
              role: "factory",
              goal: "career",
              beginning: "settling",
              look: "traveler-male",
            },
          }),
        );
      if (!localStorage.getItem(walkKey))
        localStorage.setItem(
          walkKey,
          JSON.stringify({
            version: 1,
            walk: { world: street, position: doorstep },
          }),
        );
    },
    {
      profileKey,
      walkKey,
      doorstep: lifeFactory.doorstep,
      street: lifeFactory.street,
    },
  );
  await page.goto("/?life=walk&destination=china");
  await tap(page, isMobile, lifeFactory.entrance, 15, lifeFactory.street);
  await expect(scene(page)).toHaveAttribute("data-scene", lifeFactory.world);
  const exit = lifeFactoryWorld.entities.find(
    ({ id }) => id === lifeFactory.exit,
  )!;
  await tap(page, isMobile, exit, 28);
  await expect(scene(page)).toHaveAttribute("data-scene", lifeFactory.street);
  await expect(
    page.getByRole("region", { name: "Khu đi thử Life" }),
  ).toHaveAttribute("data-position", "2.35,12.95");
});
