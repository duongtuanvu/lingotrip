import { expect, test } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";

test("the hotel board opens the new checkout phrase and switches to luggage storage", async ({
  page,
}) => {
  await page.addInitScript((profile) => {
    if (!localStorage.getItem("lingotrip:profile:v1"))
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(profile));
  }, fresh("hotel"));
  await page.goto("/?mode=travel");
  await page.getByRole("button", { name: "Tương tác quanh đây" }).click();
  await page
    .getByRole("button", { name: "Bảng dịch vụ khách sạn", exact: true })
    .click();
  const card = page.getByRole("region", { name: "Thẻ từ đã xuất bản" });
  await expect(card).toContainText("tuìfáng");
  await expect(card).toContainText(
    "Chúng tôi sẽ trả phòng lúc 10 giờ sáng mai.",
  );
  await page
    .getByRole("combobox", { name: /Từ tại điểm này/ })
    .selectOption("hotel-store-luggage");
  await expect(card).toContainText("jìcún");
  await expect(card).toContainText("hai chiếc va li");
});
