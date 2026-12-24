import {
  applyLogistics,
  claimLogisticsWage,
} from "../../apps/web/src/life-logistics-storage.ts";
import { expect, test, type Page } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { designMarketFloor } from "../../apps/web/src/market-floor-plan.ts";
import { worldById } from "../../packages/core/content.ts";
import type { Point } from "../../packages/core/world.ts";
import { clearWordCard } from "./helpers/life-object.ts";

const stage = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
const panel = (page: Page) =>
  page.getByRole("region", { name: "Thực hành logistics ở chợ" });
const floor = designMarketFloor(worldById.get("market")!);
const vendor = floor.entities.find((e) => e.id === "sun")!;
const lifeWallet = "lingotrip:life:wallet:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
async function tap(page: Page, mobile: boolean, to: Point, lift = 0) {
  const canvas = stage(page).locator("canvas");
  await expect(canvas).toBeAttached();
  await canvas.scrollIntoViewIfNeeded();
  await expect(canvas).toHaveAttribute("data-camera-zoom", /\d/);
  const box = (await canvas.boundingBox())!;
  const cam = await canvas.evaluate((el) => ({
    x: Number(el.dataset.cameraX),
    y: Number(el.dataset.cameraY),
    z: Number(el.dataset.cameraZoom),
  }));
  const p = layerProject(to);
  const at = {
    x: box.x + box.width / 2 + (p.x - cam.x) * cam.z,
    y: box.y + box.height / 2 + (p.y - cam.y - lift) * cam.z,
  };
  await clearWordCard(page, at);
  expect(
    await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.tagName,
      at,
    ),
  ).toBe("CANVAS");
  if (mobile) await page.touchscreen.tap(at.x, at.y);
  else await page.mouse.click(at.x, at.y);
}
async function seed(page: Page) {
  const data = new Map<string, string>();
  const scope = {
    destination: "china",
    world: "market",
    role: "logistics",
  } as const;
  const io = {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  };
  const locks = {
    request: async (_: string, callback: () => unknown) => callback(),
  } as Pick<LockManager, "request">;
  await applyLogistics(scope, { type: "accept", at: "sun" }, 1, io, locks);
  await applyLogistics(
    scope,
    { type: "label", at: "packing-station", choice: "daily-salt" },
    1,
    io,
    locks,
  );
  await applyLogistics(scope, { type: "handoff", at: "sun" }, 1, io, locks);
  expect(await claimLogisticsWage(scope, 1, io, locks)).toBe("paid");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(
    ({ saves, travelKey }) => {
      function restore(k: string, data: unknown) {
        if (!localStorage.getItem(k))
          localStorage.setItem(k, JSON.stringify(data));
      }
      restore("lingotrip:life:character:v1:china", {
        version: 1,
        revision: 1,
        character: {
          destination: "china",
          name: "An",
          role: "logistics",
          goal: "career",
          beginning: "settling",
          look: "traveler-male",
        },
      });
      restore("lingotrip:life:walk:v1:china", {
        version: 1,
        walk: { world: "market", position: { x: 7.55, y: 9.1 } },
      });
      for (const [key, value] of saves) {
        if (!localStorage.getItem(key)) localStorage.setItem(key, value);
      }
      restore(travelKey, "travel-intact");
      restore("lingotrip:life:clock:v1:china", {
        version: 1,
        destination: "china",
        clock: { version: 1, elapsedMinutes: 2 * 1440 + 11 * 60 + 45 },
      });
    },
    { saves: [...data], travelKey },
  );
  await page.goto("/?life=walk&destination=china&life-clock=preview");
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-scene",
    "market",
    { timeout: 20_000 },
  );
  return [...data.keys()];
}
const clockKey = "lingotrip:life:clock:v1:china";
const read = (page: Page, keys: string[]) =>
  page.evaluate((keys) => keys.map((key) => localStorage.getItem(key)), keys);

const appointment = (page: Page) =>
  page.getByRole("region", { name: "Hẹn gặp Tôn Mỹ", exact: true });
const action = (page: Page, name: string) =>
  appointment(page).getByRole("button", { name, exact: true });

const canvas = (page: Page) => stage(page).locator("canvas");
// These are observational hooks, not controls: position is a world x,y
// pair from the live NPC pose; badge is the projected x,y hit anchor.
// The real canvas receives every floor and character click/tap below.
const livePoint = "data-life-market-meeting-position";
const contactPoint = "data-life-market-meeting-badge";
const destination = { x: 7.7, y: 9 };
const approach = { x: 8.45, y: 9.25 };
const viewing = { x: 9.25, y: 9.85 };
const distance = (raw: string | null, target: Point) => {
  if (raw === null) return Infinity;
  const [x, y] = raw.split(",").map(Number);
  return Math.hypot(x - target.x, y - target.y);
};

