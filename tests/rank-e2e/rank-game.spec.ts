import { enterBeijingFromHome } from "../e2e/helpers/enter-public-world.ts";
import { test, expect, type Page } from "@playwright/test";
import { pickWorld3d } from "../e2e/helpers/world3d-input.ts";
async function login(page: Page) {
  // Authentication UI is independent. The real browser receives the real HttpOnly session cookie.
  const email = "player-" + crypto.randomUUID() + "@local.test",
    password = "Local-only testing phrase 248";
  const statuses = await page.evaluate(
    async ({ email, password }) => {
      const out = [];
      for (const name of ["register", "login"]) {
        const r = await fetch("/api/v1/auth/" + name, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        out.push(r.status);
      }
      return out;
    },
    { email, password },
  );
  expect(statuses).toEqual([200, 200]);
}
async function openQuest(page: Page) {
  await page.getByRole("button", { name: "Nhiệm vụ", exact: true }).click();
}
async function guide(page: Page, name: string) {
  await page
    .getByRole("region", { name: "Mục tiêu đang làm" })
    .getByRole("button", { name, exact: true })
    .click();
}
async function startRoute(page: Page) {
  await openQuest(page);
  await page
    .getByRole("button", { name: "Chọn tuyến Ngày đầu ở Bắc Kinh" })
    .click();
  await guide(page, "Gặp Lý Mai");
}
async function enterLife(page: Page) {
  await enterBeijingFromHome(page);
  await page.getByLabel("Tên hiển thị").fill("Thảo");
  await page.getByLabel("Hoàn cảnh khởi đầu").selectOption("arrival");
  await page.getByRole("button", { name: "Lưu nhân vật mới" }).click();
  await page.getByRole("link", { name: "Vào LingoTrip Life" }).click();
}
test("four real NPCs, three area transitions and an enrolled itinerary credit the signed-in player, not the wallet", async ({
  page,
}, info) => {
  await page.goto("/?mode=travel");
  await login(page);
  await startRoute(page);
  const stops = [
    [
      "Hỏi nơi nhận hành lý",
      "tôi có thể lấy hành lý",
      "tôi sẽ đi xem màn hình",
      "Xuống Airport Express",
      "dongzhimen",
      "Gặp Hà Bình",
    ],
    [
      "Mua vé tàu điện",
      "mua một vé tàu điện",
      "vé tàu điện này giá bao nhiêu tiền",
      "Ra phố Đông Thành",
      "dongcheng",
      "Gặp Lý Văn",
    ],
    [
      "Hỏi đường đến cửa hàng",
      "có cửa hàng tiện lợi không",
      "đến giao lộ trước rồi rẽ phải",
      "Đến khách sạn",
      "hotel",
      "Gặp Vương Lệ",
    ],
    [
      "Nhận phòng tại khách sạn",
      "tôi đã đặt một phòng",
      "theo tên của tôi",
      "",
      "",
      "",
    ],
  ];
  for (const [scenario, a, b, portal, world, next] of stops) {
    const card = page.getByRole("region", { name: scenario, exact: true });
    await card.getByRole("button", { name: "Bắt đầu hội thoại" }).click();
    await card.getByRole("button", { name: new RegExp(a, "i") }).click();
    await expect(
      card.getByText("+5 XP xếp hạng", { exact: true }),
    ).toBeVisible();
    await card.getByRole("button", { name: new RegExp(b, "i") }).click();
    await expect(
      card.getByText((next ? "+15" : "+35") + " XP xếp hạng", { exact: true }),
    ).toBeVisible();
    await card.getByRole("button", { name: "Xem nhiệm vụ" }).click();
    if (next) {
      await guide(page, portal);
      await expect(page.locator("[data-world]")).toHaveAttribute(
        "data-world",
        world,
        { timeout: 30_000 },
      );
      await openQuest(page);
      await guide(page, next);
    }
  }
  await expect(page.getByText("4/4 mục tiêu", { exact: true })).toBeVisible();
  // The leaderboard is not placed in Home, the HUD, the wallet or Flashcards.
  await enterLife(page);
  await expect(page.getByRole("button", { name: "Bảng xếp hạng" })).toHaveCount(
    0,
  );
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  const menu = page.getByRole("dialog", { name: "Menu", exact: true });
  await menu.getByRole("button", { name: "Bảng xếp hạng" }).click();
  const own = menu.getByText(/Bạn: hạng \d+ · 100 XP/);
  await expect(own).toBeVisible();
  await menu.getByRole("button", { name: "Toàn thời gian" }).click();
  await expect(own).toBeVisible();
  await expect(
    menu.getByRole("button", { name: "Toàn thời gian" }),
  ).toHaveAttribute("aria-pressed", "true");
  expect(
    (await menu.getByRole("button", { name: "Tuần này" }).boundingBox())!
      .height,
  ).toBeGreaterThanOrEqual(44);
  expect(await menu.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
  await page.screenshot({ path: info.outputPath("rank-menu.png") });
  expect((await menu.innerText()).includes("@local.test")).toBe(false);
});
test("guest plays through projected 3D NPC without rank writes", async ({
  page,
  isMobile,
}) => {
  const rankPosts: string[] = [];
  page.on("request", (r) => {
    if (r.method() === "POST" && r.url().includes("/rank/"))
      rankPosts.push(r.url());
  });
  await page.goto("/?mode=travel");
  await pickWorld3d(
    page,
    page.getByRole("region", { name: "Thế giới trò chơi" }).locator("canvas"),
    "mei",
    isMobile,
  );
  const card = page.getByRole("region", { name: "Hỏi nơi nhận hành lý" });
  await card.getByRole("button", { name: "Bắt đầu hội thoại" }).click();
  await card.getByRole("button", { name: /tôi có thể lấy hành lý/i }).click();
  await card.getByRole("button", { name: /tôi sẽ đi xem màn hình/i }).click();
  await expect(
    card.getByRole("heading", { name: "Bạn đã hỏi được cách tìm băng chuyền" }),
  ).toBeVisible();
  expect(rankPosts).toEqual([]);
  await expect(card.getByText(/XP xếp hạng/)).toHaveCount(0);
});
test("disconnect after first verified answer finishes locally and reconnect does not replay it", async ({
  page,
  context,
}) => {
  await page.goto("/?mode=travel");
  await login(page);
  await startRoute(page);
  const card = page.getByRole("region", { name: "Hỏi nơi nhận hành lý" });
  await card.getByRole("button", { name: "Bắt đầu hội thoại" }).click();
  await card.getByRole("button", { name: /tôi có thể lấy hành lý/i }).click();
  await expect(card.getByText("+5 XP xếp hạng", { exact: true })).toBeVisible();
  await context.setOffline(true);
  await card.getByRole("button", { name: /tôi sẽ đi xem màn hình/i }).click();
  await expect(
    card.getByRole("heading", { name: "Bạn đã hỏi được cách tìm băng chuyền" }),
  ).toBeVisible();
  await expect(card.getByText(/Không xác nhận được điểm/)).toBeVisible();
  await context.setOffline(false);
  const board = await page.request.get("/api/v1/rank/leaderboard?period=all");
  expect((await board.json()).data.own.xp).toBe(5);
  // Replaying deliberately still requires visible choices. Previously acknowledged
  // turns are skipped for XP; only the fresh, online second choice is transmitted.
  await card.getByRole("button", { name: "Chơi lại hội thoại" }).click();
  await card.getByRole("button", { name: /tôi có thể lấy hành lý/i }).click();
  await card.getByRole("button", { name: /tôi sẽ đi xem màn hình/i }).click();
  await expect(
    card.getByText("+15 XP xếp hạng", { exact: true }),
  ).toBeVisible();
  expect(
    (
      await (
        await page.request.get("/api/v1/rank/leaderboard?period=all")
      ).json()
    ).data.own.xp,
  ).toBe(20);
  // A session revoked mid-dialogue cannot earn from the next click.
  await card.getByRole("button", { name: "Chơi lại hội thoại" }).click();
  expect(
    await page.evaluate(
      async () =>
        (await fetch("/api/v1/auth/logout", { method: "POST" })).status,
    ),
  ).toBe(204);
  await card.getByRole("button", { name: /tôi có thể lấy hành lý/i }).click();
  await expect(card.getByText(/Phiên đăng nhập đã hết/)).toBeVisible();
});

test("Life hotel role-play earns verified dialogue XP; retry and fictional wages do not mint shift XP", async ({
  page,
  isMobile,
}) => {
  await enterBeijingFromHome(page);
  await login(page);
  const studio = page.getByRole("region", { name: "Tạo nhân vật" });
  await studio.getByLabel("Tên hiển thị").fill("Linh");
  await studio.getByLabel("Nghề nghiệp").selectOption("hospitality");
  await studio.getByLabel("Hoàn cảnh khởi đầu").selectOption("settling");
  await studio.getByRole("button", { name: "Lưu nhân vật mới" }).click();
  await studio.getByRole("link", { name: "Vào LingoTrip Life" }).click();
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  const menu = page.getByRole("dialog", { name: "Menu", exact: true });
  await menu.getByRole("button", { name: "Đồng hồ và lịch làm việc" }).click();
  await menu
    .getByRole("button", { name: "Chờ đến ca làm tiếp theo", exact: true })
    .click();
  await expect(menu.getByLabel("Thời gian trong game")).toContainText(
    /Ngày 3.*14:00/u,
  );
  await menu.getByRole("button", { name: "Đóng", exact: true }).click();
  await pickWorld3d(
    page,
    page.locator("canvas[data-world3d=hotel]"),
    "wang",
    isMobile,
  );
  const dialog = page.getByRole("dialog", { name: "Thực hành với Vương Lệ" });
  await dialog.getByRole("button", { name: "Nhận ca thực hành" }).click();
  const card = dialog.getByRole("region", { name: "Nhận phòng tại khách sạn" });
  await card.getByRole("button", { name: "Bắt đầu hội thoại" }).click();
  await card
    .getByRole("button", { name: /tôi muốn làm thủ tục trả phòng/u })
    .click();
  await card.getByRole("button", { name: "Thử lại", exact: true }).click();
  await card.getByRole("button", { name: /tôi đã đặt một phòng/u }).click();
  await expect(card.getByText("+5 XP xếp hạng", { exact: true })).toHaveCount(
    0,
  );
  await card
    .getByRole("button", { name: /tra thông tin đặt phòng theo tên của tôi/u })
    .click();
  await expect(
    card.getByText("+15 XP xếp hạng", { exact: true }),
  ).toBeVisible();
  await dialog.getByRole("button", { name: "Mở ví Life", exact: true }).click();
  await dialog
    .getByRole("button", { name: "Nhận tiền công", exact: true })
    .click();
  await expect(dialog.getByText(/Đã nhận.*8,00\s*CNY/u)).toBeVisible();
  const row = await page.request.get("/api/v1/rank/leaderboard?period=all");
  expect((await row.json()).data.own.xp).toBe(15);
});

test("a new office worker reschedules a meeting at the actual desk and returns to the coworker for +40 only once", async ({
  page,
  isMobile,
}) => {
  await enterBeijingFromHome(page);
  await login(page);
  const studio = page.getByRole("region", { name: "Tạo nhân vật" });
  await studio.getByLabel("Tên hiển thị").fill("An");
  await studio.getByLabel("Nghề nghiệp").selectOption("office");
  await studio.getByLabel("Hoàn cảnh khởi đầu").selectOption("settling");
  await studio.getByRole("button", { name: "Lưu nhân vật mới" }).click();
  await studio.getByRole("link", { name: "Vào LingoTrip Life" }).click();
  const canvas = page.locator("canvas[data-world3d=beijing-life-office]");
  const go = async (id: string) => pickWorld3d(page, canvas, id, isMobile);
  const ly = page.getByRole("region", { name: "Lý Mai", exact: true }),
    board = page.getByRole("region", {
      name: "Bảng lịch phòng họp",
      exact: true,
    });
  await go("life-office-coworker");

  await ly.getByRole("button", { name: "Nhận yêu cầu dời cuộc họp" }).click();
  await expect(ly).toContainText("Bạn hãy đến bảng lịch");
  await ly.getByRole("button", { name: "Quay lại văn phòng" }).click();
  await go("life-office-meeting-board");
  await board.getByRole("button", { name: "Xem lịch phòng họp" }).click();
  await board
    .getByRole("button", { name: /Chọn phòng họp 201 lúc 16:00/ })
    .click();
  await expect(board.getByRole("status")).toContainText("đã có người đặt");
  await board
    .getByRole("button", { name: /Chọn phòng họp 302 lúc 16:00/ })
    .click();
  await expect(board).toContainText("Bạn hãy báo lại");
  await page.reload();
  await go("life-office-coworker");

  await ly.getByRole("button", { name: /并预订了201号会议室/ }).click();
  await expect(ly.getByRole("status")).toContainText("đã đặt phòng họp 302");
  let report = await page.request.get("/api/v1/rank/leaderboard");
  expect((await report.json()).data.own).toBe(null);
  await ly.getByRole("button", { name: /并预订了302号会议室/ }).click();
  await expect(
    page.getByText("+40 XP xếp hạng", { exact: true }),
  ).toBeVisible();
  await page.reload();
  await go("life-office-coworker");
  await page
    .getByRole("button", { name: "Xem công việc", exact: true })
    .click();
  await expect(ly).toContainText("Cuộc họp sẽ diễn ra lúc 16:00");
  await expect(
    ly.getByRole("button", { name: "Nhận yêu cầu dời cuộc họp" }),
  ).toHaveCount(0);
  report = await page.request.get("/api/v1/rank/leaderboard?period=week");
  expect((await report.json()).data.own.xp).toBe(40);
});

test("an open in-game rank menu rechecks the real session when optional account identity changes", async ({
  page,
}) => {
  await enterLife(page);
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  const menu = page.getByRole("dialog", { name: "Menu", exact: true });
  const rank = menu.getByRole("button", { name: "Bảng xếp hạng" });
  const signal = () =>
    page.evaluate(() =>
      window.dispatchEvent(new Event("lingotrip:account-changed")),
    );
  // An event without a live server account must not unlock the control.
  await signal();
  await expect(rank).toHaveCount(0);
  await login(page);
  await signal();
  await rank.click();
  await expect(menu.getByText("Bạn chưa có XP trong kỳ này.")).toBeVisible();
  expect(
    await page.evaluate(
      async () =>
        (await fetch("/api/v1/auth/logout", { method: "POST" })).status,
    ),
  ).toBe(204);
  await signal();
  await expect(rank).toHaveCount(0);
  await expect(menu.getByText("Bạn chưa có XP trong kỳ này.")).toHaveCount(0);
});
