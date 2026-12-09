import { expect, test } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";

test("keyboard motion carries the support smoothly, then clears at stop and pause", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "keyboard route uses desktop fixture");
  const profile = fresh("market");
  profile.avatar = "traveler-female";
  await page.addInitScript((seed) => {
    localStorage.setItem("lingotrip:profile:v1", JSON.stringify(seed));
    localStorage.setItem(
      "lingotrip:preview:beijing:market-floor-position:v1",
      JSON.stringify({ version: 1, position: { x: 9, y: 10.25 } }),
    );
  }, profile);
  await page.goto(
    "/?layered=market&marketLayout=polish&walkLab=side&plantFeet=2&traceFeet=1",
  );
  const canvas = page
    .getByRole("region", { name: "Thế giới trò chơi" })
    .locator("canvas");
  await expect(canvas).toHaveAttribute("data-plant-feet", "side-transfer");
  await page.keyboard.down("ArrowRight");
  await expect(canvas).toHaveAttribute("data-facing", "side-right");
  await expect(canvas).toHaveAttribute("data-side-foot-trace", /right/);
  const localX = () =>
    page.evaluate(
      () =>
        JSON.parse(
          localStorage.getItem(
            "lingotrip:preview:beijing:market-floor-position:v1",
          ) ?? "null",
        )?.position?.x,
    );
  await expect.poll(localX).toBeGreaterThan(9.35);
  await page.keyboard.up("ArrowRight");
  await expect(canvas).toHaveAttribute("data-player-pose", "idle");
  await expect(canvas).not.toHaveAttribute("data-side-foot-trace", /.+/);
  await page.keyboard.down("ArrowLeft");
  await expect(canvas).toHaveAttribute("data-side-foot-trace", /left/);
  await page.getByRole("button", { name: "Tương tác quanh đây" }).click();
  await page.keyboard.up("ArrowLeft");
  await expect(canvas).not.toHaveAttribute("data-side-foot-trace", /.+/);
});
