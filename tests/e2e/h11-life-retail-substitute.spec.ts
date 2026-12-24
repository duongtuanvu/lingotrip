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

test("the employee checks the empty shelf, obtains consent, and hands off two bottles only once", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(110000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(
    ({ careerKey, clockKey, travelKey }) => {
      const seed = (key: string, value: unknown) => {
        if (localStorage.getItem(key) === null)
          localStorage.setItem(key, JSON.stringify(value));
      };
      seed("lingotrip:life:character:v1:china", {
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
      });
      seed("lingotrip:life:walk:v1:china", {
        version: 1,
        walk: { world: "convenience", position: { x: 9.9, y: 7.45 } },
      });
      seed(careerKey, { version: 1, day: 1, stage: "handed-over" });
      seed(clockKey, {
        version: 1,
        destination: "china",
        clock: { version: 1, elapsedMinutes: 1440 + 480 },
      });
      seed(travelKey, "do not alter Travel");
    },
    { careerKey, clockKey, travelKey },
  );
  const view = stage(page).locator("canvas");
  const close = () =>
    panel(page).getByRole("button", { name: "Đóng ca cửa hàng" }).click();
  const section = panel(page).getByRole("region", {
    name: "Đề nghị đổi đồ uống",
  });
  const shelf = () => tap(page, isMobile, spot(retailTargets.shelf), 30);
  const counter = () => tap(page, isMobile, spot(retailTargets.counter), 35);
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
  const stores = () =>
    page.evaluate(
      (keys) => keys.map((key) => localStorage.getItem(key)),
      [careerKey, clockKey, personalKey, travelKey],
    );
  await page.goto("/?life=walk&destination=china");
  await expect(view).toHaveAttribute("data-scene", "convenience", {
    timeout: 15000,
  });
  const unchanged = await stores();
  await tap(page, isMobile, spot(retailTargets.manager), 34);
  await section
    .getByRole("button", { name: "Nhận yêu cầu đổi đồ uống", exact: true })
    .click();
  await close();
  await walk(page, isMobile, [{ x: 7.8, y: 7.5 }, ...fromTill]);
  await shelf();
  await section
    .getByRole("button", { name: "Kiểm tra sữa trên kệ", exact: true })
    .click();
  await expect(
    section.getByRole("button", {
      name: "Chuẩn bị hai chai nước thay thế",
      exact: true,
    }),
  ).toHaveCount(0);
  await close();
  await walk(page, isMobile, toTill);
  await counter();
  const state = () => page.evaluate((k) => localStorage.getItem(k), shiftKey);
  const beforeChoice = await state();
  await section.getByRole("button", { name: /牛奶还有/ }).click();
  await expect(section.getByRole("status")).toContainText("Kệ đã hết sữa.");
  expect(await state()).toBe(beforeChoice);
  await section.getByRole("button", { name: /换成一瓶水/ }).click();
  await expect(section.getByRole("status")).toContainText(
    "Khách cần hai chai.",
  );
  expect(await state()).toBe(beforeChoice);
  await section.getByRole("button", { name: /换成两瓶水/ }).click();
  await expect(section).toContainText("好的，那就拿两瓶水吧。");
  await page.reload();
  await expect(view).toHaveAttribute("data-scene", "convenience", {
    timeout: 15000,
  });
  await walk(page, isMobile, fromTill);
  await shelf();
  await section
    .getByRole("button", {
      name: "Chuẩn bị hai chai nước thay thế",
      exact: true,
    })
    .click();
  await close();
  await walk(page, isMobile, toTill);
  await counter();
  const handoff = section.getByRole("button", {
    name: "Bàn giao hai chai nước thay thế",
    exact: true,
  });
  await handoff.click();
  await expect(section).toContainText(
    "Khách đã nhận hai chai nước thay cho sữa.",
  );
  await expect(handoff).toHaveCount(0);
  const final = await state();
  expect(final).not.toBe(beforeChoice);
  await close();
  await counter();
  await expect(section).toBeVisible();
  await expect(handoff).toHaveCount(0);
  expect(await state()).toBe(final);
  expect(await stores()).toEqual(unchanged);
});
