import { expect, test, type Page } from "@playwright/test";
import { clearWordCard } from "./helpers/life-object.ts";

const normal = "/?life=walk&destination=china";
const preview = normal + "&life-clock=preview";
const exterior = "dongcheng";
const shop = "convenience";
const clockKey = "lingotrip:life:clock:v1:china";
const profileKey = "lingotrip:life:character:v1:china";
const heritage = [
  profileKey,
  "lingotrip:life:wallet:v1:china",
  "lingotrip:rpg:inventory:beijing:v1",
];
const stage = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
const canvas = (page: Page) => stage(page).locator("canvas");
const sign = (page: Page) =>
  page.getByRole("region", {
    name: "Giờ mở cửa cửa hàng tiện lợi",
    exact: true,
  });
const output = (page: Page) => page.getByLabel("Thời gian trong game");
const wait = (page: Page) =>
  page.getByRole("button", { name: "Chờ 15 phút", exact: true });
const read = (page: Page, keys: string[]) =>
  page.evaluate((keys) => keys.map((key) => localStorage.getItem(key)), keys);

async function seed(
  page: Page,
  ending: boolean,
  option?: { role: "retail" | "hospitality"; corrupt: boolean },
) {
  const elapsedMinutes = option ? 20 * 60 : ending ? 19 * 60 + 45 : 7 * 60 + 45;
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
          // Monday has no hospitality shift boundary at 08:00 or 20:00.
          role: option?.role ?? "hospitality",
          beginning: "settling",
          goal: "career",
          name: "Lữ khách An",
        },
      },
      "lingotrip:life:walk:v1:china": {
        version: 1,
        walk: ending
          ? { world: shop, position: { x: 5.15, y: 10.38 } }
          : { world: exterior, position: { x: 14.44, y: 4.5 } },
      },
      [clockKey]: {
        version: 1,
        destination: "china",
        clock: { version: option?.corrupt ? 99 : 1, elapsedMinutes },
      },
      [heritage[2]]: "unchanged-travel",
    },
  );
}

async function tap(page: Page, mobile: boolean, world: string) {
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
  await expect(render).toHaveAttribute("data-life-convenience-door-hit", /,/);
  const [px, py] = (await render.getAttribute(
    "data-life-convenience-door-hit",
  ))!
    .split(",")
    .map(Number);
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

test("the preview convenience sign opens at 08:00 and reflects the actual door", async ({
  page,
  isMobile,
}) => {
  await seed(page, false);
  await page.goto(normal);
  await expect(canvas(page)).toHaveAttribute("data-scene", exterior);
  await expect(sign(page)).toHaveCount(0);
  const stable = await read(page, heritage);
  await page.goto(preview);
  await expect(output(page)).toContainText("07:45");
  await expect(sign(page)).toContainText(/chưa mở cửa|đang đóng cửa/i);
  await expect(sign(page)).toContainText("08:00");
  await tap(page, isMobile, exterior);
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: "Bạn có thể dạo phố Đông Thành" }),
  ).toBeVisible();
  await expect(canvas(page)).toHaveAttribute("data-scene", exterior);
  await wait(page).click();
  await expect(output(page)).toContainText("08:00");
  await expect(sign(page)).toContainText(/đang mở cửa/i);
  await expect(sign(page)).toContainText("20:00");
  await tap(page, isMobile, exterior);
  await expect(canvas(page)).toHaveAttribute("data-scene", shop);
  await expect(sign(page)).toHaveCount(0);
  expect(await read(page, heritage)).toEqual(stable);
});

test("closing hours never trap a customer inside after an actual reload", async ({
  page,
  isMobile,
}) => {
  await seed(page, true);
  await page.goto(preview);
  await expect(canvas(page)).toHaveAttribute("data-scene", shop);
  await expect(output(page)).toContainText("19:45");
  const stable = await read(page, heritage);
  await wait(page).click();
  await expect(output(page)).toContainText("20:00");
  const closedClock = await read(page, [clockKey]);
  await page.reload();
  await expect(canvas(page)).toHaveAttribute("data-scene", shop);
  await expect(output(page)).toContainText("20:00");
  await tap(page, isMobile, shop);
  await expect(canvas(page)).toHaveAttribute("data-scene", exterior);
  await expect(sign(page)).toContainText(/đang đóng cửa|đã đóng cửa/i);
  await expect(sign(page)).toContainText("08:00");
  await tap(page, isMobile, exterior);
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: "Bạn có thể dạo phố Đông Thành" }),
  ).toBeVisible();
  await expect(canvas(page)).toHaveAttribute("data-scene", exterior);
  expect(await read(page, [clockKey])).toEqual(closedClock);
  expect(await read(page, heritage)).toEqual(stable);
});

for (const option of [
  { role: "retail", corrupt: false },
  { role: "hospitality", corrupt: true },
] as const) {
  test(`${option.corrupt ? "unreadable clock" : "retail worker access"} does not block the real door`, async ({
    page,
    isMobile,
  }) => {
    await seed(page, false, option);
    await page.goto(preview);
    await expect(canvas(page)).toHaveAttribute("data-scene", exterior);
    await expect(sign(page)).toContainText(
      option.corrupt ? "Chưa xác định giờ mở cửa" : "Cửa hàng đang đóng cửa",
    );
    const before = await read(page, [clockKey, ...heritage]);
    await tap(page, isMobile, exterior);
    await expect(canvas(page)).toHaveAttribute("data-scene", shop);
    expect(await read(page, [clockKey, ...heritage])).toEqual(before);
  });
}
