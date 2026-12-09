import { expect, test } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { fresh } from "../../packages/core/profile.ts";

for (const [avatar, direction] of [
  ["traveler-female", "right"],
  ["traveler-female", "left"],
  ["traveler-male", "right"],
  ["traveler-male", "left"],
] as const) {
  test(`${avatar} preview uses a dedicated toward-camera ${direction} diagonal and not side-foot lock`, async ({
    page,
    isMobile,
  }) => {
    const profile = fresh("market");
    profile.avatar = avatar;
    const art = avatar === "traveler-female" ? "female" : "male";
    const start = { x: 9, y: 10.25 };
    const destination =
      direction === "right" ? { x: 11, y: 10.25 } : { x: 9, y: 11.7 };
    await page.addInitScript(
      ({ profile, start }) => {
        localStorage.setItem("lingotrip:profile:v1", JSON.stringify(profile));
        localStorage.setItem(
          "lingotrip:preview:beijing:market-floor-position:v1",
          JSON.stringify({ version: 1, position: start }),
        );
      },
      { profile, start },
    );
    const loaded = page.waitForResponse(
      (r) => r.url().endsWith("/" + art + "-front-diagonal-v1.webp") && r.ok(),
    );
    await page.goto(
      "/?layered=market&marketLayout=polish&walkLab=side&plantFeet=2&traceFeet=1",
    );
    await loaded;
    const canvas = page
      .getByRole("region", { name: "Thế giới trò chơi" })
      .locator("canvas");
    await expect(canvas).toHaveAttribute("data-player-depth", /\d/);
    const samples = await canvas.evaluateHandle((el) => {
      const poses = new Set<string>();
      new MutationObserver(() => {
        const frame = el.getAttribute("data-player-pose");
        if (frame?.startsWith("front-diag:")) poses.add(frame);
      }).observe(el, {
        attributes: true,
        attributeFilter: ["data-player-pose"],
      });
      return poses;
    });
    const box = (await canvas.boundingBox())!,
      p = layerProject(destination);
    const get = async (k: string) =>
      Number(await canvas.getAttribute("data-camera-" + k));
    const zoom = await get("zoom");
    const x = box.x + box.width / 2 + (p.x - (await get("x"))) * zoom;
    const y = box.y + box.height / 2 + (p.y - (await get("y"))) * zoom;
    if (isMobile) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
    await expect(canvas).toHaveAttribute(
      "data-facing",
      "front-diagonal-" + direction,
    );
    await expect(canvas).not.toHaveAttribute("data-side-foot-trace", /.+/);
    const out = process.env.LINGOTRIP_DIAGONAL_EVIDENCE;
    if (out)
      await page.screenshot({
        path: `${out}/${isMobile ? "375" : "desktop"}-diagonal-${direction}-${art}.jpg`,
        type: "jpeg",
        quality: 75,
      });
    const field = direction === "right" ? "x" : "y";
    await expect
      .poll(() =>
        page.evaluate(
          (field) =>
            JSON.parse(
              localStorage.getItem(
                "lingotrip:preview:beijing:market-floor-position:v1",
              ) ?? "null",
            )?.position?.[field],
          field,
        ),
      )
      .toBeGreaterThan(destination[field] - 0.1);
    await expect(canvas).toHaveAttribute("data-player-pose", "idle");
    expect(await samples.evaluate((p) => p.size)).toBeGreaterThanOrEqual(3);
  });
}
