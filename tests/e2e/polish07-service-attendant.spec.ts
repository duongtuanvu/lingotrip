import { expect, test } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { marketFloorActors } from "../../apps/web/src/market-floor-plan.ts";
import { fresh } from "../../packages/core/profile.ts";

const work = marketFloorActors.work;
const rest = marketFloorActors.rest;
const coords = ({ x, y }: { x: number; y: number }) =>
  x.toFixed(3) + "," + y.toFixed(3);

test("Lâm An walks between the packing bench and storage and pauses in dialogue", async ({
  page,
  isMobile,
}) => {
  const profile = fresh("market");
  await page.addInitScript((profile) => {
    localStorage.setItem("lingotrip:profile:v1", JSON.stringify(profile));
    const key = "lingotrip:preview:beijing:market-floor-position:v1";
    if (!localStorage.getItem(key))
      localStorage.setItem(
        key,
        JSON.stringify({ version: 1, position: { x: 17.85, y: 14.1 } }),
      );
  }, profile);
  await page.goto("/?layered=market&marketLayout=polish");
  const canvas = page
    .getByRole("region", { name: "Thế giới trò chơi" })
    .locator("canvas");
  await expect(canvas).toHaveAttribute(
    "data-market-attendant-activity",
    "working",
  );
  await expect(canvas).toHaveAttribute(
    "data-market-attendant-position",
    coords(work),
  );
  const out = process.env.LINGOTRIP_SERVICE_EVIDENCE;
  if (out)
    await page.screenshot({
      path: `${out}/${isMobile ? "375" : "desktop"}-service-attendant.jpg`,
      type: "jpeg",
      quality: 76,
    });
  await expect(canvas).toHaveAttribute(
    "data-market-attendant-activity",
    "walking",
  );
  await expect(canvas).toHaveAttribute(
    "data-market-attendant-pose",
    /^[01]:[0-3]$/,
  );
  await expect(canvas).toHaveAttribute(
    "data-market-attendant-activity",
    "resting",
  );
  await expect(canvas).toHaveAttribute(
    "data-market-attendant-position",
    coords(rest),
  );
  const box = (await canvas.boundingBox())!;
  const camera = async (k: string) =>
    Number(await canvas.getAttribute("data-camera-" + k));
  const p = layerProject(rest),
    zoom = await camera("zoom");
  const x = box.x + box.width / 2 + (p.x - (await camera("x"))) * zoom;
  const y = box.y + box.height / 2 + (p.y - 41 - (await camera("y"))) * zoom;
  if (isMobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
  const dialog = page.getByRole("dialog", { name: "Lâm An", exact: true });
  await expect(dialog).toContainText("Tôi nghỉ một lát cạnh khu để hàng");
  await expect(canvas).toHaveAttribute(
    "data-market-attendant-position",
    coords(rest),
  );
  await dialog.getByRole("button", { name: "Đóng", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(canvas).toHaveAttribute(
    "data-market-attendant-activity",
    "walking",
  );
  await expect(canvas).toHaveAttribute(
    "data-market-attendant-activity",
    "working",
  );
  await expect(canvas).toHaveAttribute(
    "data-market-attendant-position",
    coords(work),
  );
});
