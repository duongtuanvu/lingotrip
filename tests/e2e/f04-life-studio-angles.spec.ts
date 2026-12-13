import { expect, test } from "@playwright/test";
import { lifeWardrobeArt } from "../../apps/web/src/life-wardrobe-art.ts";

// These tests cover legacy sprite-sheet fallback on devices without the 3D model.
test.beforeEach(async ({ page }) => {
  await page.route("**/art/career/avatar.bin", (route) => route.abort());
});

const angles = [
  ["game-front", 0],
  ["front-diagonal", 1],
  ["side", 2],
  ["rear-diagonal", 3],
  ["back", 4],
] as const;
const models = [
  {
    base: "female",
    look: "traveler-female",
    radio: "Chibi nữ",
    hair: ["tied", "loose"],
    country: "china",
    name: "Minh An",
  },
  {
    base: "male",
    look: "traveler-male",
    radio: "Chibi nam",
    hair: ["swept", "cropped"],
    country: "uk",
    name: "Tuấn Anh",
  },
] as const;

for (const model of models) {
  test(`${model.radio}: every wardrobe combination decodes all views and saves the matching appearance`, async ({
    page,
  }, info) => {
    test.setTimeout(60_000);
    await page.goto(`/?life=create&destination=${model.country}`);
    const studio = page.getByRole("region", { name: "Tạo nhân vật" });
    const hairSelect = studio.getByRole("combobox", { name: "Kiểu tóc" });
    const outfitSelect = studio.getByRole("combobox", { name: "Trang phục" });
    const viewSelect = studio.getByLabel("Góc xem nhân vật");
    const save = studio.getByRole("button", { name: "Lưu nhân vật mới" });
    const saved = studio.getByRole("status");
    await studio.getByLabel("Tên hiển thị").fill(model.name);
    await studio.getByRole("radio", { name: model.radio }).check();
    let previousRevision = 0;

    for (const hair of model.hair) {
      for (const outfit of ["casual", "office"] as const) {
        const slug = `${model.base}-${hair}-${outfit}`;
        const expected = lifeWardrobeArt(model.look, hair, outfit);
        await hairSelect.selectOption(hair);
        await outfitSelect.selectOption(outfit);
        await viewSelect.selectOption("front");
        const portrait = studio.locator(
          `img[src$="/life-wardrobe/${slug}.webp"]`,
        );
        await expect(portrait).toBeVisible();
        await expect
          .poll(() =>
            portrait.evaluate((img: HTMLImageElement) => img.naturalWidth),
          )
          .toBeGreaterThan(0);

        for (const [angle, row] of angles) {
          await viewSelect.selectOption(angle);
          const atlas = studio
            .getByRole("img")
            .and(studio.locator(`[data-wardrobe-atlas="${slug}"]`));
          await expect(atlas).toBeVisible();
          await expect(atlas).toHaveAttribute("data-wardrobe-row", String(row));
          const painted = await atlas
            .locator("img")
            .evaluate(async (image: HTMLImageElement) => {
              await image.decode();
              const clip = image.parentElement!;
              const sprite = image.getBoundingClientRect();
              const viewport = clip.getBoundingClientRect();
              return {
                path: new URL(image.currentSrc).pathname,
                width: image.naturalWidth,
                height: image.naturalHeight,
                rows: sprite.height / viewport.height,
                paintedRow: Math.round(
                  (viewport.top - sprite.top) / viewport.height,
                ),
                columns: sprite.width / viewport.width,
                frameAspect: viewport.width / viewport.height,
                clipped: getComputedStyle(clip).overflow,
              };
            });
          expect(painted).toMatchObject({
            path: expected.url,
            width: expected.frameWidth * expected.framesPerRow,
            height: expected.frameHeight * expected.rows,
            paintedRow: row,
            clipped: "hidden",
          });
          expect(painted.rows).toBeCloseTo(expected.rows, 1);
          expect(painted.columns).toBeCloseTo(expected.framesPerRow, 1);
          expect(painted.frameAspect).toBeCloseTo(
            expected.frameWidth / expected.frameHeight,
            2,
          );
          const evidence = process.env.LINGO_F04_QA_EVIDENCE;
          if (
            evidence &&
            page.viewportSize()?.width === 375 &&
            outfit === (model.base === "female" ? "office" : "casual") &&
            hair === model.hair[0] &&
            (angle === "side" || angle === "back")
          ) {
            await studio
              .getByRole("group", { name: "Tóc và trang phục" })
              .screenshot({
                path: `${evidence}/${slug}-${angle}-${info.project.name}.png`,
              });
          }
        }

        await save.click();
        await expect(saved).toContainText("Đã lưu");
        const record = await page.evaluate((country) => {
          const raw = localStorage.getItem(
            "lingotrip:life:character:v1:" + country,
          );
          return raw ? JSON.parse(raw) : null;
        }, model.country);
        expect(record).toMatchObject({
          character: {
            look: model.look,
            hair,
            outfit,
            destination: model.country,
          },
        });
        expect(record.revision).toBeGreaterThan(previousRevision);
        previousRevision = record.revision;
      }
    }

    const savedHair = model.hair[0];
    const savedOutfit = model.base === "female" ? "office" : "casual";
    const savedSlug = `${model.base}-${savedHair}-${savedOutfit}`;
    await hairSelect.selectOption(savedHair);
    await outfitSelect.selectOption(savedOutfit);
    await save.click();
    await expect(saved).toContainText("Đã lưu");
    await page.reload();
    await expect(hairSelect).toHaveValue(savedHair);
    await expect(outfitSelect).toHaveValue(savedOutfit);
    await studio
      .getByRole("link", { name: "Đi thử với nhân vật đã lưu" })
      .click();
    const scene = page.getByRole("region", { name: "Khu đi thử Life" });
    await expect(scene.locator("canvas")).toHaveAttribute(
      "data-life-appearance",
      savedSlug,
    );
  });
}
