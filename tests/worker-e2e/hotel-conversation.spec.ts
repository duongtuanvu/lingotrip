import { expect, test } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";

test("hotel receptionist handles checkout correction and both check-in choices", async ({
  page,
}, info) => {
  await page.addInitScript(
    (p) => localStorage.setItem("lingotrip:profile:v1", JSON.stringify(p)),
    fresh("hotel"),
  );
  await page.goto("/?mode=travel");
  await page.getByRole("button", { name: "Tương tác quanh đây" }).click();
  await page.getByRole("button", { name: "Vương Lệ", exact: true }).click();
  const card = page.getByRole("region", { name: "Nhận phòng tại khách sạn" });
  await card.getByRole("button", { name: "Bắt đầu hội thoại" }).click();
  await card
    .getByRole("button", { name: /muốn làm thủ tục trả phòng/ })
    .click();
  await expect(card).toContainText("Bạn cần nói mình đến nhận phòng");
  await card.getByRole("button", { name: "Thử lại" }).click();
  await card.getByRole("button", { name: /tôi đã đặt một phòng/ }).click();
  await page.screenshot({ path: info.outputPath("hotel-choices.png") });
  await card.getByRole("button", { name: /theo tên của tôi/ }).click();
  await expect(card).toContainText("Bạn đã nhờ lễ tân tìm phòng theo tên");
  await card.getByRole("button", { name: "Chơi lại hội thoại" }).click();
  await card.getByRole("button", { name: /tôi đã đặt một phòng/ }).click();
  await card
    .getByRole("button", { name: /email xác nhận đặt phòng của tôi/ })
    .click();
  await expect(card).toContainText("Bạn đã đưa lễ tân email xác nhận");
  await expect(card.getByRole("textbox")).toHaveCount(0);
});
