import { expect, test } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";

const paths = [
  {
    scene: "dongzhimen",
    npc: "Hà Bình",
    title: "Mua vé tàu điện",
    wrong: "tôi muốn trả lại vé tàu điện này",
    correction: "Bạn cần nói rõ mình muốn mua vé",
    right: "mua một vé tàu điện đi ga Tây Đơn",
    first: "vé tàu điện này giá bao nhiêu tiền",
    firstEnd: "Bạn đã hỏi được cách xem giá vé",
    second: "đi ga Tây Đơn có cần đổi tuyến không",
    secondEnd: "Bạn đã nhờ nhân viên chỉ tuyến tàu",
  },
  {
    scene: "dongcheng",
    npc: "Lý Văn",
    title: "Hỏi đường đến cửa hàng",
    wrong: "gần đây có ga tàu điện không",
    correction: "Bạn cần nói rõ địa điểm muốn tìm",
    right: "gần đây có cửa hàng tiện lợi không",
    first: "đến giao lộ trước rồi rẽ phải",
    firstEnd: "Bạn đã xác nhận hướng đi",
    second: "bên cạnh cửa hàng tiện lợi đó là cửa hàng gì",
    secondEnd: "Bạn đã tìm được một điểm mốc",
  },
  {
    scene: "restaurant",
    npc: "Cao Giai",
    title: "Gọi món tại quán ăn",
    wrong: "tôi muốn thanh toán hóa đơn",
    correction: "Bạn cần gọi món trước",
    right: "gọi một bát mì bò",
    first: "gọi thêm một cốc trà nóng",
    firstEnd: "Bạn đã gọi mì bò và trà nóng",
    second: "tôi chưa gọi đồ uống",
    secondEnd: "Bạn đã gọi một bát mì bò",
  },
  {
    scene: "convenience",
    npc: "Kiều Tân",
    title: "Trả hàng ở cửa hàng tiện lợi",
    wrong: "mua thêm một chai nước",
    correction: "Bạn cần nói rõ mình muốn trả hàng",
    right: "trả lại chai nước này",
    first: "đổi sang một chai trà không đường",
    firstEnd: "Bạn đã hỏi cách đổi chai nước",
    second: "tôi nhận lại khoản tiền này",
    secondEnd: "Bạn đã hỏi cách nhận lại tiền",
  },
  {
    scene: "market",
    npc: "Tôn Mỹ",
    title: "Mua táo ở chợ",
    wrong: "mua hai quả lê",
    correction: "Bạn cần nói đúng loại trái cây",
    right: "mua hai quả táo",
    first: "tổng giá của hai quả táo này",
    firstEnd: "Bạn đã hỏi tổng giá của hai quả táo",
    second: "hai quả táo này vào túi",
    secondEnd: "Bạn đã nhờ người bán cho táo vào túi",
  },
  {
    scene: "beihai",
    npc: "Marta",
    title: "Hỏi về chuyến đi thuyền",
    wrong: "tôi muốn bơi trong hồ",
    correction: "Bạn cần nói mình muốn đi thuyền",
    right: "tôi muốn đi thuyền trên hồ",
    first: "chỉ vị trí bến thuyền trên bản đồ",
    firstEnd: "Bạn đã nhờ Marta tìm bến thuyền",
    second: "xem có áo phao",
    secondEnd: "Bạn đã hỏi về áo phao trước chuyến đi",
  },
  {
    scene: "palace",
    npc: "Hứa Lan",
    title: "Chuẩn bị tham quan Cố Cung",
    wrong: "tôi chưa đặt lịch tham quan",
    correction: "Bạn cần nói rằng mình đã đặt lịch",
    right: "tôi đã đặt lịch tham quan rồi",
    first: "đến đâu để kiểm vé",
    firstEnd: "Bạn đã hỏi được nơi kiểm vé",
    second: "thuê thiết bị thuyết minh ở đâu",
    secondEnd: "Bạn đã hỏi nơi thuê thiết bị thuyết minh",
  },
  {
    scene: "hutong",
    npc: "Trần Tú",
    title: "Xin phép chụp ảnh ở Hutong",
    wrong: "vào sân nhà",
    correction: "Bạn cần xin phép chụp ảnh từ bên ngoài",
    right: "chụp một tấm ảnh cánh cửa này",
    first: "tôi chỉ chụp cánh cửa",
    firstEnd: "Bạn đã xin phép chụp ảnh cánh cửa",
    second: "tôi không chụp nữa",
    secondEnd: "Bạn đã chọn không chụp ảnh",
  },
] as const;

for (const route of paths) {
  test("plays both endings from " + route.scene, async ({ page }, info) => {
    if (info.project.name === "mobile")
      await page.setViewportSize({ width: 320, height: 640 });
    await page.addInitScript(
      (p) => localStorage.setItem("lingotrip:profile:v1", JSON.stringify(p)),
      fresh(route.scene),
    );
    await page.goto("/?mode=travel");
    const openNpc = async () => {
      await page.getByRole("button", { name: "Tương tác quanh đây" }).click();
      await page.getByRole("button", { name: route.npc, exact: true }).click();
    };
    await openNpc();
    const dialog = page.getByRole("dialog");
    const card = dialog.getByRole("region", { name: route.title });
    const pick = (name: string) =>
      card.getByRole("button", { name: new RegExp(name, "i") });
    await pick("Bắt đầu hội thoại").click();
    await pick(route.wrong).click();
    await expect(card.getByRole("heading")).toHaveText(route.correction);
    await pick("Thử lại").click();
    await pick(route.right).click();
    await expect(pick(route.first)).toBeInViewport({ ratio: 1 });
    await expect(pick(route.second)).toBeInViewport({ ratio: 1 });
    await page.screenshot({ path: info.outputPath(route.scene + ".png") });
    await pick(route.first).click();
    await expect(card.getByRole("heading")).toHaveText(route.firstEnd);
    await pick("Chơi lại hội thoại").click();
    await pick(route.right).click();
    await pick(route.second).click();
    await expect(card.getByRole("heading")).toHaveText(route.secondEnd);
    expect(
      await dialog.evaluate((element) => element.scrollWidth),
    ).toBeLessThanOrEqual(
      await dialog.evaluate((element) => element.clientWidth),
    );
    await page.getByRole("button", { name: "Đóng", exact: true }).click();
    await openNpc();
    await expect(pick("Bắt đầu hội thoại")).toBeVisible();
  });
}
