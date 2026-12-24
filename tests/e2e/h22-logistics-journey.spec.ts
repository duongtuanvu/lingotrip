import { exceptionKey } from "../../apps/web/src/life-logistics-exception.ts";
import { logisticsDestinationKey } from "../../apps/web/src/life-logistics-destination-storage.ts";
import { logisticsDestinationTargets as targets } from "../../packages/core/life-logistics-destination.ts";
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
const key = "lingotrip:life:career:logistics:v2:china";
const lifeWallet = "lingotrip:life:wallet:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
async function tap(page: Page, mobile: boolean, to: Point, lift = 0) {
  const canvas = stage(page).locator("canvas");
  await expect(canvas).toHaveAttribute("data-camera-zoom", /\d/);
  await canvas.scrollIntoViewIfNeeded();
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
async function seed(page: Page, off = false, role = "logistics", day = 1) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(
    ({ off, role, travelKey, day }) => {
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
          role,
          goal: "career",
          beginning: "settling",
          look: "traveler-male",
        },
      });
      restore("lingotrip:life:walk:v1:china", {
        version: 1,
        walk: { world: "market", position: { x: 7.55, y: 9.1 } },
      });
      if (off || day !== 1)
        restore("lingotrip:life:clock:v1:china", {
          version: 1,
          destination: "china",
          clock: {
            version: 1,
            elapsedMinutes: (day - 1) * 1440 + (off ? 720 : 480),
          },
        });
      restore(travelKey, "travel-intact");
    },
    { off, role, travelKey, day },
  );
  await page.goto("/?life=walk&destination=china");
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-scene",
    "market",
  );
}
const path = [
  { x: 9.25, y: 9.85 },
  { x: 11.85, y: 10.65 },
  { x: 14.85, y: 10.0 },
];

