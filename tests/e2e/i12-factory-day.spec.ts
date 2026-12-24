import { expect, test, type Page } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import {
  lifeFactory as factory,
  lifeFactoryWorld,
} from "../../packages/core/life-factory-world.ts";
import { airportOverheard as airport } from "../../packages/core/life-overheard-scene.ts";
import type { Point } from "../../packages/core/world.ts";
import { clearWordCard } from "./helpers/life-object.ts";

const preview = "/?life=walk&destination=china&life-clock=preview";
const clockKey = "lingotrip:life:clock:v1:china";
const profileKey = "lingotrip:life:character:v1:china";
const walkKey = "lingotrip:life:walk:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const qualityKey = "lingotrip:life:career:v1:china:factory-quality";
const stable = [
  profileKey,
  travelKey,
  "lingotrip:life:wallet:v1:china",
  "lingotrip:life:career:v1:china:office-meeting",
];
const stage = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
const canvas = (page: Page) => stage(page).locator("canvas");
const output = (page: Page) => page.getByLabel("Thời gian trong game");
const read = (page: Page, keys: string[]) =>
  page.evaluate((keys) => keys.map((key) => localStorage.getItem(key)), keys);
const savedTime = async (page: Page) =>
  JSON.parse((await read(page, [clockKey]))[0] ?? "null")?.clock.elapsedMinutes;
const wait = (page: Page) =>
  page.getByRole("button", { name: "Chờ 15 phút", exact: true });
const offstage = { x: 13.55, y: 8.4 };
const npc = lifeFactoryWorld.entities.find(
  ({ id }) => id === factory.supervisor,
)!;
const bench = lifeFactoryWorld.entities.find(({ id }) => id === factory.bench)!;
const actor = "data-life-factory-npc-position";
const speaker = "data-life-overheard-speaker";

async function seed(page: Page) {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(
    (rows) => {
      for (const [key, value] of Object.entries(rows))
        if (localStorage.getItem(key) === null)
          localStorage.setItem(key, JSON.stringify(value));
    },
    {
      [profileKey]: {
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
      },
      [walkKey]: {
        version: 1,
        walk: { world: airport.world, position: offstage },
      },
      [clockKey]: {
        version: 1,
        destination: "china",
        clock: { version: 1, elapsedMinutes: 464 },
      },
      [travelKey]: "unchanged-Travel",
    },
  );
}

