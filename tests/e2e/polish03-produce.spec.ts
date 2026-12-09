import { expect, test } from "@playwright/test";
import { designMarketFloor } from "../../apps/web/src/market-floor-plan.ts";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { worldById } from "../../packages/core/content.ts";
import { fresh } from "../../packages/core/profile.ts";

const market = designMarketFloor(worldById.get("market")!);

for (const [id, expected] of [
  ["fruit-crate", "Sạp trái cây"],
  ["vegetable-crate", "Sạp rau củ"],
  ["greens-shelf", "Sạp cà tím, cải bó xôi và cải thảo"],
  ["dry-goods", "Sạp gạo, muối và đường"],
  ["aromatics", "Rổ hành, gừng và tỏi"],
  ["seasonal-fruit", "Giỏ trái cây theo mùa"],
  ["market-scale", "Cân ở quầy tính tiền"],
  ["packing-station", "Bàn đóng gói"],
  ["fruit-sample", "Bàn thử vị trái cây"],
] as const) {
  test(`polished ${id} opens the existing learning interaction from its rendered body`, async ({
    page,
    isMobile,
  }) => {
    const entity = market.entities.find((e) => e.id === id)!;
    const profile = fresh("market");
    profile.settings.reducedMotion = true;
    await page.addInitScript(
      ({ profile: seed, x, y }) => {
        localStorage.setItem("lingotrip:profile:v1", JSON.stringify(seed));
        localStorage.setItem(
          "lingotrip:preview:beijing:market-floor-position:v1",
          JSON.stringify({
            version: 1,
            position: { x, y },
          }),
        );
      },
      { profile, x: entity.x - 1, y: entity.y + 1.5 },
    );
    const loaded = page.waitForResponse(
      (response) =>
        response.url().endsWith(`/art/market/${id}-v1.webp`) && response.ok(),
    );
    await page.goto("/?layered=market&marketLayout=polish");
    await loaded;
    const canvas = page
      .getByRole("region", { name: "Thế giới trò chơi" })
      .locator("canvas");
    await expect(canvas).toHaveAttribute("data-market-layout", "polish");
    await expect(canvas).toHaveAttribute("data-camera-zoom", /\d/);
    const box = (await canvas.boundingBox())!;
    const read = async (field: string) =>
      Number(await canvas.getAttribute("data-camera-" + field));
    const zoom = await read("zoom");
    const world = layerProject(entity);
    const x = box.x + box.width / 2 + (world.x - (await read("x"))) * zoom;
    const y =
      box.y + box.height / 2 + (world.y - 19 - (await read("y"))) * zoom;
    const evidence = process.env.LINGOTRIP_PRODUCE_EVIDENCE;
    if (evidence)
      await page.screenshot({
        path: `${evidence}/${isMobile ? "375" : "desktop"}-${id}.jpg`,
        type: "jpeg",
        quality: 74,
      });
    if (isMobile) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
    await expect(
      page.getByRole("dialog", { name: expected, exact: true }),
    ).toBeVisible();
  });
}
