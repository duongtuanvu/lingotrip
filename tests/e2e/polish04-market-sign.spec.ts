import { expect, test } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { designMarketFloor } from "../../apps/web/src/market-floor-plan.ts";
import { worldById } from "../../packages/core/content.ts";
import { fresh } from "../../packages/core/profile.ts";

test("the market's authored produce sign is directly tappable beside the street props", async ({
  page,
  isMobile,
}) => {
  const profile = fresh("market");
  profile.settings.reducedMotion = true;
  await page.addInitScript((seed) => {
    localStorage.setItem("lingotrip:profile:v1", JSON.stringify(seed));
    localStorage.setItem(
      "lingotrip:preview:beijing:market-floor-position:v1",
      JSON.stringify({
        version: 1,
        position: { x: 3.5, y: 10.25 },
      }),
    );
  }, profile);
  const files = [
    "produce-sign-v1.svg",
    "street-planter-v1.webp",
    "utility-bike-v1.webp",
    "delivery-cart-v1.webp",
  ];
  const loads = files.map((file) =>
    page.waitForResponse(
      (r) => r.url().endsWith("/art/market/" + file) && r.ok(),
    ),
  );
  await page.goto("/?layered=market&marketLayout=polish");
  const [sign] = await Promise.all(loads);
  expect(await sign.text()).toContain("<title>蔬果区</title>");
  const canvas = page
    .getByRole("region", { name: "Thế giới trò chơi" })
    .locator("canvas");
  await expect(canvas).toHaveAttribute("data-market-layout", "polish");
  await expect(canvas).toHaveAttribute("data-camera-zoom", /\d/);
  const box = (await canvas.boundingBox())!;
  const e = designMarketFloor(worldById.get("market")!).entities.find(
    (p) => p.id === "produce-sign",
  )!;
  const p = layerProject(e);
  const read = async (key: string) =>
    Number(await canvas.getAttribute("data-camera-" + key));
  const zoom = await read("zoom");
  const x = box.x + box.width / 2 + (p.x - (await read("x"))) * zoom;
  const y = box.y + box.height / 2 + (p.y - 45 - (await read("y"))) * zoom;
  const out = process.env.LINGOTRIP_STREET_EVIDENCE;
  if (out)
    await page.screenshot({
      path: `${out}/${isMobile ? "375" : "desktop"}-market-sign.jpg`,
      type: "jpeg",
      quality: 76,
    });
  if (isMobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
  await expect(
    page.getByRole("dialog", { name: "Biển khu rau quả", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Đóng", exact: true }).click();
});
