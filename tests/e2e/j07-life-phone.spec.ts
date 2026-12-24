import { expect, test, type Locator, type Page } from "@playwright/test";
import { preview as vitePreview } from "vite";
import {
  hotelFixtureHeight,
  hotelInterior,
} from "../../apps/web/src/hotel-interior.ts";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { worldById } from "../../packages/core/content.ts";
import {
  applyLogistics,
  claimLogisticsWage,
} from "../../apps/web/src/life-logistics-storage.ts";
import {
  commitMarketAppointment,
  marketAppointmentKey,
} from "../../apps/web/src/life-market-appointment-storage.ts";
import {
  readRestaurantInvitation,
  restaurantInvitationKey,
  writeRestaurantInvitation,
} from "../../apps/web/src/life-restaurant-invitation-storage.ts";
import { marketAppointment } from "../../packages/core/life-market-appointment.ts";
import type { Point } from "../../packages/core/world.ts";
import { clearWordCard } from "./helpers/life-object.ts";

const profileKey = "lingotrip:life:character:v1:china";
const clockKey = "lingotrip:life:clock:v1:china";
const walletKey = "lingotrip:life:wallet:v1:china";
const noteKey = "lingotrip:life:event:v1:china:wang-help-note";
const walkKey = "lingotrip:life:walk:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const londonKey = "lingotrip:rpg:inventory:london:v1";
const protectedKeys = [
  profileKey,
  clockKey,
  walletKey,
  walkKey,
  travelKey,
  londonKey,
];
const base = "/?life=walk&destination=china&life-clock=preview";
const preview = base + "&life-phone=preview";
const phoneButton = (page: Page) =>
  page.getByRole("button", { name: "Điện thoại", exact: true });
const phone = (page: Page) =>
  page.getByRole("dialog", { name: "Điện thoại Life", exact: true });
const message = (page: Page) =>
  phone(page).getByRole("article", {
    name: "Tin nhắn từ Vương Lệ",
    exact: true,
  });
const clock = (page: Page) => page.getByLabel("Thời gian trong game");
const canvas = (page: Page) =>
  page.getByRole("region", { name: "Khu đi thử Life" }).locator("canvas");
const read = (page: Page, keys: string[]) =>
  page.evaluate((names) => names.map((key) => localStorage.getItem(key)), keys);
const hotel = hotelInterior(worldById.get("hotel")!);
const fixture = (id: string) => {
  const result = hotel.entities.find((entity) => entity.id === id);
  if (!result) throw Error(`Missing hotel entity ${id}`);
  return result;
};

async function seedHotel(page: Page) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(
    (records) => {
      for (const [key, value] of Object.entries(records))
        if (localStorage.getItem(key) === null)
          localStorage.setItem(key, JSON.stringify(value));
    },
    {
      [profileKey]: {
        version: 1,
        revision: 1,
        character: {
          destination: "china",
          look: "traveler-male",
          role: "hospitality",
          beginning: "settling",
          goal: "career",
          name: "Lữ khách An",
        },
      },
      [walkKey]: {
        version: 1,
        walk: { world: "hotel", position: { x: 3.7, y: 4 } },
      },
      [clockKey]: {
        version: 1,
        destination: "china",
        clock: { version: 1, elapsedMinutes: 2 * 1440 + 17 * 60 + 30 },
      },
      [travelKey]: "unchanged-travel-beijing",
      [londonKey]: "unchanged-travel-london",
    },
  );
}

async function press(control: Locator, mobile: boolean) {
  if (mobile) await control.tap();
  else await control.click();
}

