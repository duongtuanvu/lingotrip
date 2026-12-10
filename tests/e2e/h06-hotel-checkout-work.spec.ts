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
  await readyCanvas(page);
}
async function readyCanvas(page: Page) {
  const canvas = page
    .getByRole("region", { name: "Khu đi thử Life" })
    .locator("canvas");
  // On reload the viewport can retain the wallet/dialog scroll offset.
  // Bring the map back on screen before waiting for its animation state.
  await expect(canvas).toBeAttached();
  await canvas.scrollIntoViewIfNeeded();
  await expect(canvas).toHaveAttribute("data-scene", "hotel");
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await expect(canvas).toHaveAttribute("data-camera-zoom", /\d/);
  return canvas;
}
async function talk(page: Page, mobile: boolean) {
  const canvas = await readyCanvas(page);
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

const workKey = "lingotrip:life:career:v1:china:hotel-checkout";
const clockKey = "lingotrip:life:clock:v1:china";

test("actual front-desk NPC unlocks checkout after paid training; retry and reload preserve progress", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(55000);
  await seed(page);
  const wallet = page.getByRole("region", { name: "Ví Life" });
  await wallet.getByRole("button", { name: "Mở ví Life" }).click();
  await expect(
    wallet.getByRole("status", { name: "Số dư ví Life" }),
  ).toHaveText("0,00 CNY");
  await talk(page, isMobile);
  const modal = page.getByRole("dialog", { name: "Thực hành với Vương Lệ" });
  const open = modal.getByRole("button", {
    name: "Làm ca trả phòng",
    exact: true,
  });
  await expect(open).toHaveCount(0);
  await modal.getByRole("button", { name: "Nhận ca thực hành" }).click();
  await modal.getByRole("button", { name: "Bắt đầu hội thoại" }).click();
  await modal.getByRole("button", { name: /tôi đã đặt một phòng/ }).click();
  await modal
    .getByRole("button", { name: /tra thông tin đặt phòng theo tên của tôi/ })
    .click();
  await expect(open).toHaveCount(0);
  await modal
    .getByRole("button", { name: "Nhận tiền công", exact: true })
    .click();
  await expect(open).toBeVisible();
  const baseline = await Promise.all(
    [lifeKey, travelKey, clockKey].map((key) => stored(page, key)),
  );

  await open.click();
  const work = modal.getByRole("region", {
    name: "Ca lễ tân: khách trả phòng",
  });
  await expect(work).toContainText("我马上要走了。");
  await work
    .getByRole("button", {
      name: /sẽ làm thủ tục trả phòng cho quý khách ngay/,
    })
    .click();
  await expect(work.getByRole("status")).toContainText("chỉ nói khách sắp đi");
  expect(await stored(page, workKey)).toBeNull();
  await work.getByRole("button", { name: /hay chỉ ra ngoài một lát/ }).click();
  await expect(work).toContainText("我要退房。房卡要给您吗？");
  expect(JSON.parse((await stored(page, workKey))!).stage).toBe("request-card");
  await work.getByRole("button", { name: "Để sau", exact: true }).click();
  await expect(open).toBeVisible();
  await page.reload();
  await talk(page, isMobile);
  await open.click();
  await expect(work).toContainText("Bước 2 / 2");
  await work.getByRole("button", { name: /cứ mang thẻ phòng đi/ }).click();
  await expect(work.getByRole("status")).toContainText("房卡 là thẻ phòng");
  expect(JSON.parse((await stored(page, workKey))!).stage).toBe("request-card");
  await work.getByRole("button", { name: /đưa lại thẻ phòng cho tôi/ }).click();
  await expect(work.getByRole("status")).toContainText(
    "Bạn đã hoàn thành ca trả phòng.",
  );
  await page.reload();
  await talk(page, isMobile);
  await open.click();
  await expect(work.getByRole("status")).toContainText(
    "Bạn đã hoàn thành ca trả phòng.",
  );
  expect(JSON.parse((await stored(page, workKey))!).stage).toBe("completed");
  expect(
    await Promise.all(
      [lifeKey, travelKey, clockKey].map((key) => stored(page, key)),
    ),
  ).toEqual(baseline);
});
