import { enterBeijingFromHome } from "./helpers/enter-public-world.ts";
import { expect, test, type Locator } from "@playwright/test";
import { atScene, canvas, keys, read } from "./helpers/j11-hospitality.ts";

test("a new receptionist can open a missing wallet without losing a completed conversation", async ({
  page,
  isMobile,
}, info) => {
  test.setTimeout(240_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await enterBeijingFromHome(page);
  const studio = page.getByRole("region", { name: "Tạo nhân vật" });
  await studio.getByLabel("Tên hiển thị").fill("Minh An");
  await studio.getByLabel("Nghề nghiệp").selectOption("hospitality");
  await studio.getByLabel("Hoàn cảnh khởi đầu").selectOption("settling");
  await studio.getByRole("button", { name: "Lưu nhân vật mới" }).click();
  await studio.getByRole("link", { name: "Vào LingoTrip Life" }).click();
  await atScene(page, "hotel");
  const quest = page.getByRole("complementary", { name: "Nhiệm vụ hiện tại" });
  await expect(quest).toContainText("xem lịch Life");
  const activate = async (el: Locator) => {
    if (isMobile) {
      await el.tap();
      return;
    }
    await el.focus();
    await page.keyboard.press("Enter");
  };
  await activate(
    page
      .getByRole("navigation", { name: "Thanh công cụ Life" })
      .getByRole("button", { name: "Menu", exact: true }),
  );
  const menu = page.getByRole("dialog", { name: "Menu", exact: true });
  await activate(
    menu.getByRole("button", { name: "Đồng hồ và lịch làm việc" }),
  );
  await activate(
    menu.getByRole("button", { name: "Chờ đến ca làm tiếp theo", exact: true }),
  );
  await expect(menu.getByLabel("Thời gian trong game")).toContainText(
    /Ngày 3.*14:00/u,
  );
  await activate(menu.getByRole("button", { name: "Đóng", exact: true }));
  await expect(quest).toContainText("Vương Lệ");
  const board = canvas(page);
  const talk = async () => {
    await board.scrollIntoViewIfNeeded();
    await expect(board).toHaveAttribute("data-world3d", "hotel", {
      timeout: 30_000,
    });
    const point = () =>
      board.evaluate(
        (el) =>
          JSON.parse(el.dataset.worldHits ?? "{}").wang as
            | [number, number]
            | undefined,
      );
    await expect.poll(point, { timeout: 20_000 }).toBeDefined();
    const [x, y] = (await point())!;
    if (isMobile) await board.tap({ position: { x, y } });
    else await board.click({ position: { x, y } });
  };
  await talk();
  const dialog = page.getByRole("dialog", { name: "Thực hành với Vương Lệ" });
  await expect(dialog).toBeVisible({ timeout: 80_000 });
  for (const name of [
    "Nhận ca thực hành",
    "Bắt đầu hội thoại",
    /tôi đã đặt một phòng/u,
    /tra thông tin đặt phòng theo tên của tôi/u,
  ]) {
    await activate(
      dialog.getByRole("button", { name, exact: typeof name === "string" }),
    );
  }
  expect(await read(page, keys.wallet)).toBeNull();
  const claim = dialog.getByRole("button", {
    name: "Nhận tiền công",
    exact: true,
  });
  await expect(claim).toHaveCount(0);
  const open = dialog.getByRole("button", { name: "Mở ví Life", exact: true });
  await open.scrollIntoViewIfNeeded();
  await expect(open).toBeInViewport();
  await activate(open);
  await expect
    .poll(async () => (await read(page, keys.wallet))?.inventory.fen)
    .toBe(0);
  await claim.scrollIntoViewIfNeeded();
  await expect(claim).toBeInViewport();
  await activate(claim);
  await expect(
    dialog.getByRole("status").filter({ hasText: /Đã nhận.*8,00\s*CNY/u }),
  ).toBeVisible();
  await expect
    .poll(async () => (await read(page, keys.wallet))?.inventory.wallet.length)
    .toBe(1);
  await page.screenshot({ path: info.outputPath("reception-first-wage.png") });
  await page.reload();
  await atScene(page, "hotel");
  await talk();
  await expect(dialog).toContainText("Bạn đã nhận tiền công cho ca này.");
  await expect(claim).toHaveCount(0);
  expect((await read(page, keys.wallet)).inventory.fen).toBe(800);
});
