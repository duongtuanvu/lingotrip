import { expect, test } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { fresh } from "../../packages/core/profile.ts";

test("preview shares a warm shadow that tracks actual ground, not an animation pose", async ({
  page,
  isMobile,
}) => {
  const profile = fresh("market");
  const origin = { x: 9, y: 10.25 };
  const target = { x: 7.75, y: 9 };
  const key = "lingotrip:preview:beijing:market-floor-position:v1";
  await page.addInitScript(
    ({ profile, origin, key }) => {
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(profile));
      localStorage.setItem(
        key,
        JSON.stringify({ version: 1, position: origin }),
      );
    },
    { profile, origin, key },
  );
  await page.goto(
    "/?layered=market&marketLayout=polish&walkLab=side&lightTrace=1",
  );
  const canvas = page
    .getByRole("region", { name: "Thế giới trò chơi" })
    .locator("canvas");
  await expect(canvas).toHaveAttribute(
    "data-market-contact-shadow",
    "market-warm-contact-shadow",
  );
  const point = layerProject(origin);
  const read = async () =>
    (await canvas.getAttribute("data-player-shadow-trace"))
      ?.split(",")
      .map(Number);
  const finalTrace = ({ x, y }: { x: number; y: number }) =>
    [x, y, x + 1, y + 2].map((n) => n.toFixed(2)).join(",");
  await expect(canvas).toHaveAttribute(
    "data-player-shadow-trace",
    finalTrace(point),
  );
  const out = process.env.LINGOTRIP_CONTACT_EVIDENCE;
  if (out)
    await page.screenshot({
      path: `${out}/${isMobile ? "375" : "desktop"}-market-contact.jpg`,
      type: "jpeg",
      quality: 77,
    });
  const dest = layerProject(target),
    box = (await canvas.boundingBox())!;
  const camera = async (key: string) =>
    Number(await canvas.getAttribute("data-camera-" + key));
  const zoom = await camera("zoom");
  const x = box.x + box.width / 2 + (dest.x - (await camera("x"))) * zoom;
  const y = box.y + box.height / 2 + (dest.y - (await camera("y"))) * zoom;
  if (isMobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
  await expect.poll(async () => (await read())?.[1]).toBeLessThan(point.y - 5);
  const moving = (await read())!;
  expect(moving[2] - moving[0]).toBeCloseTo(1, 1);
  expect(moving[3] - moving[1]).toBeCloseTo(2, 1);
  await expect(canvas).toHaveAttribute("data-player-pose", "idle");
  const arrival = (await read())!;
  expect(Math.hypot(arrival[0] - dest.x, arrival[1] - dest.y)).toBeLessThan(2);
  expect(arrival[2] - arrival[0]).toBeCloseTo(1, 1);
  expect(arrival[3] - arrival[1]).toBeCloseTo(2, 1);
  await page.goto("/?layered=market");
  await expect(canvas).toHaveAttribute("data-renderer", "layered");
  await expect(canvas).not.toHaveAttribute("data-market-contact-shadow", /.+/);
  await expect(canvas).not.toHaveAttribute("data-player-shadow-trace", /.+/);
});
