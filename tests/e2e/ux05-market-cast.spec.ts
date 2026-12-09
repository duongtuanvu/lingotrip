import { expect, test } from "@playwright/test";
import {
  layerCamera,
  layerProject,
} from "../../apps/web/src/layered-market.ts";
import { marketBagActors } from "../../apps/web/src/market-pilot.ts";
import { worldById } from "../../packages/core/content.ts";
import { fresh } from "../../packages/core/profile.ts";

test("layered market helper has her own sprite and directly tappable portrait-linked role", async ({
  page,
  isMobile,
}) => {
  if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
  const profile = fresh("market");
  profile.settings.reducedMotion = true;
  await page.addInitScript((value) => {
    if (!localStorage.getItem("lingotrip:profile:v1"))
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(value));
  }, profile);
  await page.goto("/?layered=market");
  const stage = page.getByRole("region", { name: "Thế giới trò chơi" });
  const canvas = stage.locator("canvas");
  await expect(canvas).toHaveAttribute(
    "data-market-helper-look",
    "market-helper-v1",
  );
  await expect(canvas).toHaveAttribute("data-camera-y", /\d/);
  const box = (await canvas.boundingBox())!;
  const cX = Number(await canvas.getAttribute("data-camera-x"));
  const cY = Number(await canvas.getAttribute("data-camera-y"));
  const zoom = layerCamera(
    worldById.get("market")!,
    box,
    layerProject(profile.position),
  ).zoom;
  const body = layerProject(marketBagActors.helper);
  const x = box.x + box.width / 2 + (body.x - cX) * zoom;
  const y = box.y + box.height / 2 + (body.y - 43 - cY) * zoom;
  const evidence = process.env.LINGOTRIP_CAST_EVIDENCE;
  if (evidence)
    await page.screenshot({
      path: evidence + (isMobile ? "/375-cast.jpg" : "/desktop-cast.jpg"),
      type: "jpeg",
      quality: 72,
    });
  if (isMobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
  const conversation = page.getByRole("dialog", {
    name: "Tiểu Hà",
    exact: true,
  });
  await expect(conversation).toContainText("tìm chiếc túi giấy");
  const portrait = conversation.locator("img.market-cast-portrait");
  await expect(portrait).toHaveAttribute(
    "src",
    "/art/chibi/market-helper-v1.webp",
  );
  await expect
    .poll(() => portrait.evaluate((el: HTMLImageElement) => el.naturalWidth))
    .toBeGreaterThan(0);
  await page.getByRole("button", { name: "Đóng", exact: true }).click();
  await page.reload();
  await expect(canvas).toHaveAttribute(
    "data-market-helper-look",
    "market-helper-v1",
  );
  await page.goto("/?market=legacy");
  await expect(canvas).toHaveAttribute("data-renderer", "perspective");
  await expect(canvas).not.toHaveAttribute(
    "data-market-helper-look",
    "market-helper-v1",
  );
});
