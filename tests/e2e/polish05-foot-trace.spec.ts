import { expect, test } from "@playwright/test";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { fresh } from "../../packages/core/profile.ts";

for (const [avatar, locked] of [
  ["traveler-female", false],
  ["traveler-female", true],
  ["traveler-male", false],
  ["traveler-male", true],
] as const) {
  test(`measure ${avatar} side sole drift ${locked ? "with correction" : "without correction"}`, async ({
    page,
    isMobile,
  }) => {
    const profile = fresh("market");
    profile.avatar = avatar;
    const start = { x: 9, y: 10.25 },
      end = { x: 11, y: 8.25 };
    await page.addInitScript(
      ({ profile, start }) => {
        localStorage.setItem("lingotrip:profile:v1", JSON.stringify(profile));
        const key = "lingotrip:preview:beijing:market-floor-position:v1";
        if (!localStorage.getItem(key))
          localStorage.setItem(
            key,
            JSON.stringify({ version: 1, position: start }),
          );
      },
      { profile, start },
    );
    await page.goto(
      "/?layered=market&marketLayout=polish&walkLab=side&traceFeet=1" +
        (locked ? "&plantFeet=1" : ""),
    );
    const canvas = page
      .getByRole("region", { name: "Thế giới trò chơi" })
      .locator("canvas");
    await expect(canvas).toHaveAttribute("data-player-depth", /\d/);
    if (locked) await expect(canvas).toHaveAttribute("data-plant-feet", "side");
    const traces = await canvas.evaluateHandle((node) => {
      const frames: string[] = [];
      new MutationObserver(() => {
        const row = node.getAttribute("data-side-foot-trace");
        if (row && frames.length < 240) frames.push(row);
      }).observe(node, {
        attributes: true,
        attributeFilter: ["data-side-foot-trace"],
      });
      return frames;
    });
    const act = async (p: typeof start) => {
      const at = layerProject(p),
        box = (await canvas.boundingBox())!;
      const r = async (k: string) =>
        Number(await canvas.getAttribute("data-camera-" + k));
      const z = await r("zoom");
      const x = box.x + box.width / 2 + (at.x - (await r("x"))) * z,
        y = box.y + box.height / 2 + (at.y - (await r("y"))) * z;
      if (isMobile) await page.touchscreen.tap(x, y);
      else await page.mouse.click(x, y);
    };
    const x = () =>
      page.evaluate(
        () =>
          JSON.parse(
            localStorage.getItem(
              "lingotrip:preview:beijing:market-floor-position:v1",
            ) ?? "null",
          )?.position?.x,
      );
    await act(end);
    const out = process.env.LINGOTRIP_FOOT_LOCK_EVIDENCE;
    if (locked && out) {
      await expect(canvas).toHaveAttribute("data-side-foot-trace", /right/);
      await page.screenshot({
        path: `${out}/${isMobile ? "375" : "desktop"}-${avatar}.jpg`,
        type: "jpeg",
        quality: 75,
      });
    }
    await expect.poll(x).toBeGreaterThan(10.9);
    await expect(canvas).not.toHaveAttribute("data-side-foot-trace", /.+/);
    await act(start);
    await expect.poll(x).toBeLessThan(9.1);
    await expect(canvas).not.toHaveAttribute("data-side-foot-trace", /.+/);

    const values = await traces.evaluate((v) => v);
    expect(values.length).toBeGreaterThan(20);
    type Group = {
      key: string;
      poses: Set<string>;
      root: number[];
      foot: number[];
    };
    const groups: Group[] = [];
    for (const value of values) {
      const [direction, support, pose, root, foot] = value.split(",");
      const key = direction + support;
      let group = groups.at(-1);
      if (group?.key !== key) {
        group = { key, poses: new Set(), root: [], foot: [] };
        groups.push(group);
      }
      group.poses.add(pose);
      group.root.push(Number(root));
      group.foot.push(Number(foot));
    }
    const span = (v: number[]) => Math.max(...v) - Math.min(...v);
    const samples = groups.filter(
      (g) => g.poses.size >= 3 && span(g.root) >= 12,
    );
    for (const direction of ["left", "right"])
      expect(samples.some((g) => g.key.startsWith(direction))).toBe(true);
    const max = Math.max(...samples.map((g) => span(g.foot)));
    if (locked)
      expect(max).toBeLessThan(avatar === "traveler-female" ? 16 : 23);
    console.log(
      JSON.stringify({
        avatar,
        locked,
        max: Number(max.toFixed(2)),
        viewport: isMobile ? "375-emulated" : "desktop",
        groups: samples.map((g) => ({
          direction: g.key,
          movement: Number(span(g.root).toFixed(2)),
          soleSpan: Number(span(g.foot).toFixed(2)),
        })),
      }),
    );
  });
}