async function tap(
  page: Page,
  mobile: boolean,
  world: string,
  target: { point: Point; lift?: number } | string,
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
  } else {
    const at = layerProject(target.point);
    px = at.x;
    py = at.y - (target.lift ?? 0);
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

const pointOf = (value: string | null) => {
  const raw = value?.match(/(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/);
  return raw ? { x: Number(raw[1]), y: Number(raw[2]) } : undefined;
};
const gap = (a: Point | undefined, b: Point) =>
  a ? Math.hypot(a.x - b.x, a.y - b.y) : Infinity;
async function walk(page: Page, mobile: boolean, world: string, point: Point) {
  await tap(page, mobile, world, { point });
  await expect
    .poll(
      async () =>
        gap(pointOf(await stage(page).getAttribute("data-position")), point),
      { timeout: 9000 },
    )
    .toBeLessThan(0.3);
}
async function distinctAttributes(page: Page, attribute: string) {
  return await canvas(page).evaluateHandle((element, name) => {
    const points: string[] = [];
    const record = () => {
      const current = element.getAttribute(name);
      if (current && points.at(-1) !== current) points.push(current);
    };
    const observer = new MutationObserver(record);
    observer.observe(element, { attributes: true, attributeFilter: [name] });
    return { observer, points };
  }, attribute);
}

test("one factory profile starts a shift, hears two airport NPCs, reports four labels and sees Lâm leave", async ({
  page,
  isMobile,
}, info) => {
  test.setTimeout(195_000);
  await seed(page);
  await page.goto(preview);
  const world = canvas(page);
  await expect(world).toHaveAttribute("data-scene", airport.world);
  await expect(output(page)).toContainText("07:44");
  const protectedSnapshot = await read(page, stable);
  const schedule = page.getByRole("region", {
    name: "Lịch làm việc",
    exact: true,
  });

  await page.getByLabel("Tốc độ đồng hồ").selectOption("fast");
  await page.getByRole("button", { name: "Chạy đồng hồ", exact: true }).click();
  await expect(output(page)).toContainText("07:45", { timeout: 10000 });
  await page
    .getByRole("button", { name: "Tạm dừng đồng hồ", exact: true })
    .click();
  await expect(output(page)).toContainText("07:45");
  await expect(world).not.toHaveAttribute(speaker, /.+/);
  await wait(page).click();
  await expect(output(page)).toContainText("08:00");
  await expect(schedule).toContainText("Ca làm đang diễn ra");

  const observedSpeech = await distinctAttributes(page, speaker);
  await walk(page, isMobile, airport.world, airport.listener);
  await expect(world).toHaveAttribute(speaker, "liu");
  const join = page.getByRole("button", {
    name: "Tham gia cuộc trò chuyện",
    exact: true,
  });
  await expect(join).toBeVisible({ timeout: 45000 });
  expect(
    await observedSpeech.evaluate(({ observer, points }) => {
      observer.disconnect();
      return points;
    }),
  ).toEqual(["liu", "zhang", "liu", "zhang"]);
  await observedSpeech.dispose();
  await join.click();
  const conversation = page.getByRole("region", {
    name: "Trò chuyện ở sảnh đến",
  });
  await expect(conversation).toContainText(airport.reply.zh);
  await conversation.getByRole("button", { name: /^(Đóng|Quay lại)/ }).click();
  await expect(conversation).toHaveCount(0);
  expect(await savedTime(page)).toBe(480);

  await walk(page, isMobile, airport.world, offstage);
  await tap(page, isMobile, airport.world, {
    point: { x: 13.55, y: 11.18 },
    lift: 24,
  });
  await expect(world).toHaveAttribute("data-scene", factory.street, {
    timeout: 12000,
  });
  await expect(stage(page)).toHaveAttribute("data-position", "1.20,9.80");
  // Approach the actual entrance from the east. The façade blocks the direct
  // route from the west sidewalk even though the isolated target is walkable.
  for (const point of [
    { x: 3.25, y: 10.25 },
    { x: 5.75, y: 10.25 },
    { x: 5.75, y: 12.25 },
    { x: 3.75, y: 12.35 },
  ])
    await walk(page, isMobile, factory.street, point);
  await tap(page, isMobile, factory.street, {
    point: factory.entrance,
    lift: 15,
  });
  await expect(world).toHaveAttribute("data-scene", factory.world, {
    timeout: 12000,
  });
  await expect(world).toHaveAttribute("data-life-factory-npc-phase", "inside");
  await expect(world).toHaveAttribute("data-life-factory-work-pose", /.+/);
  await expect(output(page)).toContainText("08:00");

  const manager = page.getByRole("region", {
    name: "Thực hành với quản ca Lâm",
  });
  const samples = page.getByRole("region", {
    name: "Bàn kiểm tra nhãn thùng giấy",
  });
  const openManager = () =>
    tap(page, isMobile, factory.world, { point: npc, lift: 12 });
  const openBench = () =>
    tap(page, isMobile, factory.world, { point: bench, lift: 22 });
  const middle = { x: 4.35, y: 5.9 };
  const close = (region: typeof manager) =>
    region.getByRole("button", { name: "Đóng", exact: true }).click();
  const quality = async () =>
    JSON.parse((await read(page, [qualityKey]))[0] ?? "null");
  await openManager();
  await manager
    .getByRole("button", { name: "Nhận yêu cầu kiểm tra nhãn" })
    .click();
  await close(manager);
  await walk(page, isMobile, factory.world, middle);
  await openBench();
  for (const i of [1, 2, 3, 4]) {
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
  await close(samples);
  await walk(page, isMobile, factory.world, middle);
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
  expect(await quality()).toMatchObject({
    attempt: { inspectedMask: 15 },
    completion: null,
  });
  await manager.getByLabel("Bạn đã kiểm tra bao nhiêu thùng giấy?").fill("4");
  await submit.click();
  await expect(manager).toContainText(
    "Bạn đã hoàn thành báo cáo kiểm tra nhãn của ca này.",
  );
  const completed = await quality();
  expect(completed).toMatchObject({
    version: 1,
    completion: { day: 1, stage: "reported" },
  });
  await manager.screenshot({
    path: info.outputPath("factory-report.png"),
    scale: "css",
  });
  await page.reload();
  await expect(world).toHaveAttribute("data-scene", factory.world);
  expect(await quality()).toEqual(completed);

  for (let tick = 1; tick <= 19; tick++) {
    await wait(page).click();
    if (tick === 16) {
      const boundary = page.getByRole("group", { name: "Chờ qua mốc ca" });
      await expect(boundary).toContainText("kết thúc ca đang diễn ra");
      await boundary.getByRole("button", { name: "Xác nhận chờ" }).click();
    }
    await expect.poll(() => savedTime(page)).toBe(480 + tick * 15);
  }
  await expect(output(page)).toContainText("12:45");
  await expect(schedule).toContainText("Ca làm hôm nay đã kết thúc");
  await walk(page, isMobile, factory.world, middle);
  await walk(page, isMobile, factory.world, { x: 5.7, y: 6.55 });
  const lunch = { x: 5.6, y: 2.9 };
  await expect
    .poll(async () => gap(pointOf(await world.getAttribute(actor)), lunch), {
      timeout: 18000,
    })
    .toBeLessThan(0.14);
  const observedMovement = await distinctAttributes(page, actor);
  await wait(page).click();
  await expect(output(page)).toContainText("13:00");
  await expect(world).not.toHaveAttribute(actor, /.+/, { timeout: 25000 });
  const points = await observedMovement.evaluate(({ observer, points }) => {
    observer.disconnect();
    return points;
  });
  await observedMovement.dispose();
  expect(
    points.filter((value) => gap(pointOf(value), lunch) > 0.15).length,
  ).toBeGreaterThanOrEqual(2);
  expect(
    points.some((value) => gap(pointOf(value), factory.approaches.exit) < 0.32),
  ).toBe(true);
  expect(await quality()).toEqual(completed);
  expect(await read(page, stable)).toEqual(protectedSnapshot);
});