async function tapScene(page: Page, mobile: boolean, target: Point, lift = 0) {
  const view = canvas(page);
  await expect(view).toHaveAttribute("data-scene", "hotel");
  await expect(view).toHaveAttribute("data-camera-zoom", /\d/u);
  await view.scrollIntoViewIfNeeded();
  const projected = layerProject(target);
  await expect
    .poll(() =>
      view.evaluate(async (el) => {
        const frame = () => {
          const rect = el.getBoundingClientRect();
          return [
            el.dataset.cameraX,
            el.dataset.cameraY,
            el.dataset.cameraZoom,
            rect.x,
            rect.y,
          ].join(",");
        };
        const before = frame();
        for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
        return frame() === before;
      }),
    )
    .toBe(true);
  const position = await view.evaluate(
    (el, { projected, lift }) => {
      const box = el.getBoundingClientRect();
      const zoom = Number(el.dataset.cameraZoom);
      return {
        x:
          box.x +
          box.width / 2 +
          (projected.x - Number(el.dataset.cameraX)) * zoom,
        y:
          box.y +
          box.height / 2 +
          (projected.y - lift - Number(el.dataset.cameraY)) * zoom,
      };
    },
    { projected, lift },
  );
  await clearWordCard(page, position);
  expect(
    await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.tagName,
      position,
    ),
  ).toBe("CANVAS");
  if (mobile) await page.touchscreen.tap(position.x, position.y);
  else await page.mouse.click(position.x, position.y);
}

async function walkTo(page: Page, mobile: boolean, point: Point) {
  await tapScene(page, mobile, point);
  await expect
    .poll(
      async () => {
        const walk = JSON.parse(
          (await read(page, [walkKey]))[0] ?? "null",
        )?.walk;
        return walk?.world === "hotel"
          ? Math.hypot(walk.position.x - point.x, walk.position.y - point.y)
          : Infinity;
      },
      { timeout: 15_000 },
    )
    .toBeLessThan(0.24);
}

async function openPhone(page: Page, mobile: boolean) {
  await press(phoneButton(page), mobile);
  await expect(phone(page)).toBeVisible();
}

const phoneTest = test.extend<{
  wpeOrigin: { origin: string; disconnect: () => Promise<void> } | undefined;
}>({
  wpeOrigin: async ({ browserName }, use) => {
    if (browserName !== "webkit") {
      await use(undefined);
      return;
    }
    // WPE Linux aborts reload before the service worker under Playwright's
    // setOffline emulation. Serve the same build on a disposable real origin
    // and shut down only that origin at the disconnect step instead.
    const { httpServer } = await vitePreview({
      configFile: false,
      build: { outDir: "dist" },
      preview: { host: "127.0.0.1", port: 0, strictPort: true },
    });
    const address = httpServer.address();
    if (!address || typeof address === "string") {
      httpServer.close();
      throw Error("No disposable WebKit test port");
    }
    const origin = `http://127.0.0.1:${address.port}`;
    const disconnect = async () => {
      if (!httpServer.listening) return;
      await new Promise<void>((resolve, reject) => {
        httpServer.close((err) => (err ? reject(err) : resolve()));
        if ("closeAllConnections" in httpServer)
          httpServer.closeAllConnections();
      });
    };
    try {
      await use({ origin, disconnect });
    } finally {
      await disconnect();
    }
  },
});

