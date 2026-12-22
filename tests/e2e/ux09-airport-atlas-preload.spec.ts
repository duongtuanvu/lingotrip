import { expect, test } from "@playwright/test";
import { atlasTextures, atlasURL } from "../../apps/web/src/scene-sprites.ts";

test.use({ serviceWorkers: "block" });

test("fresh layered airport only downloads the diorama cast", async ({
  page,
}, info) => {
  const paths: string[] = [];
  const errors: string[] = [];
  page.on("request", (request) => paths.push(new URL(request.url()).pathname));
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/?mode=travel&view=classic");
  const canvas = page.locator('canvas[data-scene="pek-arrivals"]');
  await expect(canvas).toBeVisible();
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  expect(paths).toContain(atlasURL + atlasTextures.cast.file);
  expect(paths).not.toContain(atlasURL + atlasTextures.city.file);
  expect(paths).not.toContain(atlasURL + atlasTextures.landmarks.file);
  expect(errors).toEqual([]);
  await info.attach("airport-start", {
    body: await canvas.screenshot(),
    contentType: "image/png",
  });
});

test("legacy airport still downloads all three diorama atlases", async ({
  page,
}) => {
  const paths: string[] = [];
  page.on("request", (request) => paths.push(new URL(request.url()).pathname));
  await page.goto("/?mode=travel&view=classic&airport=legacy");
  const canvas = page.locator('canvas[data-scene="pek-arrivals"]');
  await expect(canvas).toBeVisible();
  await expect(canvas).toHaveAttribute("data-renderer", "perspective");
  for (const asset of Object.values(atlasTextures))
    expect(paths).toContain(atlasURL + asset.file);
});
