import { expect, test } from "@playwright/test";

for (const { label, hair, outfit, id } of [
  {
    label: "Chibi nữ",
    hair: "tied",
    outfit: "office",
    id: "female-tied-office",
  },
  {
    label: "Chibi nam",
    hair: "swept",
    outfit: "casual",
    id: "male-swept-casual",
  },
]) {
  test(`Life plays the approved ${id} atlas and retains it after reload`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/?life=create&destination=china");
    const studio = page.getByRole("region", { name: "Tạo nhân vật" });
    await studio.getByLabel("Tên hiển thị").fill("An");
    await studio.getByRole("radio", { name: label }).check();
    await studio.getByLabel("Hoàn cảnh khởi đầu").selectOption("settling");
    await studio.getByLabel("Kiểu tóc").selectOption(hair);
    await studio
      .getByRole("combobox", { name: "Trang phục" })
      .selectOption(outfit);
    await studio.getByRole("button", { name: "Lưu nhân vật mới" }).click();
    await expect(studio.getByRole("status")).toHaveText(
      "Đã lưu nhân vật trên thiết bị này.",
    );
    await studio
      .getByRole("link", { name: "Đi thử với nhân vật đã lưu" })
      .click();
    const life = page.getByRole("region", { name: "Khu đi thử Life" });
    const canvas = life.locator("canvas");
    await expect(canvas).toHaveAttribute("data-life-appearance", id, {
      timeout: 15_000,
    });
    await expect(canvas).toHaveAttribute("data-player-display-height", "97.0");
    const dimensions = await page.evaluate(async (name) => {
      const img = new Image();
      img.src = `/art/life-wardrobe-walk-hd/${name}.webp`;
      await img.decode();
      return [img.naturalWidth, img.naturalHeight];
    }, id);
    expect(dimensions).toEqual([1344, 1280]);
    for (const [key, direction] of [
      ["ArrowRight", "side-right"],
      ["ArrowLeft", "side-left"],
    ]) {
      await page.keyboard.down(key);
      try {
        await expect(canvas).toHaveAttribute("data-facing", direction);
        await expect(canvas).toHaveAttribute("data-player-pose", /^walk:/);
        await expect(canvas).toHaveAttribute(
          "data-player-display-height",
          "97.0",
        );
      } finally {
        await page.keyboard.up(key);
      }
      await expect(canvas).toHaveAttribute("data-player-pose", "idle");
    }
    await page.reload();
    await expect(canvas).toHaveAttribute("data-life-appearance", id);
    await expect(canvas).toHaveAttribute("data-player-display-height", "97.0");
  });
}
