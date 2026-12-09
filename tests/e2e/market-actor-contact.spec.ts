import { expect, test } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { fresh } from "../../packages/core/profile.ts";

for (const avatar of ["traveler-female", "traveler-male"] as const) {
  test(`${avatar} has planted feet at rest and during a real click or tap path`, async ({
    page,
    isMobile,
  }) => {
    const state = fresh("market");
    state.avatar = avatar;
    await page.addInitScript((state) => {
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(state));
      localStorage.setItem(
        "lingotrip:preview:beijing:market-floor-position:v1",
        JSON.stringify({ version: 1, position: { x: 9, y: 10.25 } }),
      );
    }, state);
    const url =
      "/?layered=market&marketLayout=polish&marketLight=aisle&walkLab=side&lightTrace=1";
    const canvas = page
      .getByRole("region", { name: "Thế giới trò chơi" })
      .locator("canvas");
    const where = process.env.LINGOTRIP_ACTOR_EVIDENCE;
    const capture = async (kind: string) => {
      if (where)
        await page.screenshot({
          path: `${where}/${isMobile ? "375" : "pc"}-${avatar}-${kind}.png`,
        });
    };
    await page.goto(url + "&marketActor=previous");
    await expect(canvas).toHaveAttribute(
      "data-market-ground-contact",
      "sprite-feet",
    );
    await expect(canvas).not.toHaveAttribute("data-market-actor-feet", /.+/);
    await capture("before");
    await page.goto(url);
    await expect(canvas).toHaveAttribute("data-market-actor-feet", /^[12]$/);
    await expect(canvas).toHaveAttribute("data-camera-zoom", /\d/);
    await capture("after");
    const p = layerProject({ x: 7.75, y: 9 });
    const box = (await canvas.boundingBox())!;
    const read = async (name: string) =>
      Number(await canvas.getAttribute("data-camera-" + name));
    const zoom = await read("zoom");
    const x = box.x + box.width / 2 + (p.x - (await read("x"))) * zoom;
    const y = box.y + box.height / 2 + (p.y - (await read("y"))) * zoom;
    if (isMobile) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
    await expect(canvas).toHaveAttribute(
      "data-player-pose",
      /^(front-diag|rear-diag|side|\d):/,
    );
    await expect(canvas).toHaveAttribute("data-market-actor-feet", /^[12]$/);
    await capture("walk");
    await expect(canvas).toHaveAttribute("data-player-pose", "idle");
    await expect(canvas).toHaveAttribute("data-market-actor-feet", /^[12]$/);
    await expect
      .poll(async () => {
        const trace = (await canvas.getAttribute("data-player-shadow-trace"))
          ?.split(",")
          .map(Number);
        return trace ? Math.hypot(trace[0] - p.x, trace[1] - p.y) : 100;
      })
      .toBeLessThan(2);
  });
}
