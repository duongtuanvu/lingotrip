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
const wardrobe = (page: Page) =>
  page.getByRole("region", { name: "Thay trang phục" });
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
  await page.goto("/?life=walk&destination=china&life-home-wardrobe=preview");
  await expect(canvas(page)).toHaveAttribute("data-scene", home);
}
async function enterCloset(page: Page, mobile: boolean) {
  await expect(canvas(page)).toHaveAttribute(
    "data-life-home-wardrobe-badge",
    /,/u,
  );
  const [x, y] = (await canvas(page).getAttribute(
    "data-life-home-wardrobe-badge",
  ))!
    .split(",")
    .map(Number);
  await tap(page, mobile, { x, y }, 0, true);
  await expect(wardrobe(page)).toBeVisible({ timeout: 15000 });
}
const record = (page: Page, key: string) =>
  page.evaluate((key) => localStorage.getItem(key), key);

test("choose office clothes at the rendered wardrobe without changing wallet or walk save", async ({
  page,
  isMobile,
}, info) => {
  await seed(page, true);
  await expect(canvas(page)).toHaveAttribute(
    "data-life-appearance",
    "male-cropped-casual",
  );
  const oldWallet = await record(page, walletKey);
  await enterCloset(page, isMobile);
  await expect(wardrobe(page)).toContainText(
    "Đang mặc: Trang phục thường ngày",
  );
  const at = await record(page, walkKey);
  const button = wardrobe(page).getByRole("button", {
    name: "Trang phục công sở",
    exact: true,
  });
  if (isMobile) await button.tap();
  else await button.click();
  await expect(canvas(page)).toHaveCount(1);
  await expect(canvas(page)).toHaveAttribute(
    "data-life-appearance",
    "male-cropped-office",
    { timeout: 16000 },
  );
  const after = JSON.parse((await record(page, profileKey))!);
  expect(after).toEqual({
    version: 1,
    revision: 2,
    character: { ...character, outfit: "office" },
  });
  expect(await record(page, walletKey)).toBe(oldWallet);
  expect(await record(page, walkKey)).toBe(at);
  await stage(page).screenshot({
    path: info.outputPath("wardrobe-office.png"),
    scale: "css",
  });
  await page.reload();
  await expect(canvas(page)).toHaveAttribute(
    "data-life-appearance",
    "male-cropped-office",
  );
});
test("expired apartment lease lets the player inspect but not change clothes", async ({
  page,
  isMobile,
}) => {
  await seed(page, false);
  const before = await record(page, profileKey);
  await enterCloset(page, isMobile);
  await expect(wardrobe(page)).toContainText(
    "Bạn cần thuê căn hộ trước khi thay trang phục.",
  );
  await expect(
    wardrobe(page).getByRole("button", {
      name: "Trang phục công sở",
      exact: true,
    }),
  ).toBeDisabled();
  expect(await record(page, profileKey)).toBe(before);
});
