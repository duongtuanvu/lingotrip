import { expect, test, type Page } from "@playwright/test";
import { clearWordCard } from "./helpers/life-object.ts";

const world = "restaurant";
const seat = "restaurant-seat-1";
const chairBadge = "data-life-restaurant-seat-badge";
const route = "/?life=walk&destination=china";
const preview = route + "&life-restaurant-dining=preview";
const walletKey = "lingotrip:life:wallet:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const v7Key = "lingotrip:restaurant-pilot:meal:v1";
const visitKey = "lingotrip:life:restaurant-dining:v1:china";
const priorVisit = "d6fbcce8-6932-48e0-b177-a6d2dd0329b0";
const unpaidVisit = "dcdf49a4-0468-4d03-9e39-b1ecfcc177be";
const room = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
const canvas = (page: Page) => room(page).locator("canvas");
const dock = (page: Page) =>
  page.getByRole("region", { name: "Bữa ăn tại nhà hàng" });
const pay = (page: Page) =>
  dock(page).getByRole("button", { name: "Thanh toán 18 CNY", exact: true });
const opening = (fen: number) => ({
  id: "life-wage-test",
  deltaFen: fen,
  afterFen: fen,
});

async function seed(page: Page, fen = 6500, unpaid = false) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const keyValues = {
    "lingotrip:life:character:v1:china": {
      version: 1,
      revision: 1,
      character: {
        name: "An",
        destination: "china",
        role: "office",
        goal: "career",
        beginning: "settling",
        look: "traveler-male",
      },
    },
    "lingotrip:life:walk:v1:china": {
      version: 1,
      walk: { world, position: { x: 2.41, y: 3.49 } },
    },
    "lingotrip:life:clock:v1:china": {
      version: 1,
      destination: "china",
      clock: { version: 1, elapsedMinutes: 705 },
    },
    [walletKey]: {
      version: 1,
      destination: "china",
      inventory: {
        version: 1,
        journey: "beijing",
        openingFen: 0,
        fen,
        applied: ["life-wage-test"],
        wallet: [opening(fen)],
        lines: [{ kind: "stack", item: "tomato", owner: "player", count: 1 }],
      },
    },
    [travelKey]: {
      version: 1,
      journey: "beijing",
      openingFen: 14500,
      fen: 12100,
      applied: [`restaurant-meal-${priorVisit}`],
      wallet: [
        {
          id: `restaurant-meal-${priorVisit}`,
          deltaFen: -2400,
          afterFen: 12100,
        },
      ],
      lines: [],
    },
    [v7Key]: {
      version: 1,
      id: priorVisit,
      phase: "paid",
      dishId: "beefNoodles",
    },
    ...(unpaid
      ? {
          [visitKey]: {
            version: 1,
            seatId: seat,
            meal: {
              version: 1,
              id: unpaidVisit,
              phase: "bill",
              dishId: "dumplings",
            },
          },
        }
      : {}),
  };
  await page.addInitScript((records) => {
    for (const [key, value] of Object.entries(records))
      if (localStorage.getItem(key) === null)
        localStorage.setItem(key, JSON.stringify(value));
  }, keyValues);
}

const saved = (page: Page, key: string) =>
  page.evaluate((key) => localStorage.getItem(key), key);
async function sit(page: Page, mobile: boolean) {
  const view = canvas(page);
  await expect(view).toHaveAttribute("data-scene", world);
  await expect(view).toHaveAttribute(chairBadge, /^-?[0-9.]+,-?[0-9.]+$/u);
  await expect(view).toHaveAttribute("data-camera-zoom", /\d/u);
  await view.scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      view.evaluate(async (el) => {
        const snapshot = () =>
          [
            el.dataset.cameraX,
            el.dataset.cameraY,
            el.dataset.cameraZoom,
          ].join();
        const prev = snapshot();
        for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
        return prev === snapshot();
      }),
    )
    .toBe(true);
  const [x, y] = (await view.getAttribute(chairBadge))!.split(",").map(Number);
  const box = (await view.boundingBox())!;
  const cam = await view.evaluate((el) => ({
    x: Number(el.dataset.cameraX),
    y: Number(el.dataset.cameraY),
    z: Number(el.dataset.cameraZoom),
  }));
  const pointer = {
    x: box.x + box.width / 2 + (x - cam.x) * cam.z,
    y: box.y + box.height / 2 + (y - cam.y) * cam.z,
  };
  await clearWordCard(page, pointer);
  expect(
    await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.tagName,
      pointer,
    ),
  ).toBe("CANVAS");
  if (mobile) await page.touchscreen.tap(pointer.x, pointer.y);
  else await page.mouse.click(pointer.x, pointer.y);
  await expect(view).toHaveAttribute("data-pilot-seat", seat);
  await expect(dock(page)).toBeVisible();
}
async function press(page: Page, mobile: boolean, text: string | RegExp) {
  const button = dock(page).getByRole("button", {
    name: text,
    exact: typeof text === "string",
  });
  if (mobile) await button.tap();
  else await button.click();
}
async function stageRect(page: Page) {
  return room(page).evaluate((el) => {
    const rect = el.getBoundingClientRect();
    return {
      top: rect.top + window.scrollY,
      width: rect.width,
      height: rect.height,
      canvasHeight: el.querySelector("canvas")?.getBoundingClientRect().height,
    };
  });
}

