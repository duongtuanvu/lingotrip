import { expect, test } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { designMarketFloor } from "../../apps/web/src/market-floor-plan.ts";
import { worldById } from "../../packages/core/content.ts";
import { fresh } from "../../packages/core/profile.ts";

test("the real market fruit vocabulary has a short dock with audio and durable save", async ({
  page,
  isMobile,
}) => {
  const profile = fresh("market");
  const fruit = designMarketFloor(worldById.get("market")!).entities.find(
    (row) => row.id === "fruit-crate",
  )!;
  const start = { x: fruit.x - 1, y: fruit.y + 1.5 };
  await page.addInitScript(
    ({ profile, start }) => {
      if (!localStorage.getItem("lingotrip:profile:v1"))
        localStorage.setItem("lingotrip:profile:v1", JSON.stringify(profile));
      localStorage.setItem(
        "lingotrip:preview:beijing:market-floor-position:v1",
        JSON.stringify({ version: 1, position: start }),
      );
    },
    { profile, start },
  );
  const open = async () => {
    const actual = page.waitForResponse(
      (response) =>
        response
          .url()
          .includes("/api/v1/language/zh-Hans-CN/market?point=fruit-crate") &&
        response.ok(),
    );
    const canvas = page
      .getByRole("region", { name: "Thế giới trò chơi" })
      .locator("canvas");
    await expect(canvas).toHaveAttribute("data-camera-zoom", /\d/);
    const box = (await canvas.boundingBox())!,
      p = layerProject(fruit);
    const cam = async (k: string) =>
      Number(await canvas.getAttribute("data-camera-" + k));
    const z = await cam("zoom");
    const x = box.x + box.width / 2 + (p.x - (await cam("x"))) * z;
    const y = box.y + box.height / 2 + (p.y - 19 - (await cam("y"))) * z;
    if (isMobile) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
    await actual;
    const dock = page.getByRole("dialog", {
      name: "Sạp trái cây",
      exact: true,
    });
    await expect(dock).toHaveClass(/\bdialog-vocab-dock\b/);
    return dock;
  };
  await page.goto("/?layered=market&marketLayout=polish");
  const dock = await open();
  const card = dock.getByRole("region", { name: "Thẻ từ đã xuất bản" });
  await expect(card).toContainText("香蕉");
  await expect(card).toContainText("xiāngjiāo");
  await expect(card).toContainText("Tôi muốn mua ba quả chuối.");
  const actions = card.locator(".compact-word-primary");
  await expect(
    actions.getByRole("button", { name: "Lưu từ", exact: true }),
  ).toBeVisible();
  await expect(
    actions.getByRole("button", { name: /nghe|phát|giọng/i }).first(),
  ).toBeVisible();
  const box = (await dock.boundingBox())!;
  expect(box.height).toBeLessThanOrEqual(
    Math.min(page.viewportSize()!.height * 0.48, 360) + 1,
  );
  await dock
    .getByRole("combobox", { name: /Từ tại điểm này/ })
    .selectOption("dining-grape");
  await expect(card).toContainText("葡萄");
  await expect(card).toContainText("Tôi muốn mua một chùm nho.");
  const out = process.env.LINGOTRIP_WORD_DOCK_EVIDENCE;
  if (out)
    await page.screenshot({
      path: `${out}/${isMobile ? "375" : "desktop"}-market-vocabulary.jpg`,
      type: "jpeg",
      quality: 77,
    });
  await actions.getByRole("button", { name: "Lưu từ", exact: true }).click();
  await expect(
    actions.getByRole("button", { name: "Bỏ lưu", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await card.getByText("Tùy chọn học từ", { exact: true }).click();
  await expect(card.getByRole("checkbox", { name: "Phiên âm" })).toBeVisible();
  await page.reload();
  const restored = await open();
  await restored
    .getByRole("combobox", { name: /Từ tại điểm này/ })
    .selectOption("dining-grape");
  await expect(
    restored.getByRole("button", { name: "Bỏ lưu", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
});
