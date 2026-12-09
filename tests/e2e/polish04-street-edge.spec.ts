import { expect, test } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { designMarketFloor } from "../../apps/web/src/market-floor-plan.ts";
import { worldById } from "../../packages/core/content.ts";
import { fresh } from "../../packages/core/profile.ts";

test("the real Hutong gate works in both directions and the north storefront does not close the aisle", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(60_000);
  const floor = designMarketFloor(worldById.get("market")!);
  const gate = floor.entities.find((e) => e.id === "back-hutong")!;
  const profile = fresh("market");
  profile.settings.reducedMotion = true;
  await page.addInitScript(
    ({ seed, position }) => {
      if (!localStorage.getItem("lingotrip:profile:v1"))
        localStorage.setItem("lingotrip:profile:v1", JSON.stringify(seed));
      const key = "lingotrip:preview:beijing:market-floor-position:v1";
      if (!localStorage.getItem(key))
        localStorage.setItem(key, JSON.stringify({ version: 1, position }));
    },
    { seed: profile, position: floor.navigation!.approaches[gate.id] },
  );
  const arch = page.waitForResponse(
    (r) => r.url().endsWith("/art/market/market-arch-v1.webp") && r.ok(),
  );
  const storefront = page.waitForResponse(
    (r) => r.url().endsWith("/art/market/hutong-front-v1.webp") && r.ok(),
  );
  await page.goto("/?layered=market&marketLayout=polish");
  await Promise.all([arch, storefront]);
  const stage = page.getByRole("region", { name: "Thế giới trò chơi" });
  const canvas = stage.locator("canvas");
  await expect(canvas).toHaveAttribute("data-market-layout", "polish");
  await expect(canvas).toHaveAttribute("data-camera-zoom", /\d/);
  const out = process.env.LINGOTRIP_STREET_EVIDENCE;
  const prefix = isMobile ? "375" : "desktop";
  if (out)
    await page.screenshot({
      path: `${out}/${prefix}-gate.jpg`,
      type: "jpeg",
      quality: 74,
    });
  const box = (await canvas.boundingBox())!;
  const read = async (p: string) =>
    Number(await canvas.getAttribute("data-camera-" + p));
  const zoom = await read("zoom");
  const p = layerProject(gate);
  const x = box.x + box.width / 2 + (p.x - (await read("x"))) * zoom;
  const y = box.y + box.height / 2 + (p.y - 70 - (await read("y"))) * zoom;
  if (isMobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
  await expect(stage).toHaveAttribute("data-world", "hutong");
  await page.getByRole("button", { name: "Bản đồ hành trình" }).click();
  await page
    .getByRole("button", { name: "Đi chợ địa phương", exact: true })
    .click();
  await expect(stage).toHaveAttribute("data-world", "market");
  await expect(canvas).toHaveAttribute("data-market-layout", "polish");
  await page.getByRole("button", { name: "Tương tác quanh đây" }).click();
  await page
    .getByRole("button", { name: "Sạp gạo, muối và đường", exact: true })
    .click();
  await expect(
    page.getByRole("dialog", { name: "Sạp gạo, muối và đường", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Đóng", exact: true }).click();
  if (out)
    await page.screenshot({
      path: `${out}/${prefix}-frontage.jpg`,
      type: "jpeg",
      quality: 74,
    });
});