async function move(page: Page, mobile: boolean, target: Point) {
  await tap(page, mobile, target);
  await expect
    .poll(async () =>
      distance(await stage(page).getAttribute("data-position"), target),
    )
    .toBeLessThan(0.22);
}

async function tapMeetingBadge(page: Page, mobile: boolean) {
  const view = canvas(page);
  await view.scrollIntoViewIfNeeded();
  await expect(view).toHaveAttribute(contactPoint, /,/);
  const bounds = (await view.boundingBox())!;
  const [px, py] = (await view.getAttribute(contactPoint))!
    .split(",")
    .map(Number);
  const camera = await view.evaluate((element) => ({
    x: Number(element.dataset.cameraX),
    y: Number(element.dataset.cameraY),
    zoom: Number(element.dataset.cameraZoom),
  }));
  const x = bounds.x + bounds.width / 2 + (px - camera.x) * camera.zoom;
  const y = bounds.y + bounds.height / 2 + (py - camera.y) * camera.zoom;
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

test("an agreed meeting starts only after Tôn Mỹ really walks to the meeting point", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(95_000);
  const earned = await seed(page);
  expect(earned).toContain(lifeWallet);
  // Clock is allowed to change exclusively through the two actual waits.
  const unchangedKeys = [...earned, travelKey];
  const before = await read(page, unchangedKeys);
  const clock = page.getByLabel("Thời gian trong game");
  const wait = page.getByRole("button", { name: "Chờ 15 phút", exact: true });
  const confirm = page.getByRole("button", {
    name: "Xác nhận chờ",
    exact: true,
  });
  const begin = action(page, "Bắt đầu trò chuyện");

  await expect(clock).toContainText(/Ngày 3.*11:45/);
  await tap(page, isMobile, vendor, 34);
  await action(page, "Nhận hẹn lúc 12:15").click();
  await expect(appointment(page)).toContainText("12:15");
  await expect(begin).toHaveCount(0);
  await panel(page).getByRole("button", { name: "Đóng", exact: true }).click();
  await move(page, isMobile, viewing);

  await wait.click();
  await confirm.click();
  await expect(clock).toContainText("12:00");
  await expect(begin).toHaveCount(0);
  const view = canvas(page);
  await view.scrollIntoViewIfNeeded();
  const track = await view.evaluateHandle((element, attr) => {
    const observed = new Set<string>();
    const collect = () => {
      const raw = element.getAttribute(attr);
      if (raw !== null) observed.add(raw);
    };
    collect();
    const observer = new MutationObserver(collect);
    observer.observe(element, { attributes: true, attributeFilter: [attr] });
    return { observed, observer };
  }, livePoint);

  await wait.click();
  await expect(clock).toContainText("12:15");
  await view.scrollIntoViewIfNeeded();
  await expect
    .poll(
      async () => distance(await view.getAttribute(livePoint), destination),
      {
        timeout: 20_000,
      },
    )
    .toBeLessThan(0.08);
  const seen = await track.evaluate(({ observed, observer }) => {
    observer.disconnect();
    return [...observed];
  });
  await track.dispose();
  expect(
    seen.filter(
      (point) =>
        distance(point, vendor) > 0.12 && distance(point, destination) > 0.13,
    ).length,
  ).toBeGreaterThanOrEqual(2);

  await move(page, isMobile, approach);
  await tapMeetingBadge(page, isMobile);
  await expect(begin).toBeVisible();
  await begin.click();
  await expect(appointment(page)).toContainText("Bạn đã gặp Tôn Mỹ.");
  await expect(appointment(page)).toContainText("我们在这儿休息一会儿吧。");
  await expect(begin).toHaveCount(0);
  expect(await read(page, unchangedKeys)).toEqual(before);
  const clockAtMeeting = await read(page, [clockKey]);

  await page.reload();
  await expect(clock).toContainText("12:15");
  await tapMeetingBadge(page, isMobile);
  await expect(appointment(page)).toContainText("Bạn đã gặp Tôn Mỹ.");
  await expect(begin).toHaveCount(0);
  expect(await read(page, [clockKey])).toEqual(clockAtMeeting);
  expect(await read(page, unchangedKeys)).toEqual(before);
  await panel(page).getByRole("button", { name: "Đóng", exact: true }).click();
  await move(page, isMobile, viewing);
  await wait.click();
  await expect(clock).toContainText("12:30");
  await expect
    .poll(
      () => view.getAttribute(livePoint).then((raw) => distance(raw, vendor)),
      { timeout: 18_000 },
    )
    .toBeLessThan(0.08);
  expect(await read(page, unchangedKeys)).toEqual(before);
});
