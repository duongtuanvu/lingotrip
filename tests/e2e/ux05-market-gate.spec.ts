import { expect, test } from "@playwright/test";
import {
  layerCamera,
  layerProject,
} from "../../apps/web/src/layered-market.ts";
import { marketNavigation } from "../../apps/web/src/market-navigation.ts";
import { worldById } from "../../packages/core/content.ts";
import { fresh } from "../../packages/core/profile.ts";

test("the visible market gate accepts direct mouse and touch and returns to its connected map", async ({
  page,
  isMobile,
}) => {
  if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
  const market = marketNavigation(worldById.get("market")!);
  const gate = market.entities.find((x) => x.id === "back-hutong")!;
  const profile = fresh("market");
  profile.settings.reducedMotion = true;
  profile.position = market.navigation!.approaches[gate.id];
  await page.addInitScript((value) => {
    if (!localStorage.getItem("lingotrip:profile:v1"))
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(value));
  }, profile);
  await page.goto("/?layered=market&hutong=legacy");
  const stage = page.getByRole("region", { name: "Thế giới trò chơi" });
  const canvas = stage.locator("canvas");
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await expect(canvas).toHaveAttribute("data-camera-y", /\d/);
  const box = (await canvas.boundingBox())!;
  const cx = Number(await canvas.getAttribute("data-camera-x"));
  const cy = Number(await canvas.getAttribute("data-camera-y"));
  const zoom = layerCamera(market, box, layerProject(profile.position)).zoom;
  const p = layerProject(gate);
  // A painted part of the gate roof, not the floating interaction badge.
  const x = box.x + box.width / 2 + (p.x - cx) * zoom;
  const y = box.y + box.height / 2 + (p.y - 66 - cy) * zoom;
  if (isMobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
  await expect(stage).toHaveAttribute("data-world", "hutong");
  await expect(canvas).toHaveAttribute("data-renderer", "perspective");
  await page.reload();
  await expect(stage).toHaveAttribute("data-world", "hutong");
});
