import { expect, test } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { fresh } from "../../packages/core/profile.ts";

test("the spatial market minimap shows real aisles and tracks movement and reload", async ({
  page,
  isMobile,
}) => {
  const profile = fresh("market");
  const origin = { x: 9, y: 10.25 },
    destination = { x: 7.75, y: 9 };
  const key = "lingotrip:preview:beijing:market-floor-position:v1";
  await page.addInitScript(
    ({ profile, origin, key }) => {
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(profile));
      if (!localStorage.getItem(key))
        localStorage.setItem(
          key,
          JSON.stringify({ version: 1, position: origin }),
        );
    },
    { profile, origin, key },
  );
  await page.goto(
    "/?layered=market&marketLayout=polish&walkLab=side&visual-style=classic",
  );
  const button = page.getByRole("button", {
    name: "Bản đồ hành trình",
    exact: true,
  });
  const map = button.locator("[data-market-minimap]");
  const marker = map.locator("[data-market-player]");
  await expect(map).toHaveAttribute("viewBox", "0 0 22 17");
  await expect(map.locator("[data-market-region]")).toHaveCount(5);
  await expect(map.locator('[data-market-building="produce1"]')).toBeVisible();
  await expect(map.locator('[data-market-portal="back-hutong"]')).toBeVisible();
  await expect(marker).toHaveAttribute("transform", "translate(9.000 10.250)");
  const canvas = page
    .getByRole("region", { name: "Thế giới trò chơi" })
    .locator("canvas");
  await expect(canvas).toHaveAttribute("data-camera-zoom", /\d/);
  const box = (await canvas.boundingBox())!,
    at = layerProject(destination);
  const camera = async (k: string) =>
    Number(await canvas.getAttribute("data-camera-" + k));
  const zoom = await camera("zoom");
  const x = box.x + box.width / 2 + (at.x - (await camera("x"))) * zoom;
  const y = box.y + box.height / 2 + (at.y - (await camera("y"))) * zoom;
  if (isMobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
  await expect
    .poll(async () => {
      const pair = (await marker.getAttribute("transform"))?.match(
        /translate\(([\d.]+) ([\d.]+)\)/,
      );
      return pair
        ? Math.hypot(
            Number(pair[1]) - destination.x,
            Number(pair[2]) - destination.y,
          )
        : 999;
    })
    .toBeLessThan(0.12);
  await expect(canvas).toHaveAttribute("data-player-pose", "idle");
  const arrived = await marker.getAttribute("transform");
  await page.reload();
  await expect(marker).toHaveAttribute("transform", arrived!);
  const out = process.env.LINGOTRIP_MINIMAP_EVIDENCE;
  if (out)
    await page.screenshot({
      path: `${out}/${isMobile ? "375" : "desktop"}-market-minimap.jpg`,
      type: "jpeg",
      quality: 78,
    });
  await button.click();
  await expect(
    page.getByRole("dialog", { name: "Bản đồ hành trình", exact: true }),
  ).toBeVisible();
  await page.goto("/?layered=market");
  await expect(button.locator("svg.mini")).toBeVisible();
  await expect(button.locator("[data-market-minimap]")).toHaveCount(0);
});
