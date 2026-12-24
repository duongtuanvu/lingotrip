import {
  advanceLogisticsException,
  exceptionKey,
} from "../../apps/web/src/life-logistics-exception.ts";
import { logisticsDestinationKey } from "../../apps/web/src/life-logistics-destination-storage.ts";
import { logisticsDestinationTargets as targets } from "../../packages/core/life-logistics-destination.ts";
import { advanceLogisticsCareer } from "../../apps/web/src/life-logistics-career.ts";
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
const packing = floor.entities.find((e) => e.id === "packing-station")!;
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

  await page.emulateMedia({ reducedMotion: "reduce" });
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
    },
    { saves: [...data], travelKey },
  );
  await page.goto("/?life=walk&destination=china");
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-scene",
    "market",
    { timeout: 20_000 },
  );
}
const path = [
  { x: 9.25, y: 9.85 },
  { x: 11.85, y: 10.65 },
  { x: 14.85, y: 10.0 },
];

test("the logistics journal follows the actual recipient check, staging cart and manager; pickup pending is not delivery", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(110_000);
  await seed(page);
  const journal = page.getByRole("region", { name: "Nhật ký nghề Life" });
  const reveal = () =>
    journal.getByText("Nhật ký nghề", { exact: true }).click();
  const name = "Đối chiếu địa chỉ nhận hàng";
  const task = page.getByRole("region", { name, exact: true });
  const enter = panel(page).getByRole("button", { name, exact: true });
  const stageContext = page.getByRole("button", {
    name: "Đặt hàng ở xe chờ",
    exact: true,
  });
  const action = (name: string | RegExp) =>
    task.getByRole("button", { name, exact: typeof name === "string" });
  const close = () => action("Đóng phiếu giao hàng").click();
  const stored = (keys: string[]) =>
    page.evaluate((keys) => keys.map((key) => localStorage.getItem(key)), keys);
  const protectedKeys = [lifeWallet, travelKey, exceptionKey];
  const baseline = await stored(protectedKeys);
  const expectStatus = (copy: string) =>
    expect(journal.getByText(copy, { exact: true })).toBeVisible();
  const doneCopy =
    "Tôn Mỹ đã xác nhận địa chỉ. Gói đang chờ bàn giao cho người vận chuyển, chưa giao đến người nhận.";

  await reveal();
  await expect(journal.getByText(name, { exact: true })).toBeVisible();
  await expectStatus("Có thể bắt đầu");
  await expectStatus(
    "Gặp Tôn Mỹ tại chợ Bắc Kinh để nhận phiếu đối chiếu địa chỉ.",
  );
  expect(await stored([logisticsDestinationKey])).toEqual([null]);

  await tap(page, isMobile, vendor, 34);
  await enter.click();
  await action("Nhận phiếu đối chiếu địa chỉ").click();
  await expect(task).toContainText("bàn đóng gói");
  await close();
  await expectStatus("Đang thực hiện");
  await expectStatus(
    "Đến bàn đóng gói để đối chiếu tên người nhận, địa điểm, tầng và số quầy trên nhãn.",
  );

  await walk(page, isMobile, path);
  await tap(page, isMobile, packing, 19);
  await enter.click();
  await expect(task).toContainText("东四社区服务站一楼二号窗口");
  await action(
    /Chu Mẫn tại quầy số 2, tầng 1 của Trạm dịch vụ cộng đồng Đông Tứ/,
  ).click();
  await expect(task).toContainText("Nhãn đã khớp");
  await close();
  await expectStatus(
    "Đến xe hàng ở phía đông nam của chợ để đặt gói vào khu chờ.",
  );
  await expect(stageContext).toHaveCount(0);

  await walk(page, isMobile, [{ x: 18.9, y: 13.8 }, targets.cartApproach]);
  await stageContext.click();
  await action("Đặt gói lên xe hàng").click();
  await expect(task).toContainText("Gói đã ở trên xe");
  await close();
  await expectStatus("Đang thực hiện");
  await expectStatus("Bạn đã đặt gói lên xe hàng. Gói chưa được gửi đi.");
  await expectStatus("Quay lại gặp Tôn Mỹ để xác nhận địa chỉ trên nhãn.");

  await walk(page, isMobile, [
    { x: 19, y: 13.6 },
    { x: 18.4, y: 11.2 },
    ...path.slice().reverse(),
  ]);
  await tap(page, isMobile, vendor, 34);
  await enter.click();
  await action("Xác nhận địa chỉ với Tôn Mỹ").click();
  await expect(task).toContainText("chưa giao đến người nhận");
  await close();
  await expectStatus("Đã hoàn thành");
  await expectStatus(doneCopy);
  const completed = await stored([logisticsDestinationKey]);

  await page.reload();
  await reveal();
  await expectStatus("Đã hoàn thành");
  await expectStatus(doneCopy);
  expect(await stored([logisticsDestinationKey])).toEqual(completed);
  expect(await stored(protectedKeys)).toEqual(baseline);
});
