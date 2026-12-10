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
  qualityKey,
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

test("factory worker parks one carton at the actual pallet and escalates after reload", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(100_000);
  const day = 1;
  // Day one of the canonical H15 sample has a blue label on carton 1.
  const box = 1;
  const factoryQuality = {
    version: 1,
    attempt: null,
    completion: { version: 1, day, stage: "reported" },
  };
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
          role: "factory",
          beginning: "settling",
          goal: "career",
          name: "Lữ khách An",
        },
      },
      [walkKey]: {
        version: 1,
        walk: { world: lifeFactory.world, position: lifeFactoryWorld.spawn },
      },
      [qualityKey]: factoryQuality,
      [travelKey]: "unchanged-travel",
    },
  );
  await page.goto("/?life=walk&destination=china");
  await expect(scene(page)).toHaveAttribute("data-scene", lifeFactory.world);
  await expect(scene(page)).toHaveAttribute("data-renderer", "layered");
  const stored = (keys: string[]) =>
    page.evaluate((keys) => keys.map((key) => localStorage.getItem(key)), keys);
  const baseline = await stored(preservedKeys);
  const panel = page.getByRole("region", {
    name: "Xử lý thùng giấy có nhãn sai",
  });
  const openManager = () => tap(page, isMobile, supervisor, 12);
  const openBench = () => tap(page, isMobile, bench, 22);
  const middle = { x: 4.35, y: 5.9 };
  const close = () =>
    panel.getByRole("button", { name: "Đóng bài thực hành" }).click();
  const checkSave = (stage: string) =>
    expect
      .poll(async () =>
        JSON.parse((await stored([quarantineKey]))[0] ?? "null"),
      )
      .toEqual({ version: 1, day, box, stage });
  const checkCartons = (location: "bench" | "carry" | "pallet") =>
    expect(scene(page)).toHaveAttribute(
      "data-life-factory-cartons",
      [1, 2, 3, 4]
        .map((i) => `${i}:${i === box ? location : "bench"}`)
        .join(","),
    );

  await openManager();
  const initial = page.getByRole("region", {
    name: "Thực hành với quản ca Lâm",
  });
  await expect(initial).toContainText(
    "Bạn đã hoàn thành báo cáo kiểm tra nhãn của ca này.",
  );
  await page
    .getByRole("button", { name: "Xử lý thùng giấy có nhãn sai", exact: true })
    .click();
  await panel
    .getByRole("button", { name: "Nhận hướng dẫn của quản ca" })
    .click();
  await checkSave("received");
  await close();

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
  await close();
  await test.info().attach("thung-da-dat-vao-khu-cho-xu-ly", {
    body: await scene(page).screenshot(),
    contentType: "image/png",
  });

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
  expect(await stored(preservedKeys)).toEqual(baseline);
});
