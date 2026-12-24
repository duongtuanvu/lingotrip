import { expect, test, type Page } from "@playwright/test";
import type { Point } from "../../packages/core/world.ts";
import { clearWordCard } from "./helpers/life-object.ts";
const stage = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
async function tap(page: Page, mobile: boolean, to: Point) {
  const canvas = stage(page).locator("canvas");
  await expect(canvas).toHaveAttribute("data-camera-zoom", /\d/);
  await canvas.scrollIntoViewIfNeeded();
  const box = (await canvas.boundingBox())!;
  const cam = await canvas.evaluate((el) => ({
    x: Number(el.dataset.cameraX),
    y: Number(el.dataset.cameraY),
    z: Number(el.dataset.cameraZoom),
  }));
  const at = {
    x: box.x + box.width / 2 + (to.x - cam.x) * cam.z,
    y: box.y + box.height / 2 + (to.y - cam.y) * cam.z,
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
const home = "beijing-life-apartment";
const clockKey = "lingotrip:life:clock:v1:china";
const canvas = (page: Page) => stage(page).locator("canvas");
const fixture = {
  "lingotrip:life:character:v1:china": {
    version: 1,
    revision: 1,
    character: {
      destination: "china",
      name: "An",
      role: "office",
      goal: "career",
      beginning: "settling",
      look: "traveler-male",
    },
  },
  "lingotrip:life:walk:v1:china": {
    version: 1,
    walk: { world: home, position: { x: 4.5, y: 6.4 } },
  },
  [clockKey]: {
    version: 1,
    destination: "china",
    clock: { version: 1, elapsedMinutes: 480 },
  },
  [walletKey]: {
    version: 1,
    destination: "china",
    inventory: {
      version: 1,
      journey: "beijing",
      fen: 6500,
      openingFen: 0,
      applied: ["life-wage-test", "life-expense-apartment-lease-d1"],
      wallet: [
        { id: "life-wage-test", deltaFen: 10000, afterFen: 10000 },
        {
          id: "life-expense-apartment-lease-d1",
          deltaFen: -3500,
          afterFen: 6500,
        },
      ],
      lines: [
        { kind: "stack", item: "tomato", owner: "player", count: 2 },
        { kind: "stack", item: "egg", owner: "player", count: 2 },
      ],
    },
  },
};
const panels = {
  kitchen: "Nấu ăn trong căn hộ",
  table: "Nấu ăn trong căn hộ",
  "decor-desk": "Trang trí căn hộ",
  sofa: "Sửa ghế sofa",
} as const;
type Target = keyof typeof panels;
async function open(page: Page, mobile: boolean, target: Target) {
  const badge = `data-life-home-${target}-badge`;
  const view = canvas(page);
  await expect(view).toHaveAttribute(badge, /^-?[0-9.]+,-?[0-9.]+$/u);
  const [x, y] = (await view.getAttribute(badge))!.split(",").map(Number);
  await tap(page, mobile, { x, y });
  const region = page.getByRole("region", { name: panels[target] });
  await expect(region).toBeVisible({ timeout: 16000 });
  return region;
}

test("one leased apartment preserves a placed plant, repaired sofa, cleaned table time and served meal together", async ({
  page,
  isMobile,
}, info) => {
  test.setTimeout(90_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript((records) => {
    for (const [key, value] of Object.entries(records))
      if (localStorage.getItem(key) === null)
        localStorage.setItem(key, JSON.stringify(value));
  }, fixture);
  await page.goto(
    "/?life=walk&destination=china&life-home-meal=preview&life-home-cleaning=preview&life-home-decor=preview&life-home-repair=preview",
  );

  const view = canvas(page);
  const press = async (
    region: ReturnType<Page["getByRole"]>,
    label: string,
  ) => {
    const button = region.getByRole("button", { name: label, exact: true });
    if (isMobile) await button.tap();
    else await button.click();
  };
  const close = (region: ReturnType<Page["getByRole"]>) =>
    press(region, "Quay lại căn hộ");
  const read = (key: string) =>
    page.evaluate((key) => localStorage.getItem(key), key);
  const elapsed = async () =>
    JSON.parse((await read(clockKey))!).clock.elapsedMinutes as number;

  await expect(view).toHaveAttribute("data-scene", home);
  const kitchen = await open(page, isMobile, "kitchen");
  await press(kitchen, "Sơ chế cà chua và trứng");
  await press(kitchen, "Nấu trứng xào cà chua");
  await expect(view).toHaveAttribute("data-life-home-dish", "kitchen-full");
  await close(kitchen);

  const before = await elapsed();
  const desk = await open(page, isMobile, "decor-desk");
  await press(desk, "Mua chậu cây · ¥8,00");
  await press(desk, "Góc bếp phía ngoài");
  await expect(view).toHaveAttribute("data-life-home-plant-position", "8,2.55");
  if (await desk.isVisible()) await close(desk);

  await expect(view).toHaveAttribute(
    "data-life-home-sofa-state",
    "needs-repair",
  );
  const sofa = await open(page, isMobile, "sofa");
  await press(sofa, "Sửa vỏ đệm ghế sofa");
  await expect(view).toHaveAttribute("data-life-home-sofa-state", "repaired");
  if (await sofa.isVisible()) await close(sofa);
  expect(await elapsed()).toBe(before);

  const table = await open(page, isMobile, "table");
  await press(table, "Lau bàn");
  await expect(table).toContainText("Bạn đã lau sạch mặt bàn.");
  await expect.poll(elapsed).toBe(before + 5);
  await expect(view).toHaveAttribute("data-life-home-dish", "kitchen-full");
  await press(table, "Bày món ra bàn");
  await expect(view).toHaveAttribute("data-life-home-dish", "table-full");
  await expect(table.getByRole("button", { name: "Lau bàn" })).toBeDisabled();
  await expect(table).toContainText(/dọn đĩa/iu);

  const wallet = await read(walletKey);
  const inventory = JSON.parse(wallet!)
    .inventory as (typeof fixture)[typeof walletKey]["inventory"];
  expect(inventory.fen).toBe(5700);
  expect(inventory.lines).toEqual([]);
  expect(inventory.wallet).toEqual([
    ...fixture[walletKey].inventory.wallet,
    { id: "j04-plant-v1-buy", deltaFen: -800, afterFen: 5700 },
  ]);
  expect(
    inventory.applied.filter((id) => id === "j04-repair-v1-sofa"),
  ).toHaveLength(1);
  expect(
    inventory.applied
      .filter((id) => id.startsWith("j02-meal-v1-"))
      .map((id) => id.split("-").at(-1)),
  ).toEqual(["prep", "cook", "serve"]);

  await page.reload();
  await expect(view).toHaveAttribute("data-scene", home);
  await expect(view).toHaveAttribute("data-life-home-plant-position", "8,2.55");
  await expect(view).toHaveAttribute("data-life-home-sofa-state", "repaired");
  await expect(view).toHaveAttribute("data-life-home-dish", "table-full");
  expect(await read(walletKey)).toBe(wallet);
  expect(await elapsed()).toBe(before + 5);
  await stage(page).screenshot({
    path: info.outputPath("apartment-after-maintenance.png"),
    scale: "css",
  });
  await open(page, isMobile, "table");
  await expect(table.getByRole("button", { name: "Lau bàn" })).toBeDisabled();
  await expect(table.getByRole("button", { name: "Dùng bữa" })).toBeEnabled();
});