phoneTest(
  "the Life phone shows only Wang's earned next-day message, acknowledges once and reloads it offline",
  async ({ page, context, isMobile, browserName, wpeOrigin }, info) => {
    test.setTimeout(130_000);
    await seedHotel(page);
    await page.goto(
      wpeOrigin ? new URL(preview, wpeOrigin.origin).href : preview,
    );
    await expect(canvas(page)).toHaveAttribute("data-scene", "hotel");
    await expect(clock(page)).toContainText("17:30");
    const untouched = await read(page, protectedKeys);
    await openPhone(page, isMobile);
    await expect(phone(page)).toContainText("Bạn chưa có tin nhắn nào.");
    await expect(message(page)).toHaveCount(0);
    await press(
      phone(page).getByRole("button", { name: "Lịch", exact: true }),
      isMobile,
    );
    const calendar = phone(page).getByRole("region", {
      name: "Lịch Life",
      exact: true,
    });
    await expect(calendar).toContainText("14:00");
    await expect(calendar).toContainText("18:00");
    expect(await read(page, protectedKeys)).toEqual(untouched);
    await page.keyboard.press("Escape");
    await expect(phone(page)).not.toBeVisible();
    await expect(phoneButton(page)).toBeFocused();
    expect(await read(page, [noteKey])).toEqual([null]);

    const wallet = page.getByRole("region", { name: "Ví Life" });
    await press(
      wallet.getByRole("button", { name: "Mở ví Life", exact: true }),
      isMobile,
    );
    const wang = fixture("wang");
    await tapScene(page, isMobile, wang, hotelFixtureHeight(wang.id) + 8);
    const training = page.getByRole("dialog", {
      name: "Thực hành với Vương Lệ",
    });
    for (const name of [
      "Nhận ca thực hành",
      "Bắt đầu hội thoại",
      /tôi đã đặt một phòng/,
      /tra thông tin đặt phòng theo tên của tôi/,
      "Nhận tiền công",
    ] as const) {
      await press(
        training.getByRole("button", { name, exact: typeof name === "string" }),
        isMobile,
      );
    }
    await expect
      .poll(async () => {
        const [paidWallet] = await read(page, [walletKey]);
        return JSON.parse(paidWallet ?? "null")?.inventory;
      })
      .toMatchObject({
        fen: 800,
        applied: ["life-wage-hotel-wang-training-d3-s840"],
      });
    await press(
      training.getByRole("button", { name: "Đóng", exact: true }),
      isMobile,
    );
    await openPhone(page, isMobile);
    // Even after the wage proof exists, the inbox must remain empty that day.
    await expect(phone(page)).toContainText("Bạn chưa có tin nhắn nào.");
    expect(await read(page, [noteKey])).toEqual([null]);
    await press(
      phone(page).getByRole("button", { name: "Đóng", exact: true }),
      isMobile,
    );

    const wait = page.getByRole("button", { name: "Chờ 15 phút", exact: true });
    await press(wait, isMobile);
    await expect(clock(page)).toContainText("17:45");
    await press(wait, isMobile);
    const confirm = page.getByRole("button", {
      name: "Xác nhận chờ",
      exact: true,
    });
    // At the shift boundary the clock asks explicitly before the wait is saved.
    await expect(confirm).toBeVisible();
    await press(confirm, isMobile);
    await expect(clock(page)).toContainText("18:00");
    await press(
      page.getByRole("button", {
        name: "Chờ đến ca làm tiếp theo",
        exact: true,
      }),
      isMobile,
    );
    await expect(clock(page)).toContainText(/Ngày 4.*14:00/u);

    const afterTrainingAndWait = await read(page, protectedKeys);
    await openPhone(page, isMobile);
    await expect(message(page)).toContainText("我房间的浴室没有热水。");
    await expect(message(page)).toContainText(
      "Phòng tắm trong phòng tôi không có nước nóng.",
    );
    const markRead = message(page).getByRole("button", {
      name: "Đánh dấu đã đọc",
      exact: true,
    });
    await expect(markRead).toBeEnabled();
    expect(await read(page, [noteKey])).toEqual([null]);
    await press(markRead, isMobile);
    await expect(markRead).toHaveCount(0);
    await expect(message(page)).toContainText("Đã đọc");
    const [marker] = await read(page, [noteKey]);
    expect(JSON.parse(marker!)).toEqual({ version: 1, read: true });
    expect(await read(page, protectedKeys)).toEqual(afterTrainingAndWait);
    if (browserName === "chromium")
      await phone(page).screenshot({
        path: info.outputPath("life-phone-inbox.png"),
        scale: "css",
      });
    await press(
      phone(page).getByRole("button", { name: "Đóng", exact: true }),
      isMobile,
    );
    await expect(phoneButton(page)).toBeFocused();

    // The original hotel object shares this same acknowledgment.
    await walkTo(page, isMobile, { x: 6.15, y: 3.95 });
    await walkTo(page, isMobile, { x: 8.85, y: 3.43 });
    const assistance = fixture("room-assistance");
    await tapScene(
      page,
      isMobile,
      assistance,
      hotelFixtureHeight(assistance.id) + 8,
    );
    await expect
      .poll(
        async () => {
          const [stored] = await read(page, [walkKey]);
          const point = JSON.parse(stored ?? "null")?.walk?.position;
          return point
            ? Math.hypot(point.x - assistance.x, point.y - assistance.y)
            : Infinity;
        },
        { timeout: 15_000 },
      )
      .toBeLessThan(1.35);
    await expect(
      page.getByRole("region", { name: "Lời nhắn của Vương Lệ" }),
    ).toHaveCount(0);
    expect(await read(page, [noteKey])).toEqual([marker]);

    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.reload();
    await expect
      .poll(() =>
        page.evaluate(() => Boolean(navigator.serviceWorker.controller)),
      )
      .toBe(true);
    await expect(canvas(page)).toHaveAttribute("data-scene", "hotel");
    const offlineBaseline = await read(page, protectedKeys);
    if (wpeOrigin) {
      await wpeOrigin.disconnect();
      await expect(fetch(wpeOrigin.origin)).rejects.toThrow();
    } else await context.setOffline(true);
    try {
      const navigation = await page.reload();
      if (wpeOrigin) {
        expect(navigation?.status()).toBe(200);
        expect(
          await page.evaluate(() =>
            Boolean(navigator.serviceWorker.controller),
          ),
        ).toBe(true);
      } else {
        expect(navigation?.fromServiceWorker()).toBe(true);
        await expect
          .poll(() => page.evaluate(() => navigator.onLine))
          .toBe(false);
      }
      await expect(canvas(page)).toHaveAttribute("data-scene", "hotel");
      await openPhone(page, isMobile);
      await expect(message(page)).toContainText("Đã đọc");
      await expect(message(page)).toContainText("我房间的浴室没有热水。");
      await expect(markRead).toHaveCount(0);
      expect(await read(page, protectedKeys)).toEqual(offlineBaseline);
      expect(await read(page, [noteKey])).toEqual([marker]);
    } finally {
      if (!wpeOrigin) await context.setOffline(false);
    }
  },
);

