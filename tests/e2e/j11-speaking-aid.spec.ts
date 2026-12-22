import { enterBeijingFromHome } from "./helpers/enter-public-world.ts";
import { expect, test } from "@playwright/test";
import { board } from "./helpers/life-object.ts";

test("a beginner without a Chinese voice can read the hotel role-play before choosing a reply", async ({
  page,
  isMobile,
}, info) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  // A returning beginner at the front desk, during a real Wednesday shift.
  // Only travel to the desk is preloaded; every dialogue action uses the actual app.
  await page.addInitScript(() => {
    // Exercise an empty local voice catalogue regardless of the CI host's voices.
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: { getVoices: () => [] },
    });
    if (!window.SpeechSynthesisUtterance)
      Object.defineProperty(window, "SpeechSynthesisUtterance", {
        configurable: true,
        value: class {},
      });
    localStorage.setItem(
      "lingotrip:life:character:v1:china",
      JSON.stringify({
        version: 1,
        revision: 1,
        character: {
          destination: "china",
          look: "traveler-male",
          role: "hospitality",
          beginning: "settling",
          goal: "career",
          name: "Minh Anh",
        },
      }),
    );
    localStorage.setItem(
      "lingotrip:life:walk:v1:china",
      JSON.stringify({
        version: 1,
        walk: { world: "hotel", position: { x: 3.7, y: 4 } },
      }),
    );
    localStorage.setItem(
      "lingotrip:life:clock:v1:china",
      JSON.stringify({
        version: 1,
        destination: "china",
        clock: { version: 1, elapsedMinutes: 2 * 1440 + 14 * 60 },
      }),
    );
  });
  await enterBeijingFromHome(page);
  const game = board(page);
  await expect(game).toHaveAttribute("data-world3d", "hotel");
  await page
    .getByRole("navigation", { name: "Thanh công cụ Life" })
    .getByRole("button", { name: "Ví", exact: true })
    .click();
  const wallet = page.getByRole("dialog", { name: "Ví Life", exact: true });
  await wallet.getByRole("button", { name: "Mở ví Life", exact: true }).click();
  await wallet.getByRole("button", { name: "Đóng", exact: true }).click();
  await game.scrollIntoViewIfNeeded();
  const hits = async () =>
    JSON.parse((await game.getAttribute("data-world-hits")) || "{}") as Record<
      string,
      [number, number]
    >;
  await expect.poll(async () => (await hits()).wang).toBeDefined();
  const [x, y] = (await hits()).wang;
  const bounds = (await game.boundingBox())!;
  if (isMobile) await page.touchscreen.tap(bounds.x + x, bounds.y + y);
  else await page.mouse.click(bounds.x + x, bounds.y + y);
  const dialog = page.getByRole("dialog", { name: "Thực hành với Vương Lệ" });
  await dialog.getByRole("button", { name: "Nhận ca thực hành" }).click();
  await dialog.getByRole("button", { name: "Bắt đầu hội thoại" }).click();
  const card = dialog.getByRole("region", { name: "Nhận phòng tại khách sạn" });
  await card.getByText("Nghe lại lượt nói", { exact: true }).click();
  await card
    .getByRole("button", { name: "Nghe lời nhân vật", exact: true })
    .click();
  await expect(card.getByRole("status")).toContainText(
    "chưa tìm thấy giọng đọc phù hợp",
  );
  await page.screenshot({ path: info.outputPath("offline-reader.png") });
  const toggle = card.getByRole("checkbox", { name: "Phiên âm" });
  await expect(toggle).toBeVisible();
  await expect(toggle).not.toBeChecked();
  await toggle.check();
  await expect(
    card.getByText("Nín hǎo, nín yǒu yùdìng ma?", { exact: true }),
  ).toBeVisible();
  await expect(
    card.getByRole("button", { name: /tôi đã đặt một phòng/u }),
  ).toContainText("Nín hǎo, wǒ yùdìng le yì jiān fáng.");
  await card.locator(".conversation-active-line").scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("reading-on.png") });
  await card
    .getByRole("button", { name: /tôi muốn làm thủ tục trả phòng/u })
    .click();
  await expect(
    card.getByText("Nín shì xiǎng bànlǐ rùzhù, háishi xiǎng bànlǐ tuìfáng?", {
      exact: true,
    }),
  ).toBeVisible();
  await card.getByRole("button", { name: "Thử lại", exact: true }).click();
  await card.getByRole("button", { name: /tôi đã đặt một phòng/u }).click();
  await expect(
    card.getByText("Qǐngwèn, nín yǒu yùdìng quèrèn yóujiàn ma?", {
      exact: true,
    }),
  ).toBeVisible();
  await toggle.uncheck();
  await expect(card.locator('[lang="zh-Latn"]')).toHaveCount(0);
  await card
    .getByRole("button", { name: /tra thông tin đặt phòng theo tên của tôi/u })
    .click();
  await expect(
    dialog.getByRole("button", { name: "Nhận tiền công", exact: true }),
  ).toBeEnabled();
});
