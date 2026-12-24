import { expect, test } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";

for (const lighting of ["standard", "lit", "cartoon"] as const) {
  test(`the ${lighting} market can recover the lost bag and reload before one reward`, async ({
    page,
    isMobile,
  }) => {
    test.setTimeout(60_000);
    const profile = fresh("market");
    profile.settings.reducedMotion = true;
    await page.addInitScript((profile) => {
      if (!localStorage.getItem("lingotrip:profile:v1"))
        localStorage.setItem("lingotrip:profile:v1", JSON.stringify(profile));
    }, profile);
    await page.goto(
      lighting === "lit"
        ? "/?layered=market&marketLayout=polish&marketLight=aisle"
        : lighting === "cartoon"
          ? "/?visual-style=cartoon"
          : "/?mode=travel",
    );
    const canvas = page
      .getByRole("region", { name: "Thế giới trò chơi" })
      .locator("canvas");
    await expect(canvas).toHaveAttribute("data-market-layout", "polish");
    if (lighting === "cartoon")
      await expect(canvas).toHaveAttribute("data-market-cartoon", "v1");
    if (lighting === "lit")
      await expect(canvas).toHaveAttribute("data-market-aisle-light", "baked");
    const close = async () =>
      page.getByRole("button", { name: "Đóng", exact: true }).click();
    const approach = async (name: string) => {
      await page
        .getByRole("button", { name: "Tương tác quanh đây", exact: true })
        .click();
      await page
        .getByRole("dialog", { name: "Tương tác quanh đây" })
        .getByRole("button", { name, exact: true })
        .click();
      const dialog = page.getByRole("dialog", { name, exact: true });
      await expect(dialog).toBeVisible();
      return dialog;
    };
    const capture = async (phase: string) => {
      const out = process.env.LINGOTRIP_QUEST_EVIDENCE;
      if (out)
        await page.screenshot({
          path: `${out}/${isMobile ? "375" : "desktop"}-${lighting}-market-${phase}.jpg`,
          type: "jpeg",
          quality: 73,
        });
    };
    await expect(await approach("Tiểu Hà")).toContainText(
      "tìm chiếc túi giấy gần lối đi",
    );
    await close();
    await page.getByRole("button", { name: "Nhiệm vụ", exact: true }).click();
    const local = page.getByRole("region", { name: "Nhiệm vụ quanh đây" });
    await local
      .getByRole("button", { name: "Nhận nhiệm vụ quanh đây" })
      .click();
    await expect(local).toContainText("túi giấy");
    await close();
    await expect(await approach("Tiểu Hà")).toContainText("mang lại cho tôi");
    await close();
    const bag = await approach("Túi giấy của quầy");
    await expect(bag).toContainText("Bạn đã nhặt được một chiếc túi giấy.");
    await capture("pickup");
    await close();
    await page.reload();
    await expect(canvas).toHaveAttribute("data-market-layout", "polish");
    if (lighting === "cartoon")
      await expect(canvas).toHaveAttribute("data-market-cartoon", "v1");
    if (lighting === "lit")
      await expect(canvas).toHaveAttribute("data-market-aisle-light", "baked");
    await expect(await approach("Tiểu Hà")).toContainText(
      "Cảm ơn bạn đã mang chiếc túi giấy về quầy.",
    );
    await capture("handoff");
    await close();
    await page
      .getByRole("button", { name: "Túi đồ và hộ chiếu", exact: true })
      .click();
    const items = page.getByRole("dialog");
    await expect(
      items.getByText("Bưu thiếp khu phố", { exact: true }),
    ).toHaveCount(1);
    await expect(
      items.getByText("Túi giấy của quầy", { exact: true }),
    ).toHaveCount(0);
  });
}
