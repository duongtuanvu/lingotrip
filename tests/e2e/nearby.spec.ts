import { expect, test } from "@playwright/test";

test("nearby separates destinations from learning props and searches without accents", async ({
  page,
}) => {
  await page.goto("/?mode=travel");
  await page.getByRole("button", { name: "Tương tác quanh đây" }).click();
  const panel = page.getByRole("dialog");
  for (const label of ["Điểm khám phá", "Nhân vật", "Lối sang khu khác"])
    await expect(
      panel.getByRole("region", { name: label, exact: true }),
    ).toBeVisible();
  const filter = panel.getByRole("searchbox", { name: "Tìm điểm quanh đây" });
  await filter.fill("xyz");
  await expect(panel.getByRole("status")).toHaveText(
    "Không tìm thấy điểm phù hợp. Bạn hãy thử từ khác.",
  );
  await filter.fill("bien nhan hanh ly");
  await expect(
    panel.getByRole("region", { name: "Điểm khám phá" }),
  ).toBeVisible();
  await expect(
    panel.getByRole("region", { name: "Lối sang khu khác" }),
  ).toHaveCount(0);
  await panel
    .getByRole("button", { name: "Biển nhận hành lý", exact: true })
    .click();
  await expect(
    panel.getByRole("heading", { name: "Biển nhận hành lý", exact: true }),
  ).toBeVisible();
  await panel.getByRole("button", { name: "Tiếp tục chuyến đi" }).click();
  await page.getByRole("button", { name: "Tương tác quanh đây" }).click();
  await expect(filter).toHaveValue("");
});
