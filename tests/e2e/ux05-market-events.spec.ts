import { expect, test, type Page } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";

const stage = (page: Page) =>
  page.getByRole("region", { name: "Thế giới trò chơi" });
const nearby = (page: Page) =>
  page.getByRole("button", { name: "Tương tác quanh đây" });
const close = (page: Page) =>
  page.getByRole("button", { name: "Đóng", exact: true }).click();
async function boot(page: Page) {
  const p = fresh("market");
  p.settings.reducedMotion = true;
  await page.addInitScript((data) => {
    if (!localStorage.getItem("lingotrip:profile:v1"))
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(data));
  }, p);
  const polished = process.env.LINGOTRIP_MARKET_POLISH === "1";
  await page.goto(
    polished ? "/?layered=market&marketLayout=polish" : "/?layered=market",
  );
  if (polished)
    await expect(stage(page).locator("canvas")).toHaveAttribute(
      "data-market-layout",
      "polish",
    );
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    "layered",
  );
}
async function marketPoint(page: Page, name: string) {
  await nearby(page).click();
  await page.getByRole("button", { name, exact: true }).click();
  await expect(page.getByRole("dialog", { name, exact: true })).toBeVisible();
}
test("layered market chain: tasting unlocks a refill and a polite invitation across reload", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(55000);
  if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
  await boot(page);
  await marketPoint(page, "Giỏ trái cây theo mùa");
  await expect(
    page.getByRole("region", { name: "Chỉ dẫn nhiệm vụ" }),
  ).toHaveCount(0);
  await close(page);
  await marketPoint(page, "Bàn thử vị trái cây");
  await close(page);
  await marketPoint(page, "Thẻ thử trái cây");
  await close(page);
  await marketPoint(page, "Giỏ trái cây theo mùa");
  await expect(
    page.getByRole("region", { name: "Chỉ dẫn nhiệm vụ" }),
  ).toContainText("đã hết mẫu");
  await close(page);
  await marketPoint(page, "Giỏ mẫu thử ở chợ");
  await close(page);
  await page.reload();
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    "layered",
  );
  await marketPoint(page, "Giỏ mẫu thử ở chợ");
  await expect(page.getByRole("dialog")).toContainText("bày mẫu mới lên quầy");
  await close(page);
  await marketPoint(page, "Bàn thử vị trái cây");
  await close(page);
  await marketPoint(page, "Lời mời thử trái cây");
  const choices = page.getByRole("region", { name: "Câu hỏi của sự kiện" });
  await choices
    .getByRole("button", { name: "请问，一共多少钱？", exact: true })
    .click();
  await expect(choices).toContainText("hỏi tổng giá");
  await choices
    .getByRole("button", { name: "好啊，谢谢您！", exact: true })
    .click();
  await expect(choices).toContainText("cách cảm ơn lịch sự");
});

test("layered market chain: confirmed labels unlock weight and price checks", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(55000);
  if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
  await boot(page);
  const choices = page.getByRole("region", { name: "Câu hỏi của sự kiện" });
  await marketPoint(page, "Sạp gạo, muối và đường");
  await close(page);
  await marketPoint(page, "Túi hàng cần dán nhãn");
  await choices.getByRole("button", { name: "盐", exact: true }).click();
  await close(page);
  await marketPoint(page, "Túi hàng cần dán nhãn");
  await close(page);
  await marketPoint(page, "Sạp rau củ");
  await close(page);
  await marketPoint(page, "Phiếu cân rau củ");
  await choices
    .getByRole("button", { name: "麻烦您重新称半公斤胡萝卜。", exact: true })
    .click();
  await close(page);
  await marketPoint(page, "Cân ở quầy tính tiền");
  await expect(
    page.getByRole("region", { name: "Chỉ dẫn nhiệm vụ" }),
  ).toContainText("500 gam cà rốt");
  await close(page);
  await marketPoint(page, "Sạp trái cây");
  await close(page);
  await marketPoint(page, "Phiếu số lượng cam");
  await expect(choices).toHaveCount(0);
  await close(page);
  await marketPoint(page, "Bảng giá cam");
  await expect(page.getByRole("dialog")).toContainText("Mỗi quả cam giá 6 tệ");
  await close(page);
  await marketPoint(page, "Phiếu số lượng cam");
  await choices
    .getByRole("button", { name: "一共二十块钱。", exact: true })
    .click();
  await expect(choices).toContainText("2 × 6 = 12 tệ");
  await choices
    .getByRole("button", { name: "一共十二块钱。", exact: true })
    .click();
  await expect(choices).toContainText("tổng cộng 12 tệ");
});

test("layered market chain: returning a slip and a misplaced parcel earns a single thank-you postcard", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(55000);
  if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
  await boot(page);
  await marketPoint(page, "Cân ở quầy tính tiền");
  await close(page);
  await marketPoint(page, "Phiếu giao hàng bị rơi");
  await close(page);
  await marketPoint(page, "Bàn đóng gói");
  await close(page);
  await marketPoint(page, "Bàn đóng gói");
  await close(page);
  await marketPoint(page, "Túi đường giao nhầm");
  await expect(page.getByRole("dialog")).toContainText(
    "xin giao tới sạp đồ khô",
  );
  await close(page);
  await marketPoint(page, "Tôn Mỹ");
  await expect(
    page.getByRole("region", { name: "Chỉ dẫn nhiệm vụ" }),
  ).toHaveCount(0);
  await close(page);
  await marketPoint(page, "Sạp gạo, muối và đường");
  await expect(
    page.getByRole("region", { name: "Chỉ dẫn nhiệm vụ" }),
  ).toContainText("trả về đúng sạp đồ khô");
  await close(page);
  await marketPoint(page, "Tôn Mỹ");
  await close(page);
  await marketPoint(page, "Bưu thiếp Tôn Mỹ để lại");
  await close(page);
  await page.reload();
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    "layered",
  );
  await page.getByRole("button", { name: "Túi đồ và hộ chiếu" }).click();
  const items = page.getByRole("list", { name: "Vật phẩm mang theo" });
  await expect(
    items.getByText("Bưu thiếp khu phố", { exact: true }),
  ).toHaveCount(1);
  await expect(
    items.getByText("Biên nhận giao phiếu", { exact: true }),
  ).toHaveCount(1);
});
