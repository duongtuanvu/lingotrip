import { expect, test } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { fresh } from "../../packages/core/profile.ts";

const key = "lingotrip:preview:beijing:market-floor-position:v1";

for (const [avatar, frontRow] of [
  ["traveler-female", 2],
  ["traveler-male", 0],
] as const) {
  test(`vertical gait centers after a left-facing stride: ${avatar}`, async ({
    page,
    isMobile,
  }) => {
    const profile = fresh("market");
    profile.avatar = avatar;
    const start = { x: 11, y: 8.25 };
    const center = { x: 9, y: 10.25 };
    const up = { x: 7.75, y: 9 };
    await page.addInitScript(
      ({ profile, start, key }) => {
        localStorage.setItem("lingotrip:profile:v1", JSON.stringify(profile));
        localStorage.setItem(
          key,
          JSON.stringify({ version: 1, position: start }),
        );
      },
      { profile, start, key },
    );
    await page.goto(
      "/?layered=market&marketLayout=polish&walkLab=side&plantFeet=2&traceFeet=1",
    );
    const canvas = page
      .getByRole("region", { name: "Thế giới trò chơi" })
      .locator("canvas");
    await expect(canvas).toHaveAttribute("data-player-depth", /\d/);
    const click = async (point: typeof start) => {
      const box = (await canvas.boundingBox())!;
      const camera = async (k: string) =>
        Number(await canvas.getAttribute("data-camera-" + k));
      const p = layerProject(point),
        zoom = await camera("zoom");
      const x = box.x + box.width / 2 + (p.x - (await camera("x"))) * zoom;
      const y = box.y + box.height / 2 + (p.y - (await camera("y"))) * zoom;
      if (isMobile) await page.touchscreen.tap(x, y);
      else await page.mouse.click(x, y);
    };
    const ended = async (point: typeof start) => {
      await expect
        .poll(() =>
          page.evaluate(
            ({ point, key }) => {
              const value = JSON.parse(
                localStorage.getItem(key) ?? "null",
              )?.position;
              return value
                ? Math.hypot(value.x - point.x, value.y - point.y)
                : 999;
            },
            { point, key },
          ),
        )
        .toBeLessThan(0.12);
      await expect(canvas).toHaveAttribute("data-player-pose", "idle");
    };
    await click(center);
    await expect(canvas).toHaveAttribute("data-facing", "side-left");
    await expect(canvas).toHaveAttribute("data-player-mirrored", "true");
    await ended(center);
    for (const [target, facing, row] of [
      [up, "back", frontRow + 1],
      [center, "front", frontRow],
    ] as const) {
      await click(target);
      await expect(canvas).toHaveAttribute("data-facing", facing);
      await expect(canvas).toHaveAttribute(
        "data-player-pose",
        new RegExp(`^${row}:[0-3]$`),
      );
      await expect(canvas).toHaveAttribute("data-player-mirrored", "false");
      await expect(canvas).not.toHaveAttribute("data-side-foot-trace", /.+/);
      const out = process.env.LINGOTRIP_VERTICAL_EVIDENCE;
      if (out)
        await page.screenshot({
          path: `${out}/${isMobile ? "375" : "desktop"}-vertical-${facing}-${avatar}.jpg`,
          type: "jpeg",
          quality: 74,
        });
      await ended(target);
      await expect(canvas).toHaveAttribute("data-player-mirrored", "false");
    }
  });
}
