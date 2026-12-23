import { expect, test } from "@playwright/test";
import { designMarketFloor } from "../../apps/web/src/market-floor-plan.ts";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { worldById } from "../../packages/core/content.ts";
import { fresh } from "../../packages/core/profile.ts";

const market = designMarketFloor(worldById.get("market")!);

for (const [id, expected] of [
  ["market-scale", "Cân ở quầy tính tiền"],
  ["packing-station", "Bàn đóng gói"],
  ["fruit-sample", "Bàn thử vị trái cây"],
] as const) {
  test(`Cartoon ${id} opens the existing learning interaction from its rendered body`, async ({
    page,
    isMobile,
  }) => {
    const entity = market.entities.find((e) => e.id === id)!;
    const profile = fresh("market");
    profile.settings.reducedMotion = true;
    await page.addInitScript(
      ({ profile: seed, x, y }) => {
        if (localStorage.getItem("lingotrip:profile:v1")) return;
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
        response.url().endsWith(`/art/market-cartoon/${id}.webp`) &&
        response.ok(),
    );
    await page.goto("/?mode=travel&view=classic&visual-style=cartoon");
    await loaded;
    const canvas = page
      .getByRole("region", { name: "Thế giới trò chơi" })
      .locator("canvas");
    await expect(canvas).toHaveAttribute("data-market-layout", "polish");
    await expect(canvas).toHaveAttribute("data-camera-zoom", /\d/);
    await expect(canvas).toHaveAttribute(
      "data-market-cartoon-fixtures",
      /market-scale/,
    );
    const box = (await canvas.boundingBox())!;
    const read = async (field: string) =>
      Number(await canvas.getAttribute("data-camera-" + field));
    const zoom = await read("zoom");
    const world = layerProject(entity);
    const x = box.x + box.width / 2 + (world.x - (await read("x"))) * zoom;
    const y =
      box.y + box.height / 2 + (world.y - 19 - (await read("y"))) * zoom;
    const evidence = process.env.LINGOTRIP_CARTOON_EVIDENCE;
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
    const saved = () =>
      page.evaluate(() =>
        localStorage.getItem(
          "lingotrip:preview:beijing:market-floor-position:v1",
        ),
      );
    const position = await saved();
    await page.goto("/?mode=travel&view=classic&visual-style=classic");
    await expect(canvas).toHaveAttribute("data-market-layout", "polish");
    await expect(canvas).not.toHaveAttribute("data-market-cartoon", "v1");
    expect(await saved()).toEqual(position);
  });
}

test("Cartoon fallback renders other assets when a fixture texture is missing", async ({
  page,
}) => {
  await page.addInitScript((seed) => {
    localStorage.setItem("lingotrip:profile:v1", JSON.stringify(seed));
  }, fresh("market"));
  await page.route("**/art/market-cartoon/market-scale.webp", (route) =>
    route.fulfill({ status: 404 }),
  );
  await page.goto("/?mode=travel&view=classic&visual-style=cartoon");
  const canvas = page.locator("canvas[data-scene=market]");
  await expect(canvas).toHaveAttribute(
    "data-market-cartoon-fixtures",
    /packing-station/,
  );
  await expect(canvas).not.toHaveAttribute(
    "data-market-cartoon-fixtures",
    /market-scale/,
  );
  await page
    .getByRole("button", { name: "Tương tác quanh đây", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Cân ở quầy tính tiền", exact: true })
    .click();
  await expect(
    page.getByRole("dialog", { name: "Cân ở quầy tính tiền", exact: true }),
  ).toBeVisible();
});
