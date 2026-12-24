import { expect, test, type Page } from "@playwright/test";
import { convenienceInterior } from "../../apps/web/src/convenience-interior.ts";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { worldById } from "../../packages/core/content.ts";
import { retailTargets } from "../../packages/core/life-retail.ts";
import type { Point } from "../../packages/core/world.ts";
import { clearWordCard } from "./helpers/life-object.ts";

const shop = convenienceInterior(worldById.get("convenience")!);
const spot = (id: string) => shop.entities.find((e) => e.id === id)!;
const stage = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
const panel = (page: Page) =>
  page.getByRole("region", { name: "Ca làm tại cửa hàng tiện lợi" });
const personalKey = "lingotrip:life:wallet:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const careerKey = "lingotrip:life:career:retail:v1:china";
async function tap(page: Page, mobile: boolean, p: Point, raise = 0) {
  const canvas = stage(page).locator("canvas");
  await canvas.scrollIntoViewIfNeeded();
  await expect(canvas).toHaveAttribute("data-camera-zoom", /\d/);
  const b = (await canvas.boundingBox())!;
  const cam = await canvas.evaluate((el) => ({
    x: Number(el.dataset.cameraX),
    y: Number(el.dataset.cameraY),
    z: Number(el.dataset.cameraZoom),
  }));
  const projected = layerProject(p);
  const x = b.x + b.width / 2 + (projected.x - cam.x) * cam.z;
  const y = b.y + b.height / 2 + (projected.y - raise - cam.y) * cam.z;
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
async function walk(page: Page, mobile: boolean, points: readonly Point[]) {
  for (const point of points) {
    await tap(page, mobile, point);
    await expect
      .poll(
        async () => {
          const [x, y] = (await stage(page).getAttribute("data-position"))!
            .split(",")
            .map(Number);
          return Math.hypot(x - point.x, y - point.y);
        },
        { timeout: 9000 },
      )
      .toBeLessThan(0.24);
  }
}

const shiftKey = "lingotrip:life:career:retail:v1:substitute:china";
const clockKey = "lingotrip:life:clock:v1:china";

const refusalKey = "lingotrip:life:career:retail:v1:refusal:china";

test("a fresh retail employee earns the regular handoff, gets consent for one customer and respects the second refusal", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(220_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(
    (records) => {
      for (const [key, value] of Object.entries(records))
        if (localStorage.getItem(key) === null)
          localStorage.setItem(key, JSON.stringify(value));
    },
    {
      "lingotrip:life:character:v1:china": {
        version: 1,
        revision: 1,
        character: {
          destination: "china",
          name: "An",
          role: "retail",
          goal: "career",
          beginning: "settling",
          look: "traveler-male",
        },
      },
      "lingotrip:life:walk:v1:china": {
        version: 1,
        walk: { world: "convenience", position: { x: 9.9, y: 7.45 } },
      },
      [clockKey]: {
        version: 1,
        destination: "china",
        clock: { version: 1, elapsedMinutes: 480 },
      },
      [travelKey]: "do not alter Travel",
    },
  );
  await page.goto("/?life=walk&destination=china");
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-scene",
    "convenience",
    { timeout: 15000 },
  );
  const stored = (keys: string[]) =>
    page.evaluate((keys) => keys.map((key) => localStorage.getItem(key)), keys);
  const preserve = [clockKey, personalKey, travelKey];
  const baseline = await stored(preserve);
  const title = "Tiếp khách khi hết sữa";
  const refusal = page.getByRole("region", { name: title, exact: true });
  const close = () =>
    refusal.getByRole("button", { name: "Đóng bài thực hành" }).click();
  const manager = () => tap(page, isMobile, spot(retailTargets.manager), 34);
  const counter = () => tap(page, isMobile, spot(retailTargets.counter), 35);
  const save = (stage: string) =>
    expect
      .poll(async () => JSON.parse((await stored([refusalKey]))[0] ?? "null"))
      .toEqual({
        version: 1,
        caseId: "substitute-refusal-v1",
        day: 1,
        stage,
      });

  const retailWork = panel(page);
  const substitute = retailWork.getByRole("region", {
    name: "Đề nghị đổi đồ uống",
  });
  const closeWork = () =>
    retailWork.getByRole("button", { name: "Đóng ca cửa hàng" }).click();
  const shelf = () => tap(page, isMobile, spot(retailTargets.shelf), 30);
  const fromTill = [
    { x: 5.45, y: 6.65 },
    { x: 5.45, y: 4.25 },
    { x: 5.45, y: 2.3 },
  ];
  const toTill = [
    { x: 5.45, y: 4.25 },
    { x: 5.45, y: 6.65 },
    { x: 7.8, y: 7.5 },
  ];
  const check = (key: string, value: object) =>
    expect
      .poll(async () => JSON.parse((await stored([key]))[0] ?? "null"))
      .toEqual(value);
  expect(await stored([careerKey, shiftKey, refusalKey])).toEqual([
    null,
    null,
    null,
  ]);

  await manager();
  await retailWork
    .getByRole("button", { name: "Nhận yêu cầu của khách", exact: true })
    .click();
  await closeWork();
  await walk(page, isMobile, [{ x: 7.8, y: 7.5 }, ...fromTill]);
  await shelf();
  await expect(retailWork).toContainText("我想要两瓶水。");
  await retailWork
    .getByRole("button", { name: "Chuẩn bị 2 chai nước", exact: true })
    .click();
  await closeWork();
  await walk(page, isMobile, toTill);
  await counter();
  await retailWork
    .getByRole("button", { name: "Bàn giao 2 chai nước tại quầy", exact: true })
    .click();
  await check(careerKey, { version: 1, day: 1, stage: "handed-over" });
  const regular = await stored([careerKey]);
  await closeWork();
  await manager();
  await substitute
    .getByRole("button", { name: "Nhận yêu cầu đổi đồ uống", exact: true })
    .click();
  await closeWork();
  await walk(page, isMobile, [{ x: 7.8, y: 7.5 }, ...fromTill]);
  await shelf();
  await substitute
    .getByRole("button", { name: "Kiểm tra sữa trên kệ", exact: true })
    .click();
  await closeWork();
  await walk(page, isMobile, toTill);
  await counter();
  await substitute.getByRole("button", { name: /换成两瓶水/ }).click();
  await expect(substitute).toContainText("好的，那就拿两瓶水吧。");
  await closeWork();
  await page.reload();
  await walk(page, isMobile, fromTill);
  await shelf();
  await substitute
    .getByRole("button", {
      name: "Chuẩn bị hai chai nước thay thế",
      exact: true,
    })
    .click();
  await closeWork();
  await walk(page, isMobile, toTill);
  await counter();
  await substitute
    .getByRole("button", {
      name: "Bàn giao hai chai nước thay thế",
      exact: true,
    })
    .click();
  await check(shiftKey, {
    version: 1,
    qualifiedDay: 1,
    startedDay: 1,
    stage: "handed-over",
  });
  const acceptedSubstitute = await stored([shiftKey]);
  expect(await stored([careerKey])).toEqual(regular);
  expect(await stored([refusalKey])).toEqual([null]);
  await closeWork();
  await manager();
  await expect(panel(page)).toContainText(
    "Khách đã nhận hai chai nước thay cho sữa.",
  );
  await page.getByRole("button", { name: title, exact: true }).click();
  await expect(refusal).toContainText("您好，我想买两瓶牛奶。");
  await refusal
    .getByRole("button", { name: "Nhận yêu cầu của khách mới" })
    .click();
  await save("requested");
  await close();

  await walk(page, isMobile, [
    { x: 7.8, y: 7.5 },
    { x: 5.45, y: 6.65 },
    { x: 5.45, y: 4.25 },
    { x: 5.45, y: 2.3 },
  ]);
  await tap(page, isMobile, spot(retailTargets.shelf), 30);
  await refusal
    .getByRole("button", { name: "Kiểm tra kệ sữa và kệ nước" })
    .click();
  await save("stock-checked");
  await close();

  await walk(page, isMobile, [
    { x: 5.45, y: 4.25 },
    { x: 5.45, y: 6.65 },
    { x: 7.8, y: 7.5 },
  ]);
  await counter();
  await refusal
    .getByRole("button", { name: "Đề nghị khách đổi sang một chai nước" })
    .click();
  await expect(refusal.getByRole("status")).toContainText(
    "Bạn cần nhắc đến hai chai nước",
  );
  await save("stock-checked");
  await refusal.getByRole("button", { name: /您要不要换成两瓶水/ }).click();
  await expect(refusal).toContainText("谢谢，不用了。我今天只想买牛奶。");
  await save("declined");

  await page.reload();
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-scene",
    "convenience",
  );
  await counter();
  await expect(refusal).toContainText("Khách không muốn đổi hàng.");
  for (const name of [
    "Đóng gói hai chai nước cho khách",
    "Thu tiền hai chai nước",
  ]) {
    await refusal.getByRole("button", { name, exact: true }).click();
    await expect(refusal.getByRole("status")).toContainText(
      "không đóng hàng hoặc thu tiền",
    );
    await save("declined");
    expect(await stored(preserve)).toEqual(baseline);
  }
  await refusal
    .getByRole("button", { name: /这两瓶水不算在您的订单里，您不用付钱/ })
    .click();
  const complete =
    "Bạn đã xác nhận khách không mua hàng. Không có khoản thanh toán.";
  await expect(refusal).toContainText(complete);
  await save("closed-no-sale");
  await page.reload();
  await counter();
  await expect(refusal).toContainText(complete);
  for (const name of [
    "Nhận yêu cầu của khách mới",
    "Đóng gói hai chai nước cho khách",
    "Thu tiền hai chai nước",
  ])
    await expect(
      refusal.getByRole("button", { name, exact: true }),
    ).toHaveCount(0);
  await save("closed-no-sale");
  expect(await stored([careerKey])).toEqual(regular);
  expect(await stored([shiftKey])).toEqual(acceptedSubstitute);
  expect(await stored(preserve)).toEqual(baseline);
});
