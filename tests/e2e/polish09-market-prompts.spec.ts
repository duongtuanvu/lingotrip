import { expect, test } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { marketFloorActors } from "../../apps/web/src/market-floor-plan.ts";
import { fresh } from "../../packages/core/profile.ts";

test("compact market prompts resize without hiding the full touch dialogue", async ({
  page,
  isMobile,
}) => {
  const profile = fresh("market");
  await page.addInitScript((profile) => {
    localStorage.setItem("lingotrip:profile:v1", JSON.stringify(profile));
    localStorage.setItem(
      "lingotrip:preview:beijing:market-floor-position:v1",
      JSON.stringify({ version: 1, position: { x: 9, y: 10.25 } }),
    );
  }, profile);
  await page.goto("/?layered=market&marketLayout=polish");
  const canvas = page
    .getByRole("region", { name: "Thế giới trò chơi" })
    .locator("canvas");
  const start = page.viewportSize()!;
  const mode = isMobile ? "compact" : "speech";
  await expect(canvas).toHaveAttribute(
    "data-market-prompt-id",
    "dyn:market-helper",
  );
  await expect(canvas).toHaveAttribute("data-market-prompt", mode);
  await page.setViewportSize(
    isMobile ? { width: 1000, height: 850 } : { width: 375, height: 812 },
  );
  await expect(canvas).toHaveAttribute(
    "data-market-prompt",
    isMobile ? "speech" : "compact",
  );
  await page.setViewportSize(start);
  await expect(canvas).toHaveAttribute("data-market-prompt", mode);
  // Resize also eases the camera into its new bounds. Tap the final rendered frame.
  await canvas.evaluate(
    (element) =>
      new Promise<void>((resolve) => {
        const el = element as HTMLCanvasElement;
        let stable = 0;
        let last = "";
        const sample = () => {
          const now = [
            el.dataset.cameraX,
            el.dataset.cameraY,
            el.dataset.cameraZoom,
          ].join(",");
          stable = now === last ? stable + 1 : 0;
          last = now;
          if (stable >= 8) resolve();
          else requestAnimationFrame(sample);
        };
        requestAnimationFrame(sample);
      }),
  );
  const out = process.env.LINGOTRIP_PROMPT_EVIDENCE;
  if (out)
    await page.screenshot({
      path: `${out}/${isMobile ? "375" : "desktop"}-market-prompt.jpg`,
      type: "jpeg",
      quality: 76,
    });
  const box = (await canvas.boundingBox())!,
    p = layerProject(marketFloorActors.helper);
  const camera = async (k: string) =>
    Number(await canvas.getAttribute("data-camera-" + k));
  const zoom = await camera("zoom");
  const x = box.x + box.width / 2 + (p.x - (await camera("x"))) * zoom;
  const y = box.y + box.height / 2 + (p.y - 42 - (await camera("y"))) * zoom;
  if (isMobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
  const helper = page.getByRole("dialog", { name: "Tiểu Hà", exact: true });
  await expect(helper).toBeVisible();
  await expect(helper).toContainText(
    "Bạn hãy tìm chiếc túi giấy gần lối đi và mang nó về quầy giúp tôi nhé.",
  );
  await helper.getByRole("button", { name: "Đóng", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Tương tác quanh đây", exact: true }),
  ).toBeEnabled();
  await page.goto("/?layered=market");
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await expect(canvas).not.toHaveAttribute("data-market-prompt", /.+/);
});
