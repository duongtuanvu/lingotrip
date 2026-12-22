import { expect, test, type Page } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";

async function openQuests(page: Page) {
  await page.getByRole("button", { name: "Nhiệm vụ", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Nhiệm vụ", exact: true }),
  ).toBeVisible();
}

async function guideStep(page: Page, label: string) {
  await page
    .getByRole("region", { name: "Mục tiêu đang làm" })
    .getByRole("button", { name: label, exact: true })
    .click();
}

async function reply(
  page: Page,
  scenario: string,
  first: string,
  second: string,
) {
  const card = page.getByRole("region", { name: scenario, exact: true });
  await card.getByRole("button", { name: "Bắt đầu hội thoại" }).click();
  await card.getByRole("button", { name: new RegExp(first, "i") }).click();
  await card.getByRole("button", { name: new RegExp(second, "i") }).click();
  await expect(card.getByRole("status")).toContainText("Bạn đã hoàn thành");
  await card.getByRole("button", { name: "Xem nhiệm vụ", exact: true }).click();
}

test("P4 completes the arrival quest through real NPCs and portals, then keeps its unique badge", async ({
  page,
}, info) => {
  test.setTimeout(100_000);
  if (info.project.name === "mobile")
    await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/?mode=travel");
  await openQuests(page);
  await page
    .getByRole("button", { name: "Chọn tuyến Ngày đầu ở Bắc Kinh" })
    .click();
  const current = page.getByRole("region", { name: "Mục tiêu đang làm" });
  await expect(current).toContainText("Mục tiêu 1/4");
  await guideStep(page, "Gặp Lý Mai");
  const airport = page.getByRole("region", { name: "Hỏi nơi nhận hành lý" });
  await airport.getByRole("button", { name: "Bắt đầu hội thoại" }).click();
  await airport.getByRole("button", { name: /mua vé máy bay/i }).click();
  await expect(airport.getByRole("heading")).toContainText("Bạn cần nói rõ");
  await expect(
    airport.getByRole("button", { name: "Xem nhiệm vụ" }),
  ).toHaveCount(0);
  await airport.getByRole("button", { name: "Thử lại" }).click();
  await airport
    .getByRole("button", { name: /tôi có thể lấy hành lý/i })
    .click();
  await airport
    .getByRole("button", { name: /tôi sẽ đi xem màn hình/i })
    .click();
  await airport.getByRole("button", { name: "Xem nhiệm vụ" }).click();
  await expect(current).toContainText("Mục tiêu 2/4");
  await expect(
    page.getByRole("button", { name: "Đóng", exact: true }),
  ).toBeInViewport({ ratio: 1 });
  await page.screenshot({ path: info.outputPath("quest-route.png") });
  await page.reload();
  await openQuests(page);
  await expect(current).toContainText("Mục tiêu 2/4");

  await guideStep(page, "Xuống Airport Express");
  // Reopen the mission panel only after the scene transition completes.
  await expect(page.locator("[data-world]")).toHaveAttribute(
    "data-world",
    "dongzhimen",
  );
  await openQuests(page);
  await guideStep(page, "Gặp Hà Bình");
  await reply(
    page,
    "Mua vé tàu điện",
    "mua một vé tàu điện",
    "vé tàu điện này giá bao nhiêu tiền",
  );
  await expect(current).toContainText("Mục tiêu 3/4");

  await guideStep(page, "Ra phố Đông Thành");
  await expect(page.locator("[data-world]")).toHaveAttribute(
    "data-world",
    "dongcheng",
  );
  await openQuests(page);
  await guideStep(page, "Gặp Lý Văn");
  await reply(
    page,
    "Hỏi đường đến cửa hàng",
    "có cửa hàng tiện lợi không",
    "đến giao lộ trước rồi rẽ phải",
  );
  await expect(current).toContainText("Mục tiêu 4/4");

  await guideStep(page, "Đến khách sạn");
  await expect(page.locator("[data-world]")).toHaveAttribute(
    "data-world",
    "hotel",
  );
  await openQuests(page);
  await guideStep(page, "Gặp Vương Lệ");
  await reply(
    page,
    "Nhận phòng tại khách sạn",
    "tôi đã đặt một phòng",
    "theo tên của tôi",
  );
  await expect(page.getByText("Lữ khách tự tin", { exact: false })).toHaveCount(
    1,
  );
  await expect(page.getByText("4/4 mục tiêu", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Chọn tuyến Ngày đầu ở Bắc Kinh" }),
  ).toHaveCount(0);
  await page.reload();
  await openQuests(page);
  await expect(page.getByText("Lữ khách tự tin", { exact: false })).toHaveCount(
    1,
  );
  expect(
    await page.locator("body").evaluate((el) => el.scrollWidth),
  ).toBeLessThanOrEqual(
    await page.locator("body").evaluate((el) => el.clientWidth),
  );
});

const otherRoutes = [
  {
    title: "Một buổi đi ăn và mua sắm",
    start: "restaurant",
    badge: "Bạn của khu phố",
    stops: [
      [
        "Gặp Cao Giai",
        "Gọi món tại quán ăn",
        "tôi muốn gọi một bát mì bò",
        "thêm một cốc trà nóng",
      ],
      ["Về ngõ Hutong", "hutong"],
      ["Đi chợ địa phương", "market"],
      [
        "Gặp Tôn Mỹ",
        "Mua táo ở chợ",
        "mua hai quả táo",
        "tổng giá của hai quả táo này",
      ],
      ["Về ngõ Hutong", "hutong"],
      ["Về phố Đông Thành", "dongcheng"],
      ["Vào cửa hàng tiện lợi", "convenience"],
      [
        "Gặp Kiều Tân",
        "Trả hàng ở cửa hàng tiện lợi",
        "trả lại chai nước này",
        "đổi sang một chai trà không đường",
      ],
    ],
  },
  {
    title: "Dạo hồ và thăm phố cổ",
    start: "beihai",
    badge: "Nhà khám phá lịch sự",
    stops: [
      [
        "Gặp Marta",
        "Hỏi về chuyến đi thuyền",
        "tôi muốn đi thuyền trên hồ",
        "chỉ vị trí bến thuyền",
      ],
      ["Đến khu Cố Cung", "palace"],
      [
        "Gặp Hứa Lan",
        "Chuẩn bị tham quan Cố Cung",
        "tôi đã đặt lịch tham quan rồi",
        "đến đâu để kiểm vé",
      ],
      ["Về công viên Bắc Hải", "beihai"],
      ["Về phố Đông Thành", "dongcheng"],
      ["Vào ngõ Hutong", "hutong"],
      [
        "Gặp Trần Tú",
        "Xin phép chụp ảnh ở Hutong",
        "chụp một tấm ảnh cánh cửa này",
        "tôi chỉ chụp cánh cửa",
      ],
    ],
  },
] as const;

for (const route of otherRoutes) {
  test("finishes guided route: " + route.title, async ({ page }) => {
    test.setTimeout(110_000);
    await page.addInitScript((p) => {
      if (!localStorage.getItem("lingotrip:profile:v1"))
        localStorage.setItem("lingotrip:profile:v1", JSON.stringify(p));
    }, fresh(route.start));
    await page.goto("/?mode=travel");
    await openQuests(page);
    await page
      .getByRole("button", { name: "Chọn tuyến " + route.title })
      .click();
    for (const [button, dest, first, second] of route.stops) {
      await guideStep(page, button);
      if (first && second) await reply(page, dest, first, second);
      else {
        await expect(page.locator("[data-world]")).toHaveAttribute(
          "data-world",
          dest,
        );
        await openQuests(page);
      }
    }
    await expect(page.getByText(route.badge, { exact: false })).toHaveCount(1);
    await expect(page.getByText("3/3 mục tiêu", { exact: true })).toBeVisible();
  });
}

test("quest selection works in the current session when storage is blocked", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key: string, value: string) {
      if (key === "lingotrip:quests:v1")
        throw new Error("Blocked for this test");
      return set.call(this, key, value);
    };
  });
  await page.goto("/?mode=travel");
  await openQuests(page);
  await page
    .getByRole("button", { name: "Chọn tuyến Ngày đầu ở Bắc Kinh" })
    .click();
  await expect(
    page.getByRole("region", { name: "Mục tiêu đang làm" }),
  ).toContainText("Mục tiêu 1/4");
  await expect(
    page.getByText("Tiến độ nhiệm vụ chỉ lưu trong phiên này."),
  ).toBeVisible();
});
