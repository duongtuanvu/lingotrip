import {
  applyLogistics,
  claimLogisticsWage,
} from "../../apps/web/src/life-logistics-storage.ts";
import { expect, test, type Page } from "@playwright/test";
import { clearWordCard } from "./helpers/life-object.ts";

const world = "restaurant";
const seat = "restaurant-seat-1";
const chairBadge = "data-life-restaurant-seat-badge";
const companion = "data-life-dinner-companion";
const flags =
  "/?life=walk&destination=china&life-restaurant-companion=preview&life-clock=preview";
const walletKey = "lingotrip:life:wallet:v1:china";
const clockKey = "lingotrip:life:clock:v1:china";
const meetingKey = "lingotrip:life:event:v1:china:sun-market-appointment";
const invitationKey = "lingotrip:life:event:v1:china:sun-restaurant-invitation";
const room = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" });
const canvas = (page: Page) => room(page).locator("canvas");
const dock = (page: Page) =>
  page.getByRole("region", { name: "Bữa ăn tại nhà hàng" });
const dialogue = (page: Page) =>
  page.getByRole("region", { name: "Trò chuyện cùng Tôn Mỹ" });
const button = (region: ReturnType<Page["getByRole"]>, name: string) =>
  region.getByRole("button", { name, exact: true });

async function press(button: ReturnType<Page["getByRole"]>, mobile: boolean) {
  if (mobile) await button.tap();
  else await button.click();
}

async function seed(page: Page, time: number, accepted = true) {
  // B02A covers attending I08 and receiving the invitation via real gameplay.
  // B02B starts from the same verified source/time on a fresh profile to test
  // arriving at dinner without replaying the whole market sequence.
  const context = {
    destination: "china",
    world: "market",
    role: "logistics",
  } as const;
  const data = new Map<string, string>();
  const io = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
  const locks = {
    request: async (_: string, action: () => unknown) => action(),
  } as Pick<LockManager, "request">;
  await applyLogistics(context, { type: "accept", at: "sun" }, 1, io, locks);
  await applyLogistics(
    context,
    { type: "label", at: "packing-station", choice: "daily-salt" },
    1,
    io,
    locks,
  );
  await applyLogistics(context, { type: "handoff", at: "sun" }, 1, io, locks);
  expect(await claimLogisticsWage(context, 1, io, locks)).toBe("paid");
  expect(data.has(walletKey)).toBe(true);

  const source = {
    sourceDay: 1,
    day: 3,
    slot: 12 * 60 + 15,
    rescheduled: false,
  };
  const records = {
    "lingotrip:life:character:v1:china": {
      version: 1,
      revision: 1,
      character: {
        name: "An",
        destination: "china",
        role: "logistics",
        goal: "career",
        beginning: "settling",
        look: "traveler-male",
      },
    },
    "lingotrip:life:walk:v1:china": {
      version: 1,
      walk: { world, position: { x: 2.41, y: 3.49 } },
    },
    [clockKey]: {
      version: 1,
      destination: "china",
      clock: { version: 1, elapsedMinutes: 2 * 1440 + time },
    },
    [meetingKey]: { version: 1, stage: "met", ...source },
    ...(accepted
      ? {
          [invitationKey]: {
            version: 1,
            source,
            day: 3,
            minuteOfDay: 18 * 60 + 30,
            stage: "planned",
            decidedAt: 2 * 1440 + source.slot,
          },
        }
      : {}),
  };
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(
    (records) => {
      for (const [key, value] of records)
        if (localStorage.getItem(key) === null)
          localStorage.setItem(key, value);
    },
    [
      ...data,
      ...Object.entries(records).map(
        ([key, value]) => [key, JSON.stringify(value)] as const,
      ),
    ],
  );
  await page.goto(flags);
  await expect(canvas(page)).toHaveAttribute("data-scene", world);
}

const read = (page: Page, keys: string[]) =>
  page.evaluate((keys) => keys.map((key) => localStorage.getItem(key)), keys);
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

test("at 18:30 Tôn Mỹ appears by the other chair and chats in Chinese and Vietnamese without spending money or time", async ({
  page,
  isMobile,
}, info) => {
  const keys = [walletKey, clockKey, meetingKey, invitationKey];
  await seed(page, 18 * 60 + 30);
  await expect(canvas(page)).toHaveAttribute(companion, "sun");
  const before = await read(page, keys);
  const bounds = await stageRect(page);
  await sit(page, isMobile);
  await expect(canvas(page)).toHaveAttribute(companion, "sun");
  expect(await stageRect(page)).toEqual(bounds);
  await press(button(dock(page), "Trò chuyện với Tôn Mỹ"), isMobile);
  await expect(dialogue(page)).toBeVisible();
  await press(button(dialogue(page), "Hỏi món Tôn Mỹ thích"), isMobile);
  await expect(dialogue(page)).toContainText(/sủi cảo/iu);
  await expect(dialogue(page)).toContainText("饺子");
  expect(await read(page, keys)).toEqual(before);
  expect(await stageRect(page)).toEqual(bounds);
  await room(page).screenshot({
    path: info.outputPath("life-dinner-with-sun.png"),
    scale: "css",
  });
});

for (const [reason, time, accepted] of [
  ["early at 18:29", 18 * 60 + 29, true],
  ["late at 19:15", 19 * 60 + 15, true],
  ["not accepted at 18:30", 18 * 60 + 30, false],
] as const) {
  test(`Tôn Mỹ is absent when the visit is ${reason}`, async ({
    page,
    isMobile,
  }) => {
    await seed(page, time, accepted);
    const keys = [walletKey, clockKey, meetingKey, invitationKey];
    const before = await read(page, keys);
    await sit(page, isMobile);
    await expect(canvas(page)).not.toHaveAttribute(companion, "sun");
    await expect(button(dock(page), "Trò chuyện với Tôn Mỹ")).toHaveCount(0);
    await expect(dialogue(page)).toHaveCount(0);
    expect(await read(page, keys)).toEqual(before);
  });
}
