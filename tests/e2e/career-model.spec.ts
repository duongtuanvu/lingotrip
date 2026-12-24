import { expect, test } from "@playwright/test";
import { lifeRoles } from "../../packages/core/life-character.ts";
import { world3d } from "./helpers/world-view.ts";

test.use({ storageState: world3d });

test("Every Life uniform has separate 3D male and female previews, including office clothes", async ({
  page,
}, info) => {
  test.setTimeout(100000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (msg) => {
    if (msg.type() === "error" && msg.text().includes("Shader Error"))
      errors.push(msg.text());
  });
  await page.goto("/?mode=life&life=create&destination=china");
  const preview = page.locator("canvas[data-career-preview]");
  await page.getByLabel("Tên hiển thị").fill("Minh Anh");
  await page.getByLabel("Góc xem nhân vật").selectOption("game-front");
  const seen = new Set<string>();
  for (const [label, key] of [
    ["Chibi nam", "male"],
    ["Chibi nữ", "female"],
  ]) {
    await page.getByRole("radio", { name: label }).check();
    for (const role of Object.keys(lifeRoles)) {
      await page.getByLabel("Nghề nghiệp").selectOption(role);
      await expect(preview).toHaveAttribute(
        "data-career-preview",
        new RegExp("^traveler-" + key + "/" + role + "/.*?/casual/0$"),
        { timeout: 15000 },
      );
      await expect(preview).toBeVisible();
      const pixels = await preview.evaluate((el: HTMLCanvasElement) => {
        const bytes = el
          .getContext("2d")!
          .getImageData(0, 0, el.width, el.height).data;
        let hash = 0,
          opaque = 0;
        for (let i = 0; i < bytes.length; i += 4)
          if (bytes[i + 3] > 100) {
            opaque++;
            hash = (Math.imul(hash, 31) + bytes[i] + bytes[i + 1] * 256) | 0;
          }
        return { hash, opaque };
      });
      expect(pixels.opaque).toBeGreaterThan(10000);
      seen.add(String(pixels.hash));
    }
  }
  expect(seen.size).toBe(14);
  await page
    .getByRole("combobox", { name: "Trang phục", exact: true })
    .selectOption("office");
  await page.getByLabel("Kiểu tóc").selectOption("loose");
  await expect(preview).toHaveAttribute(
    "data-career-preview",
    "traveler-female/factory/loose/office/0",
  );
  await preview.screenshot({ path: info.outputPath("factory.png") });
  await page.getByRole("button", { name: "Lưu nhân vật mới" }).click();
  await expect(page.getByRole("status")).toContainText("Đã lưu");
  await page.getByRole("link", { name: "Vào LingoTrip Life" }).click();
  const scene = page.locator("canvas[data-scene]");
  await expect(scene).toHaveAttribute(
    "data-career-model",
    "traveler-female-factory",
    { timeout: 20000 },
  );
  await page.reload();
  await expect(scene).toHaveAttribute(
    "data-career-model",
    "traveler-female-factory",
    { timeout: 20000 },
  );
  await page.screenshot({ path: info.outputPath("map.png") });
  expect(errors).toEqual([]);
});
