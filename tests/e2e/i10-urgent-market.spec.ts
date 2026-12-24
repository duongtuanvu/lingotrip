import { advanceLogisticsException } from "../../apps/web/src/life-logistics-exception.ts";
import {
  logisticsDestinationKey,
  writeLogisticsDestination,
} from "../../apps/web/src/life-logistics-destination-storage.ts";
import {
  deliveryLabel,
  logisticsDestinationTargets as targets,
} from "../../packages/core/life-logistics-destination.ts";
import { advanceLogisticsCareer } from "../../apps/web/src/life-logistics-career.ts";
import {
  applyLogistics,
  claimLogisticsWage,
} from "../../apps/web/src/life-logistics-storage.ts";
import { expect, test, type Page } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import type { Point } from "../../packages/core/world.ts";
import { clearWordCard } from "./helpers/life-object.ts";

const stage = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
const clockKey = "lingotrip:life:clock:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
async function tap(page: Page, mobile: boolean, to: Point | string) {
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
  const p =
    typeof to === "string"
      ? await (async () => {
          await expect(canvas).toHaveAttribute(to, /,/);
          const [x, y] = (await canvas.getAttribute(to))!
            .split(",")
            .map(Number);
          return { x, y };
        })()
      : layerProject(to);
  const at = {
    x: box.x + box.width / 2 + (p.x - cam.x) * cam.z,
    y: box.y + box.height / 2 + (p.y - cam.y) * cam.z,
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
async function openBadge(page: Page, mobile: boolean, badge: string) {
  await tap(page, mobile, badge);
  // On a phone the regular work panel opens over the offer. Close it first.
  if (mobile)
    await page
      .locator(".life-action-dock")
      .getByRole("button", { name: "Đóng", exact: true })
      .click();
}
async function walk(page: Page, mobile: boolean, points: Point[]) {
  for (const p of points) {
    await tap(page, mobile, p);
    await expect
      .poll(
        async () => {
          const [x, y] = (await stage(page).getAttribute("data-position"))!
            .split(",")
            .map(Number);
          return Math.hypot(x - p.x, y - p.y);
        },
        { timeout: 12000 },
      )
      .toBeLessThan(0.24);
  }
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
  expect(
    await advanceLogisticsCareer(scope, "sun", "accept", undefined, io, locks),
  ).toBe("saved");
  expect(
    await advanceLogisticsCareer(
      scope,
      "market-scale",
      "confirm",
      "order",
      io,
      locks,
    ),
  ).toBe("saved");
  expect(
    await advanceLogisticsCareer(scope, "sun", "finish", undefined, io, locks),
  ).toBe("saved");

  expect(
    await advanceLogisticsException(
      scope,
      "sun",
      "accept",
      undefined,
      io,
      locks,
    ),
  ).toBe("saved");
  expect(
    await advanceLogisticsException(
      scope,
      "packing-station",
      "hold",
      "weight",
      io,
      locks,
    ),
  ).toBe("saved");
  expect(
    await advanceLogisticsException(
      scope,
      "market-scale",
      "check",
      "500",
      io,
      locks,
    ),
  ).toBe("saved");
  expect(
    await advanceLogisticsException(
      scope,
      "sun",
      "approve",
      undefined,
      io,
      locks,
    ),
  ).toBe("saved");

  for (const action of [
    { type: "receive", at: targets.manager },
    { type: "verify", at: targets.bench, choice: deliveryLabel.correct },
    { type: "stage", at: targets.cart, position: targets.cartApproach },
    { type: "confirm", at: targets.manager },
  ] as const)
    expect(
      (await writeLogisticsDestination(scope, 1, action, io, locks)).state,
    ).toBe("saved");
  expect(JSON.parse(data.get(logisticsDestinationKey)!).stage).toBe(
    "confirmed",
  );

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(
    ({ saves, travelKey, clockKey }) => {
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
      restore(clockKey, {
        version: 1,
        destination: "china",
        clock: { version: 1, elapsedMinutes: 2 * 1440 + 8 * 60 },
      });
    },
    { saves: [...data], travelKey, clockKey },
  );
  await page.goto("/?life=walk&destination=china");
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-scene",
    "market",
    { timeout: 20_000 },
  );
  return [...data.keys(), clockKey, travelKey];
}
const path = [
  { x: 9.25, y: 9.85 },
  { x: 11.85, y: 10.65 },
  { x: 14.85, y: 10.0 },
];

const sunBadge = "data-life-market-urgent-sun-badge";
const packingBadge = "data-life-market-urgent-packing-badge";
const tag = "data-life-market-urgent-tag";

test("an authentic prior dispatch enables the physically checked second package, without pay or a new dispatch", async ({
  page,
  isMobile,
}, info) => {
  test.setTimeout(105_000);
  const keys = await seed(page);
  const stored = () =>
    page.evaluate((keys) => keys.map((key) => localStorage.getItem(key)), keys);
  const view = stage(page).locator("canvas");
  await expect(view).not.toHaveAttribute(tag, /.+/);
  const baseline = await stored();
  await page.goto("/?life=walk&destination=china&life-clock=preview");
  await expect(view).toHaveAttribute("data-scene", "market");
  await expect(page.getByLabel("Thời gian trong game")).toContainText(
    /Ngày 3.*08:00/,
  );
  const panel = page.getByRole("region", {
    name: "Kiện hàng gấp ở chợ",
    exact: true,
  });
  const button = (name: string | RegExp) =>
    panel.getByRole("button", { name, exact: typeof name === "string" });
  const close = () => button("Quay lại chợ").click();

  await openBadge(page, isMobile, sunBadge);
  await button("Nhận đơn gấp").click();
  await expect(view).toHaveAttribute(tag, /active|ready/);
  if (await panel.isVisible()) await close();
  await walk(page, isMobile, path);
  await openBadge(page, isMobile, packingBadge);
  await button("Kiểm tra kiện hàng").click();
  await expect(panel).toContainText("这个包裹要贴蓝色标签，不要贴黄色标签。");
  await panel.screenshot({
    path: info.outputPath("market-urgent-reading.png"),
    scale: "css",
  });
  await button("Dán nhãn màu vàng lên một kiện hàng.").click();
  await expect(panel.getByRole("status")).toContainText("蓝色");
  await expect(button("Bàn giao kiện thứ hai")).toHaveCount(0);
  await expect(view).toHaveAttribute(tag, /active|ready/);
  await button("Dán nhãn màu xanh dương lên một kiện hàng.").click();
  await expect(view).toHaveAttribute(tag, "ready");
  expect(await stored()).toEqual(baseline);
  await view.screenshot({
    path: info.outputPath("market-urgent-package.png"),
    scale: "css",
  });
  await page.reload();
  await expect(view).toHaveAttribute("data-scene", "market");
  await expect(view).toHaveAttribute(tag, "ready");

  await walk(page, isMobile, [...path].reverse());
  await openBadge(page, isMobile, sunBadge);
  await button("Bàn giao kiện thứ hai").click();
  await expect(panel).toContainText(/đã bàn giao|Tôn Mỹ đã nhận/i);
  await expect(button("Bàn giao kiện thứ hai")).toHaveCount(0);
  await expect(view).not.toHaveAttribute(tag, /.+/);
  expect(await stored()).toEqual(baseline);
});

test("declining the optional offer never spawns a second parcel and stays declined after reload", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(60_000);
  const protectedKeys = await seed(page);
  const before = await page.evaluate(
    (keys) => keys.map((key) => localStorage.getItem(key)),
    protectedKeys,
  );
  await page.goto("/?life=walk&destination=china&life-clock=preview");
  const view = stage(page).locator("canvas");
  const panel = page.getByRole("region", {
    name: "Kiện hàng gấp ở chợ",
    exact: true,
  });
  await openBadge(page, isMobile, sunBadge);
  await panel
    .getByRole("button", { name: "Không nhận việc", exact: true })
    .click();
  await expect(panel.getByRole("status")).toContainText(
    "Bạn không nhận việc lần này",
  );
  await expect(view).not.toHaveAttribute(tag, /.+/);
  await page.reload();
  await openBadge(page, isMobile, sunBadge);
  await expect(panel.getByRole("status")).toContainText(
    "Bạn không nhận việc lần này",
  );
  await expect(
    panel.getByRole("button", { name: "Nhận đơn gấp", exact: true }),
  ).toHaveCount(0);
  expect(
    await page.evaluate(
      (keys) => keys.map((key) => localStorage.getItem(key)),
      protectedKeys,
    ),
  ).toEqual(before);
});
