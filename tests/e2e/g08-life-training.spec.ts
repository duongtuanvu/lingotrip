import { expect, test, type Page } from "@playwright/test";
import {
  hotelFixtureHeight,
  hotelInterior,
} from "../../apps/web/src/hotel-interior.ts";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { worldById } from "../../packages/core/content.ts";

const lifeKey = "lingotrip:life:wallet:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const sentinel = "unchanged-travel-inventory";
async function seed(page: Page, role = "hospitality", active = true) {
  await page.addInitScript(
    ({ role, active, travelKey, sentinel }) => {
      if (!localStorage.getItem("lingotrip:life:character:v1:china"))
        localStorage.setItem(
          "lingotrip:life:character:v1:china",
          JSON.stringify({
            version: 1,
            revision: 1,
            character: {
              destination: "china",
              look: "traveler-male",
              role,
              beginning: "settling",
              goal: "career",
              name: "Lữ khách An",
            },
          }),
        );
      if (!localStorage.getItem("lingotrip:life:walk:v1:china"))
        localStorage.setItem(
          "lingotrip:life:walk:v1:china",
          JSON.stringify({
            version: 1,
            walk: { world: "hotel", position: { x: 3.7, y: 4.0 } },
          }),
        );
      if (active && !localStorage.getItem("lingotrip:life:clock:v1:china"))
        localStorage.setItem(
          "lingotrip:life:clock:v1:china",
          JSON.stringify({
            version: 1,
            destination: "china",
            clock: { version: 1, elapsedMinutes: 2 * 1440 + 14 * 60 },
          }),
        );
      if (!localStorage.getItem(travelKey))
        localStorage.setItem(travelKey, sentinel);
    },
    { role, active, travelKey, sentinel },
  );
  await page.goto("/?life=walk&destination=china");
}
async function talk(page: Page, mobile: boolean) {
  const canvas = page
    .getByRole("region", { name: "Khu đi thử Life" })
    .locator("canvas");
  await expect(canvas).toHaveAttribute("data-scene", "hotel");
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await canvas.scrollIntoViewIfNeeded();
  const npc = hotelInterior(worldById.get("hotel")!).entities.find(
    (entity) => entity.id === "wang",
  )!;
  const point = layerProject(npc);
  const box = (await canvas.boundingBox())!;
  const center = async (axis: string) =>
    Number(await canvas.getAttribute("data-camera-" + axis));
  const zoom = await center("zoom");
  const x = box.x + box.width / 2 + (point.x - (await center("x"))) * zoom;
  const y =
    box.y +
    box.height / 2 +
    (point.y - hotelFixtureHeight("wang") - 8 - (await center("y"))) * zoom;
  expect(y).toBeGreaterThan(box.y);
  expect(x).toBeGreaterThan(box.x);
  if (mobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}
const stored = (page: Page, key: string) =>
  page.evaluate((k) => localStorage.getItem(k), key);

test("a real in-world training choice pays only on explicit claim and never twice", async ({
  page,
  isMobile,
}) => {
  await seed(page);
  const wallet = page.getByRole("region", { name: "Ví Life" });
  const open = wallet.getByRole("button", { name: "Mở ví Life" });
  await expect(open).toBeEnabled();
  await open.click();
  await expect(
    wallet.getByRole("status", { name: "Số dư ví Life" }),
  ).toHaveText("0,00 CNY");
  const initial = await stored(page, lifeKey);
  expect(JSON.parse(initial ?? "{}").inventory.fen).toBe(0);
  const modal = page.getByRole("dialog", { name: "Thực hành với Vương Lệ" });
  const claim = modal.getByRole("button", {
    name: "Nhận tiền công",
    exact: true,
  });
  await talk(page, isMobile);
  await expect(modal).toBeVisible();
  const memory = modal.getByLabel("Vương Lệ nhớ buổi thực hành");
  await expect(memory).toHaveCount(0);
  await modal.getByRole("button", { name: "Nhận ca thực hành" }).click();
  await modal.getByRole("button", { name: "Bắt đầu hội thoại" }).click();
  await modal
    .getByRole("button", { name: /tôi muốn làm thủ tục trả phòng/ })
    .click();
  await expect(claim).toHaveCount(0);
  expect(await stored(page, lifeKey)).toBe(initial);
  async function finish() {
    await modal.getByRole("button", { name: /tôi đã đặt một phòng/ }).click();
    await modal
      .getByRole("button", { name: /tra thông tin đặt phòng theo tên của tôi/ })
      .click();
  }
  const begin = modal.getByRole("button", { name: "Bắt đầu hội thoại" });
  await modal.getByRole("button", { name: "Thử lại", exact: true }).click();
  if (await begin.count()) await begin.click();
  await finish();
  await expect(claim).toBeEnabled();
  await expect(memory).toHaveCount(0);
  expect(await stored(page, lifeKey)).toBe(initial);
  await claim.click();
  await expect(modal).toContainText(/Đã nhận 8,00\sCNY/);
  await expect(memory).toContainText(
    "Tôi nhớ bạn đã hoàn thành buổi thực hành",
  );
  await modal.getByRole("button", { name: "Đóng", exact: true }).click();
  await expect(
    wallet.getByRole("status", { name: "Số dư ví Life" }),
  ).toHaveText("8,00 CNY");
  const paid = await stored(page, lifeKey);
  await page.reload();
  await talk(page, isMobile);
  await expect(modal).toContainText(/đã nhận tiền công cho ca này/i);
  await expect(memory).toBeVisible();
  await expect(claim).toHaveCount(0);
  expect(await stored(page, lifeKey)).toBe(paid);
  expect(await stored(page, travelKey)).toBe(sentinel);
  await page.evaluate(() => {
    const key = "lingotrip:life:clock:v1:china";
    localStorage.setItem(
      key,
      JSON.stringify({
        version: 1,
        destination: "china",
        clock: { version: 1, elapsedMinutes: 3 * 1440 + 8 * 60 },
      }),
    );
  });
  await page.reload();
  await talk(page, isMobile);
  await expect(memory).toBeVisible();
  await expect(modal).toContainText("Hiện không có ca thực hành.");
  expect(await stored(page, lifeKey)).toBe(paid);
});

test("the next-shift button advances only the in-game clock and does not fund the wallet", async ({
  page,
}) => {
  await seed(page, "hospitality", false);
  await expect(page.getByLabel("Thời gian trong game")).toHaveText(
    /Ngày 1.*08:00/,
  );
  const skip = page.getByRole("button", { name: "Chờ đến ca làm tiếp theo" });
  await skip.click();
  await expect(page.getByLabel("Thời gian trong game")).toHaveText(
    /Ngày 3.*14:00/,
  );
  expect(await stored(page, lifeKey)).toBeNull();
});

test("the active hotel desk does not open paid training for another role", async ({
  page,
  isMobile,
}) => {
  await seed(page, "student");
  await talk(page, isMobile);
  await expect(
    page.getByRole("status").filter({ hasText: "Vương Lệ" }),
  ).toBeVisible();
  await expect(
    page.getByRole("dialog", { name: "Thực hành với Vương Lệ" }),
  ).toHaveCount(0);
  expect(await stored(page, lifeKey)).toBeNull();
});