async function expectWorldAndDockInStage(page: Page) {
  await expect
    .poll(() =>
      room(page).evaluate((stage) => {
        const game = stage.querySelector("canvas");
        const card = stage.querySelector(".restaurant-meal-dock");
        if (!game || !card) return false;
        const frame = stage.getBoundingClientRect();
        const contained = (el: Element) => {
          const rect = el.getBoundingClientRect();
          return (
            rect.x >= frame.x - 1 &&
            rect.right <= frame.right + 1 &&
            rect.y >= frame.y - 1 &&
            rect.bottom <= frame.bottom + 1
          );
        };
        return contained(card) && contained(game);
      }),
    )
    .toBe(true);
}

async function expectPaintedWorld(page: Page) {
  await expect
    .poll(() =>
      canvas(page).evaluate(async (canvas) => {
        if (!(canvas instanceof HTMLCanvasElement)) return 0;
        const sample = document.createElement("canvas");
        sample.width = sample.height = 24;
        const ctx = sample.getContext("2d");
        if (!ctx) return 0;
        await new Promise(requestAnimationFrame);
        // Phaser may use WebGL, so sample from a temporary 2D canvas.
        ctx.drawImage(canvas, 0, 0, 24, 24);
        const data = ctx.getImageData(0, 0, 24, 24).data;
        const colors = new Set<number>();
        for (let i = 0; i < data.length; i += 4)
          if (data[i + 3] > 0)
            colors.add((data[i] << 16) + (data[i + 1] << 8) + data[i + 2]);
        return colors.size;
      }),
    )
    .toBeGreaterThan(16);
}

test("solo meal uses a real chair and one Life debit, then resumes its receipt without a HUD jump", async ({
  page,
  isMobile,
}, info) => {
  test.setTimeout(75_000);
  await seed(page);
  await page.goto(preview);
  await expect(canvas(page)).toHaveAttribute(chairBadge, /,/u);
  const initial = await stageRect(page);
  const travel = await saved(page, travelKey);
  const v7 = await saved(page, v7Key);
  const before = await saved(page, walletKey);

  await sit(page, isMobile);
  await expect(dock(page)).toContainText("Bạn đã ngồi vào bàn.");
  await expectWorldAndDockInStage(page);
  expect(await stageRect(page)).toEqual(initial);
  await press(page, isMobile, "Gọi nhân viên");
  await expect(dock(page)).toContainText("Thực đơn");
  await expectWorldAndDockInStage(page);
  expect(await stageRect(page)).toEqual(initial);
  await press(page, isMobile, /Một đĩa sủi cảo/iu);
  await press(page, isMobile, "Nhận món");
  await expect(canvas(page)).toHaveAttribute("data-pilot-plate", "dumplings");
  await press(page, isMobile, "Ăn món đã gọi");
  await expect(canvas(page)).toHaveAttribute("data-pilot-plate", "empty");
  await press(page, isMobile, "Xin tính tiền");
  await expect(pay(page)).toBeEnabled();
  await expect(dock(page)).toContainText(/Ví Life: 65 CNY/u);
  expect(await saved(page, walletKey)).toBe(before);
  expect(await stageRect(page)).toEqual(initial);

  await press(page, isMobile, "Thanh toán 18 CNY");
  await expect(dock(page)).toContainText(/Đã thanh toán: 18 CNY/u);
  await expect(dock(page)).toContainText(/Ví Life: 47 CNY/u);
  const paid = await saved(page, visitKey);
  const {
    meal: { id },
  } = JSON.parse(paid!);
  const after = await saved(page, walletKey);
  const receipt = `life-expense-dining-${id}`;
  expect(JSON.parse(after!).inventory).toEqual({
    ...JSON.parse(before!).inventory,
    fen: 4700,
    applied: ["life-wage-test", receipt],
    wallet: [opening(6500), { id: receipt, deltaFen: -1800, afterFen: 4700 }],
  });
  expect(await saved(page, travelKey)).toBe(travel);
  expect(await saved(page, v7Key)).toBe(v7);
  expect(await stageRect(page)).toEqual(initial);
  await expectWorldAndDockInStage(page);
  await expectPaintedWorld(page);
  await room(page).screenshot({
    path: info.outputPath("life-paid-dumplings.png"),
    scale: "css",
  });

  await page.reload();
  await sit(page, isMobile);
  await expect(dock(page)).toContainText(/Đã thanh toán: 18 CNY/u);
  await expect(pay(page)).toHaveCount(0);
  expect(await saved(page, walletKey)).toBe(after);
  expect(await saved(page, visitKey)).toBe(paid);
  expect(await saved(page, travelKey)).toBe(travel);
  expect(await saved(page, v7Key)).toBe(v7);
});

test("a prior unpaid bill cannot use the Travel balance when the Life balance is too low", async ({
  page,
  isMobile,
}) => {
  await seed(page, 1700, true);
  await page.goto(preview);
  const keys = [walletKey, visitKey, travelKey, v7Key];
  const before = await Promise.all(keys.map((key) => saved(page, key)));
  await sit(page, isMobile);
  await expect(dock(page)).toContainText(/Ví Life: 17 CNY/u);
  await expect(dock(page).getByRole("alert")).toContainText(/không đủ tiền/iu);
  await expect(pay(page)).toBeDisabled();
  expect(await Promise.all(keys.map((key) => saved(page, key)))).toEqual(
    before,
  );
});

test("ordinary Life play does not expose the private dining preview", async ({
  page,
}) => {
  await seed(page);
  await page.goto(route);
  await expect(canvas(page)).toHaveAttribute("data-scene", world);
  await expect(canvas(page)).not.toHaveAttribute(chairBadge, /./u);
  await expect(dock(page)).toHaveCount(0);
  expect(await saved(page, visitKey)).toBeNull();
});
