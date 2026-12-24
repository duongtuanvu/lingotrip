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
const legacyKey = "lingotrip:life:career:logistics:v1:china";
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

test("accept the logistics task, learn the label and hand it back across distinct market spots", async ({
  page,
  isMobile,
}, testInfo) => {
  test.setTimeout(85000);
  await seed(page);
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
    await page.evaluate((k) => JSON.parse(localStorage.getItem(k)!).phase, key),
  ).toBe("accepted");
  await p.getByRole("button", { name: "盐", exact: true }).click();
  await expect(p).toContainText("Bạn đã đóng gói một túi muối");
  await expect(canvas).toHaveAttribute("data-life-logistics-parcel", "salt");
  if (process.env.LINGO_H02_SHOTS) {
    await canvas.screenshot({
      path: `${process.env.LINGO_H02_SHOTS}/parcel-${testInfo.project.name}.png`,
    });
  }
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
    await page.evaluate((k) => JSON.parse(localStorage.getItem(k)!).phase, key),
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
  await expect(p.getByRole("status")).toContainText("核对 nghĩa là đối chiếu");
  await p
    .getByRole("button", { name: "Bạn hãy đối chiếu tên hàng và khối lượng." })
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
});
test("at noon logistics doesn't open a new assignment", async ({
  page,
  isMobile,
}) => {
  await seed(page, true);
  await tap(page, isMobile, vendor, 34);
  await expect(panel(page)).toContainText("08:00 đến 12:00");
  await expect(
    panel(page).getByRole("button", { name: "Nhận yêu cầu đóng gói" }),
  ).toHaveCount(0);
  expect(await page.evaluate((k) => localStorage.getItem(k), key)).toBeNull();
});

test("a carried parcel clears as the in-game clock crosses noon", async ({
  page,
}) => {
  await page.addInitScript(
    ({ key }) => {
      if (!localStorage.getItem(key)) {
        localStorage.setItem(
          key,
          JSON.stringify({ version: 1, day: 1, phase: "labeled" }),
        );
        localStorage.setItem(
          "lingotrip:life:clock:v1:china",
          JSON.stringify({
            version: 1,
            destination: "china",
            clock: { version: 1, elapsedMinutes: 705 },
          }),
        );
      }
    },
    { key: legacyKey },
  );
  await seed(page);
  const canvas = stage(page).locator("canvas");
  await expect(canvas).toHaveAttribute("data-life-logistics-parcel", "salt");
  await page.getByRole("button", { name: "Chờ 15 phút", exact: true }).click();
  await expect(page.getByLabel("Thời gian trong game")).toHaveText(/12:00/);
  await expect(canvas).not.toHaveAttribute(
    "data-life-logistics-parcel",
    "salt",
  );
  expect(
    await page.evaluate(
      (k) => JSON.parse(localStorage.getItem(k)!).phase,
      legacyKey,
    ),
  ).toBe("labeled");
});

test("the second day sugar order uses a different label and the real market scale", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(95_000);
  await seed(page, false, "logistics", 2);
  const p = panel(page),
    canvas = stage(page).locator("canvas");
  await tap(page, isMobile, vendor, 34);
  await expect(p).toContainText("một túi đường trắng nặng 500 g");
  await p.getByRole("button", { name: "Nhận yêu cầu đóng gói" }).click();
  await expect(p).toContainText(
    "Bạn hãy tới bàn đóng gói để chọn nhãn tiếng Trung",
  );
  await p.getByRole("button", { name: "Đóng", exact: true }).click();
  await walk(page, isMobile, path);
  await tap(page, isMobile, packing, 19);
  await p.getByRole("button", { name: "白糖", exact: true }).click();
  await expect(p).toContainText("tới cân để kiểm tra khối lượng");
  await expect(canvas).toHaveAttribute("data-life-logistics-parcel", "sugar");
  await p.getByRole("button", { name: "Đóng", exact: true }).click();
  await walk(page, isMobile, [path[2]]);
  const scale = floor.entities.find((e) => e.id === "market-scale")!;
  await tap(page, isMobile, scale, 19);
  await p.getByRole("button", { name: "250 g", exact: true }).click();
  await expect(p).toContainText("Túi đường trắng cần nặng 500 g.");
  await p.getByRole("button", { name: "500 g", exact: true }).click();
  await expect(p).toContainText("đã đủ 500 g");
  await page.reload();
  await expect(canvas).toHaveAttribute("data-life-logistics-parcel", "sugar");
  await walk(page, isMobile, [path[1], path[0]]);
  await tap(page, isMobile, vendor, 34);
  await p
    .getByRole("button", { name: "Bàn giao một túi đường trắng cho Tôn Mỹ" })
    .click();
  await expect(p).toContainText("đã nhận một túi đường trắng nặng 500 g");
  await expect(canvas).not.toHaveAttribute(
    "data-life-logistics-parcel",
    "sugar",
  );
  expect(
    await page.evaluate((k) => localStorage.getItem(k), lifeWallet),
  ).toBeNull();
});