test("Day 1 logistics completes paid market work, discrepancy approval, and dispatch without seeded progress", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(240_000);
  await seed(page);
  expect(
    await page.evaluate(
      (keys) => keys.map((key) => localStorage.getItem(key)),
      [key, lifeWallet, exceptionKey, logisticsDestinationKey],
    ),
  ).toEqual([null, null, null, null]);
  await test.step("Paid shift and H05 appointment", async () => {
    const p = panel(page);
    const canvas = stage(page).locator("canvas");
    await expect(canvas).not.toHaveAttribute(
      "data-life-logistics-parcel",
      "salt",
    );
    await tap(page, isMobile, vendor, 34);
    await expect(
      p.getByRole("button", { name: "Nhận nhiệm vụ kiểm tra phiếu hàng" }),
    ).toHaveCount(0);
    await p.getByRole("button", { name: "Nhận yêu cầu đóng gói" }).click();
    await expect(p).toContainText("Bạn hãy tới bàn đóng gói");
    await p.getByRole("button", { name: "Đóng" }).click();
    await walk(page, isMobile, path);
    await tap(page, isMobile, packing, 19);
    await expect(p).toBeVisible();
    await p.getByRole("button", { name: "白糖", exact: true }).click();
    await expect(p).toContainText("白糖 là đường trắng");
    await expect(canvas).not.toHaveAttribute(
      "data-life-logistics-parcel",
      "salt",
    );
    expect(
      await page.evaluate(
        (k) => JSON.parse(localStorage.getItem(k)!).phase,
        key,
      ),
    ).toBe("accepted");
    await p.getByRole("button", { name: "盐", exact: true }).click();
    await expect(p).toContainText("Bạn đã đóng gói một túi muối");
    await expect(canvas).toHaveAttribute("data-life-logistics-parcel", "salt");

    await page.reload();
    await expect(stage(page).locator("canvas")).toHaveAttribute(
      "data-scene",
      "market",
    );
    await expect(canvas).toHaveAttribute("data-life-logistics-parcel", "salt");
    await walk(page, isMobile, [...path].reverse());
    await tap(page, isMobile, vendor, 34);
    await p
      .getByRole("button", { name: "Bàn giao một túi muối cho Tôn Mỹ" })
      .click();
    await expect(p).toContainText("Bạn đã bàn giao xong");
    await expect(canvas).not.toHaveAttribute(
      "data-life-logistics-parcel",
      "salt",
    );
    expect(
      await page.evaluate(
        (k) => JSON.parse(localStorage.getItem(k)!).phase,
        key,
      ),
    ).toBe("handed-off");
    await p.getByRole("button", { name: "Đóng" }).click();
    await tap(page, isMobile, vendor, 34);
    await expect(
      p.getByRole("button", { name: /Bàn giao|Nhận yêu cầu/ }),
    ).toHaveCount(0);
    expect(
      await page.evaluate(
        (keys) => keys.map((k) => localStorage.getItem(k)),
        [lifeWallet, travelKey],
      ),
    ).toEqual([null, '"travel-intact"']);
    const pay = { name: "Nhận 6 CNY tiền công ca ngày 1" };
    await expect(p.getByRole("button", pay)).toBeVisible();
    await page.reload();
    await expect(canvas).toHaveAttribute("data-scene", "market");
    await tap(page, isMobile, vendor, 34);
    await p.getByRole("button", pay).click();
    await expect(p.getByRole("status")).toContainText(
      "Ví Life đã ghi nhận 6 CNY",
    );
    await expect(p.getByRole("button", pay)).toHaveCount(0);
    expect(
      await page.evaluate((k) => {
        const { inventory } = JSON.parse(localStorage.getItem(k)!);
        return [inventory.fen, inventory.applied];
      }, lifeWallet),
    ).toEqual([600, ["life-wage-logistics-day-1"]]);
    const offer = p.getByRole("button", {
      name: "Nhận nhiệm vụ kiểm tra phiếu hàng",
    });
    await offer.click();
    await expect(p).toContainText("Bạn hãy tới cân của chợ");
    await p.getByRole("button", { name: "Đóng", exact: true }).click();
    await walk(page, isMobile, path);
    await tap(
      page,
      isMobile,
      floor.entities.find((e) => e.id === "market-scale")!,
      19,
    );
    await expect(p).toContainText("请核对货物名称和重量。");
    await p.getByRole("button", { name: /đếm số túi hàng/ }).click();
    await expect(p.getByRole("status")).toContainText(
      "核对 nghĩa là đối chiếu",
    );
    await p
      .getByRole("button", {
        name: "Bạn hãy đối chiếu tên hàng và khối lượng.",
      })
      .click();
    await expect(p).toContainText("Bạn đã đối chiếu tên hàng và khối lượng.");
    await page.reload();
    await expect(canvas).toHaveAttribute("data-scene", "market");
    await walk(page, isMobile, [path[1], path[0]]);
    await tap(page, isMobile, vendor, 34);
    await p
      .getByRole("button", { name: "Báo kết quả kiểm tra cho Tôn Mỹ" })
      .click();
    await expect(p).toContainText(
      "bạn có thể phụ trách bước kiểm tra phiếu hàng",
    );
    await page.reload();
    await expect(canvas).toHaveAttribute("data-scene", "market");
    await tap(page, isMobile, vendor, 34);
    await expect(p).toContainText(
      "bạn có thể phụ trách bước kiểm tra phiếu hàng",
    );
    await expect(offer).toHaveCount(0);
    expect(
      await page.evaluate(
        (k) => JSON.parse(localStorage.getItem(k)!).inventory.fen,
        lifeWallet,
      ),
    ).toBe(600);
    await panel(page)
      .getByRole("button", { name: "Đóng", exact: true })
      .click();
  });
  await test.step("H08 hold, reweigh and approval", async () => {
    const task = page.getByRole("region", { name: "Xử lý phiếu giao bị lệch" });
    const close = panel(page).getByRole("button", {
      name: "Đóng",
      exact: true,
    });
    const exact = (name: string) =>
      task.getByRole("button", { name, exact: true });
    const walletBefore = await page.evaluate(
      (key) => localStorage.getItem(key),
      lifeWallet,
    );
    await tap(page, isMobile, vendor, 34);
    await exact("Nhận phiếu cần kiểm tra").click();
    await expect(task).toContainText("bàn đóng gói");
    await close.click();
    await walk(page, isMobile, path);
    await tap(page, isMobile, packing, 19);
    await task.getByRole("button", { name: /可以发货了/ }).click();
    await expect(task.getByRole("status")).toContainText("Chưa được gửi hàng");
    await task.getByRole("button", { name: /请把白糖换成盐/ }).click();
    await expect(task.getByRole("status")).toContainText(
      "không phải đổi loại hàng",
    );
    await task.getByRole("button", { name: /请把这袋白糖补到五百克/ }).click();
    await expect(task).toContainText("Phiếu giao đang tạm giữ");
    await close.click();
    await walk(page, isMobile, [path[2]]);
    const scale = floor.entities.find((e) => e.id === "market-scale")!;
    await tap(page, isMobile, scale, 19);
    await exact("Ghi 250 g").click();
    await expect(task.getByRole("status")).toContainText(
      "phiếu giao yêu cầu 500 g",
    );
    await exact("Ghi 500 g").click();
    await expect(task).toContainText("Phiếu vẫn chờ Tôn Mỹ duyệt");
    await page.reload();
    await expect(stage(page).locator("canvas")).toHaveAttribute(
      "data-scene",
      "market",
      { timeout: 20_000 },
    );
    await walk(page, isMobile, [path[1], path[0]]);
    await tap(page, isMobile, vendor, 34);
    await exact("Báo Tôn Mỹ: túi đường đã đủ 500 g").click();
    await expect(task).toContainText("Tôn Mỹ đã duyệt phiếu giao số 17");
    await expect(exact("Báo Tôn Mỹ: túi đường đã đủ 500 g")).toHaveCount(0);
    expect(
      await page.evaluate((key) => localStorage.getItem(key), lifeWallet),
    ).toEqual(walletBefore);
    await panel(page)
      .getByRole("button", { name: "Đóng", exact: true })
      .click();
  });
  await test.step("H16 address, physical cart and confirmation", async () => {
    const panelName = "Đối chiếu địa chỉ nhận hàng";
    const task = page.getByRole("region", { name: panelName });
    const enter = panel(page).getByRole("button", {
      name: panelName,
      exact: true,
    });
    const stageContext = page.getByRole("button", {
      name: "Đặt hàng ở xe chờ",
      exact: true,
    });
    const action = (name: string | RegExp) =>
      task.getByRole("button", { name, exact: typeof name === "string" });
    const close = () => action("Đóng phiếu giao hàng").click();
    const ticket = () =>
      page.evaluate(
        (key) => localStorage.getItem(key),
        logisticsDestinationKey,
      );
    const protectedStores = () =>
      page.evaluate(
        (keys) => keys.map((key) => localStorage.getItem(key)),
        [lifeWallet, travelKey, exceptionKey],
      );
    const original = await protectedStores();

    await expect(stageContext).toHaveCount(0);
    await tap(page, isMobile, vendor, 34);
    await expect(panel(page)).toContainText("Tôn Mỹ đã duyệt phiếu giao số 17");
    await enter.click();
    await action("Nhận phiếu đối chiếu địa chỉ").click();
    await expect(task).toContainText("bàn đóng gói");
    await close();
    await walk(page, isMobile, path);
    await tap(page, isMobile, packing, 19);
    await expect(panel(page)).toContainText("Bàn đóng gói của chợ");
    await enter.click();
    await expect(task).toContainText("东四社区服务站一楼二号窗口");
    const requested = await ticket();
    expect(requested).not.toBeNull();
    await action(/Chu Lệ/).click();
    await expect(task.getByRole("status")).toContainText("không phải Chu Lệ");
    await action(/quầy số 1/).click();
    await expect(task.getByRole("status")).toContainText(
      "không phải quầy số 1",
    );
    await action(/Bắc Hải/).click();
    await expect(task.getByRole("status")).toContainText("không phải Bắc Hải");
    expect(await ticket()).toBe(requested);
    await expect(stageContext).toHaveCount(0);
    await action(
      /Chu Mẫn tại quầy số 2, tầng 1 của Trạm dịch vụ cộng đồng Đông Tứ/,
    ).click();
    await expect(task).toContainText("Nhãn đã khớp");
    const checked = await ticket();
    expect(checked).not.toBe(requested);

    // Restart from the real packing-station approach. Before walking up to the
    // existing cart, neither a reload nor a verified address is enough to stage.
    await page.reload();
    await expect(stage(page).locator("canvas")).toHaveAttribute(
      "data-scene",
      "market",
      { timeout: 20_000 },
    );
    expect(await ticket()).toBe(checked);
    await expect(stageContext).toHaveCount(0);
    await walk(page, isMobile, [{ x: 18.9, y: 13.8 }, targets.cartApproach]);
    await expect(stageContext).toBeVisible();
    await stageContext.click();
    await action("Đặt gói lên xe hàng").click();
    await expect(task).toContainText("Gói đã ở trên xe");
    const staged = await ticket();
    expect(staged).not.toBe(checked);
    await close();
    await walk(page, isMobile, [
      { x: 19, y: 13.6 },
      { x: 18.4, y: 11.2 },
      ...path.slice().reverse(),
    ]);
    await tap(page, isMobile, vendor, 34);
    await expect(panel(page)).toContainText("Tôn Mỹ · Hướng dẫn bàn giao hàng");
    await enter.click();
    await action("Xác nhận địa chỉ với Tôn Mỹ").click();
    await expect(task).toContainText("Tôn Mỹ đã xác nhận địa chỉ.");
    await expect(task).toContainText("chưa giao đến người nhận");
    await expect(action("Xác nhận địa chỉ với Tôn Mỹ")).toHaveCount(0);
    expect(await ticket()).not.toBe(staged);
    expect(await protectedStores()).toEqual(original);
  });
});
