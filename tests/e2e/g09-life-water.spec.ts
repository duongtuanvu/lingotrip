import { expect, test, type Page } from "@playwright/test";
import { convenienceInterior } from "../../apps/web/src/convenience-interior.ts";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { worldById } from "../../packages/core/content.ts";

const walletKey = "lingotrip:life:wallet:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const originalTravel = "unrelated-travel-wallet";
const stage = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
const shop = convenienceInterior(worldById.get("convenience")!);

async function seed(page: Page, fen: number) {
  await page.addInitScript(
    ({ fen, walletKey, travelKey, originalTravel }) => {
      const characterKey = "lingotrip:life:character:v1:china";
      const walkKey = "lingotrip:life:walk:v1:china";
      if (!localStorage.getItem(characterKey))
        localStorage.setItem(
          characterKey,
          JSON.stringify({
            version: 1,
            revision: 1,
            character: {
              name: "Lữ khách An",
              look: "traveler-male",
              destination: "china",
              role: "hospitality",
              beginning: "settling",
              goal: "career",
            },
          }),
        );
      if (!localStorage.getItem(walkKey))
        localStorage.setItem(
          walkKey,
          JSON.stringify({
            version: 1,
            walk: { world: "convenience", position: { x: 2.4, y: 6.1 } },
          }),
        );
      if (!localStorage.getItem(walletKey))
        localStorage.setItem(
          walletKey,
          JSON.stringify({
            version: 1,
            destination: "china",
            inventory: {
              version: 1,
              journey: "beijing",
              openingFen: 0,
              fen,
              applied: ["life-wage-test"],
              lines: [],
              wallet: [{ id: "life-wage-test", deltaFen: fen, afterFen: fen }],
            },
          }),
        );
      if (!localStorage.getItem(travelKey))
        localStorage.setItem(travelKey, originalTravel);
    },
    { fen, walletKey, travelKey, originalTravel },
  );
  await page.goto("/?life=walk&destination=china");
  await expect(stage(page)).toHaveAttribute("data-world", "convenience");
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    "layered",
  );
}

async function tapAt(
  page: Page,
  mobile: boolean,
  p: { x: number; y: number },
  raise = 0,
) {
  const canvas = stage(page).locator("canvas");
  await canvas.scrollIntoViewIfNeeded();
  const b = (await canvas.boundingBox())!;
  const projected = layerProject(p);
  const z = Number(await canvas.getAttribute("data-camera-zoom"));
  const x =
    b.x +
    b.width / 2 +
    (projected.x - Number(await canvas.getAttribute("data-camera-x"))) * z;
  const y =
    b.y +
    b.height / 2 +
    (projected.y - raise - Number(await canvas.getAttribute("data-camera-y"))) *
      z;
  expect(x).toBeGreaterThan(b.x);
  expect(x).toBeLessThan(b.x + b.width);
  expect(y).toBeGreaterThan(b.y);
  expect(y).toBeLessThan(b.y + b.height);
  if (mobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

async function selectAndReachCheckout(page: Page, mobile: boolean) {
  const water = shop.entities.find((e) => e.id === "bottle-rack")!;
  await tapAt(page, mobile, water, 30);
  await expect(
    page.getByRole("status").filter({ hasText: "Bạn đã chọn 1 chai nước" }),
  ).toBeVisible();
  for (const spot of [
    { x: 4.35, y: 6.7 },
    { x: 6.45, y: 6.7 },
  ]) {
    await tapAt(page, mobile, spot);
    await expect
      .poll(
        async () => {
          const [x, y] = (await stage(page).getAttribute("data-position"))!
            .split(",")
            .map(Number);
          return Math.hypot(x - spot.x, y - spot.y);
        },
        { timeout: 8500 },
      )
      .toBeLessThan(0.2);
  }
  await tapCheckout(page, mobile);
}
async function tapCheckout(page: Page, mobile: boolean) {
  await tapAt(
    page,
    mobile,
    shop.entities.find((e) => e.id === "card-reader")!,
    36,
  );
}
const stored = (page: Page, key: string) =>
  page.evaluate((k) => localStorage.getItem(k), key);

test("select a real bottle, then explicitly pay once and add it to the Life bag", async ({
  page,
  isMobile,
}) => {
  await seed(page, 800);
  const before = await stored(page, walletKey);
  await selectAndReachCheckout(page, isMobile);
  const modal = page.getByRole("dialog", { name: "Mua nước ở cửa hàng" });
  const confirm = modal.getByRole("button", {
    name: "Xác nhận mua 1 chai nước",
  });
  await expect(modal).toContainText("3,00 CNY");
  expect(await stored(page, walletKey)).toBe(before);
  if (isMobile) await confirm.tap();
  else await confirm.click();
  await expect(modal).toContainText("Đã mua 1 chai nước bằng ví Life.");
  await expect(modal.getByText("5,00 CNY")).toBeVisible();
  await expect(modal.getByText("1 chai", { exact: true })).toBeVisible();
  const paid = await stored(page, walletKey);
  expect(JSON.parse(paid ?? "{}").inventory.wallet).toHaveLength(2);
  await expect(confirm).toHaveCount(0);
  await page.reload();
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-scene",
    "convenience",
  );
  await tapCheckout(page, isMobile);
  await expect(modal).toContainText(
    "Hãy chọn 1 chai nước ở quầy trước khi thanh toán.",
  );
  await expect(confirm).toHaveCount(0);
  expect(await stored(page, walletKey)).toBe(paid);
  expect(await stored(page, travelKey)).toBe(originalTravel);
});

test("an unaffordable water purchase changes neither the wallet nor the bag", async ({
  page,
  isMobile,
}) => {
  await seed(page, 200);
  const before = await stored(page, walletKey);
  await selectAndReachCheckout(page, isMobile);
  const modal = page.getByRole("dialog", { name: "Mua nước ở cửa hàng" });
  await modal.getByRole("button", { name: "Xác nhận mua 1 chai nước" }).click();
  await expect(modal).toContainText("Ví Life không đủ tiền");
  expect(await stored(page, walletKey)).toBe(before);
  expect(await stored(page, travelKey)).toBe(originalTravel);
});
