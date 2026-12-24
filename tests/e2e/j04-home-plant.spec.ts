import { expect, test, type Page } from "@playwright/test";
import type { Point } from "../../packages/core/world.ts";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { clearWordCard } from "./helpers/life-object.ts";
const stage = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
async function tap(
  page: Page,
  mobile: boolean,
  to: Point,
  lift = 0,
  projected = false,
) {
  const canvas = stage(page).locator("canvas");
  await expect(canvas).toHaveAttribute("data-camera-zoom", /\d/);
  await canvas.scrollIntoViewIfNeeded();
  const box = (await canvas.boundingBox())!;
  const cam = await canvas.evaluate((el) => ({
    x: Number(el.dataset.cameraX),
    y: Number(el.dataset.cameraY),
    z: Number(el.dataset.cameraZoom),
  }));
  const p = projected ? to : layerProject(to);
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
const walletKey = "lingotrip:life:wallet:v1:china";
const profileKey = "lingotrip:life:character:v1:china";
const walkKey = "lingotrip:life:walk:v1:china";
const clockKey = "lingotrip:life:clock:v1:china";
const home = "beijing-life-apartment";
const canvas = (page: Page) => stage(page).locator("canvas");
const care = (page: Page) =>
  page.getByRole("region", { name: "Trang trí căn hộ" });
const character = {
  name: "An",
  destination: "china",
  role: "office",
  goal: "career",
  beginning: "settling",
  look: "traveler-male",
  hair: "cropped",
  outfit: "casual",
};
async function seed(page: Page, leased: boolean) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const lease = "life-expense-apartment-lease-d1";
  await page.addInitScript(
    (records) => {
      for (const [key, value] of Object.entries(records))
        if (localStorage.getItem(key) === null)
          localStorage.setItem(key, JSON.stringify(value));
    },
    {
      [profileKey]: { version: 1, revision: 1, character },
      [walkKey]: {
        version: 1,
        walk: { world: home, position: { x: 4.5, y: 6.4 } },
      },
      [clockKey]: {
        version: 1,
        destination: "china",
        clock: { version: 1, elapsedMinutes: leased ? 480 : 14 * 1440 + 720 },
      },
      [walletKey]: {
        version: 1,
        destination: "china",
        inventory: {
          version: 1,
          journey: "beijing",
          fen: 6500,
          openingFen: 0,
          applied: ["life-wage-test", lease],
          wallet: [
            { id: "life-wage-test", deltaFen: 10000, afterFen: 10000 },
            { id: lease, deltaFen: -3500, afterFen: 6500 },
          ],
          lines: [],
        },
      },
    },
  );
  await page.goto("/?life=walk&destination=china&life-home-decor=preview");
  await expect(canvas(page)).toHaveAttribute("data-scene", home);
}
async function enterDesk(page: Page, mobile: boolean) {
  await expect(canvas(page)).toHaveAttribute(
    "data-life-home-decor-desk-badge",
    /,/u,
  );
  const [x, y] = (await canvas(page).getAttribute(
    "data-life-home-decor-desk-badge",
  ))!
    .split(",")
    .map(Number);
  await tap(page, mobile, { x, y }, 0, true);
  await expect(care(page)).toBeVisible({ timeout: 15000 });
}
const record = (page: Page, key: string) =>
  page.evaluate((key) => localStorage.getItem(key), key);

test("one optional planter purchase, real placement and stowing preserve the rest of the apartment", async ({
  page,
  isMobile,
}, info) => {
  await seed(page, true);
  const buyText = "Mua chậu cây · ¥8,00";
  async function click(name: string) {
    const button = care(page).getByRole("button", { name, exact: true });
    if (isMobile) await button.tap();
    else await button.click();
  }
  const clock = await record(page, clockKey),
    profile = await record(page, profileKey);
  await enterDesk(page, isMobile);
  await click(buyText);
  await expect(care(page)).toContainText("Bạn đã mua chậu cây.");
  const after = JSON.parse((await record(page, walletKey))!).inventory;
  expect(after.fen).toBe(5700);
  expect(after.wallet.at(-1)).toEqual({
    id: "j04-plant-v1-buy",
    deltaFen: -800,
    afterFen: 5700,
  });
  await click("Góc bếp phía ngoài");
  await expect(canvas(page)).toHaveAttribute(
    "data-life-home-plant-position",
    "8,2.55",
  );
  await stage(page).screenshot({
    path: info.outputPath("plant-in-apartment.png"),
    scale: "css",
  });
  await page.reload();
  await expect(canvas(page)).toHaveAttribute(
    "data-life-home-plant-position",
    "8,2.55",
  );
  await enterDesk(page, isMobile);
  await click("Ven tường bếp");
  await expect(canvas(page)).toHaveAttribute(
    "data-life-home-plant-position",
    "7.8,1.75",
  );
  if (!(await care(page).isVisible())) await enterDesk(page, isMobile);
  await click("Cất chậu cây");
  await expect(canvas(page)).not.toHaveAttribute(
    "data-life-home-plant-position",
    /./,
  );
  const stowed = JSON.parse((await record(page, walletKey))!).inventory;
  expect(stowed.wallet).toEqual(after.wallet);
  expect(stowed.fen).toBe(5700);
  expect(await record(page, clockKey)).toBe(clock);
  expect(await record(page, profileKey)).toBe(profile);
  await page.reload();
  await expect(canvas(page)).toHaveAttribute("data-scene", home);
  await expect(canvas(page)).not.toHaveAttribute(
    "data-life-home-plant-position",
    /./,
  );
  await enterDesk(page, isMobile);
  await expect(care(page)).toContainText("Bạn đã có chậu cây.");
});
test("an expired apartment cannot buy or place the decoration", async ({
  page,
  isMobile,
}) => {
  await seed(page, false);
  const before = await record(page, walletKey);
  await enterDesk(page, isMobile);
  await expect(
    care(page).getByRole("button", { name: /Mua chậu cây/ }),
  ).toBeDisabled();
  expect(await record(page, walletKey)).toBe(before);
});