test("phone preview does not appear without its flag or in the London journey", async ({
  page,
}) => {
  await seedHotel(page);
  await page.goto(base);
  await expect(canvas(page)).toHaveAttribute("data-scene", "hotel");
  await expect(phoneButton(page)).toHaveCount(0);
  const before = await read(page, [
    noteKey,
    clockKey,
    walletKey,
    travelKey,
    londonKey,
  ]);
  await page.goto(
    "/?life=walk&destination=uk&life-clock=preview&life-phone=preview",
  );
  // London can intentionally show character setup when no UK Life profile exists.
  await expect(page.locator("main")).toBeVisible();
  await expect(phoneButton(page)).toHaveCount(0);
  expect(
    await read(page, [noteKey, clockKey, walletKey, travelKey, londonKey]),
  ).toEqual(before);
});

test("phone calendar projects an accepted dinner from canonical saves without remotely changing it", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(75_000);
  const scope = {
    mode: "life",
    destination: "china",
    preview: true,
    world: "market",
    role: "logistics",
  } as const;
  const saves = new Map<string, string>();
  const io = {
    getItem: (key: string) => saves.get(key) ?? null,
    setItem: (key: string, value: string) => void saves.set(key, value),
  };
  const locks = {
    request: async (_: string, callback: () => unknown) => callback(),
  } as Pick<LockManager, "request">;
  // Produce a supported historical save with the same work, meetup and
  // consent writers as the app. Do not register actions or expose test hooks
  // in the browser. The phone must be a read-only projection of this fixture.
  await applyLogistics(scope, { type: "accept", at: "sun" }, 1, io, locks);
  await applyLogistics(
    scope,
    {
      type: "label",
      at: "packing-station",
      choice: "daily-salt",
    },
    1,
    io,
    locks,
  );
  await applyLogistics(scope, { type: "handoff", at: "sun" }, 1, io, locks);
  expect(await claimLogisticsWage(scope, 1, io, locks)).toBe("paid");

  const at = (minute: number) =>
    io.setItem(
      clockKey,
      JSON.stringify({
        version: 1,
        destination: "china",
        clock: { version: 1, elapsedMinutes: 2 * 1440 + minute },
      }),
    );
  const near = () => ({
    actor: marketAppointment.actor,
    player: marketAppointment.player,
    settled: true,
  });
  at(11 * 60 + 45);
  expect(
    await commitMarketAppointment(
      scope,
      {
        type: "accept",
        day: 3,
        slot: 735,
      },
      () => true,
      io,
      locks,
    ),
  ).toBe(true);
  at(12 * 60 + 15);
  expect(
    await commitMarketAppointment(
      scope,
      {
        type: "meet",
        day: 3,
        expectedSlot: 735,
      },
      () => true,
      io,
      locks,
      near,
    ),
  ).toBe(true);
  const offered = readRestaurantInvitation(scope, io);
  expect(offered.state).toBe("offered");
  if (offered.state !== "offered") throw Error("Dinner offer unavailable");
  const accepted = await writeRestaurantInvitation(
    scope,
    {
      type: "accept",
      offer: offered.offer,
    },
    io,
    locks,
    near,
  );
  expect(accepted.state).toBe("saved");
  at(18 * 60 + 15);
  io.setItem(
    profileKey,
    JSON.stringify({
      version: 1,
      revision: 1,
      character: {
        destination: "china",
        look: "traveler-male",
        role: "logistics",
        beginning: "settling",
        goal: "career",
        name: "Lữ khách An",
      },
    }),
  );
  io.setItem(
    walkKey,
    JSON.stringify({
      version: 1,
      walk: { world: "hotel", position: { x: 3.7, y: 4 } },
    }),
  );
  io.setItem(travelKey, JSON.stringify("untouched-travel"));
  await page.addInitScript(
    (entries) => {
      for (const [key, value] of entries)
        if (localStorage.getItem(key) === null)
          localStorage.setItem(key, value);
    },
    [...saves],
  );
  await page.goto(preview);
  await expect(canvas(page)).toHaveAttribute("data-scene", "hotel");
  const persistent = [
    restaurantInvitationKey,
    marketAppointmentKey,
    walletKey,
    travelKey,
  ];
  const before = await read(page, persistent);
  const calendar = phone(page).getByRole("region", {
    name: "Lịch Life",
    exact: true,
  });
  const openCalendar = async () => {
    await openPhone(page, isMobile);
    await press(
      phone(page).getByRole("button", { name: "Lịch", exact: true }),
      isMobile,
    );
    await expect(calendar).toContainText(
      "Bữa tối với Tôn Mỹ tại nhà hàng: ngày 3, 18:30–19:15.",
    );
  };
  const closePhone = () =>
    press(
      phone(page).getByRole("button", { name: "Đóng", exact: true }),
      isMobile,
    );
  await openCalendar();
  await expect(calendar).toContainText("Đã lên lịch.");
  await expect(calendar.getByRole("button")).toHaveCount(0);
  expect(await read(page, persistent)).toEqual(before);
  await closePhone();
  const wait = page.getByRole("button", { name: "Chờ 15 phút", exact: true });
  for (const time of ["18:30", "18:45", "19:00", "19:15"]) {
    await press(wait, isMobile);
    await expect(clock(page)).toContainText(time);
    if (time === "18:30") {
      await openCalendar();
      await expect(calendar).toContainText("Đã đến giờ hẹn.");
      expect(await read(page, persistent)).toEqual(before);
      await closePhone();
    }
  }
  await openCalendar();
  await expect(calendar).toContainText("Đã qua giờ hẹn.");
  expect(await read(page, persistent)).toEqual(before);
});
