import { expect, test } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";

test.use({ serviceWorkers: "block" });
const ids = ["london-tube", "london-cafe", "courtyard", "station"];

for (const id of ids) {
  test(`the ${id} HUD uses the actual layer's geography and still opens the journey map`, async ({
    page,
  }, info) => {
    const profile = fresh(id);
    const london = id.startsWith("london-");
    profile.settings.reducedMotion = true;
    await page.addInitScript(
      ({ profile, london }) => {
        localStorage.setItem(
          "lingotrip:experience:v1",
          london ? "london" : "beijing",
        );
        localStorage.setItem(
          "lingotrip:profile:v1" + (london ? ":london" : ""),
          JSON.stringify(profile),
        );
      },
      { profile, london },
    );
    await page.goto("/?mode=travel");
    const stage = page.getByRole("region", { name: "Thế giới trò chơi" });
    await expect(stage.locator("canvas")).toHaveAttribute("data-scene", id);
    await expect(stage.locator("canvas")).toHaveAttribute(
      "data-renderer",
      "layered",
    );
    const trigger = page.getByRole("button", {
      name: "Bản đồ hành trình",
      exact: true,
    });
    const map = trigger.locator("[data-spatial-interior-minimap]");
    await expect(map).toHaveAttribute("data-spatial-interior-minimap", id);
    await expect(map).toHaveAttribute("aria-hidden", "true");
    await expect(
      map.locator("[data-spatial-interior-walkable]").first(),
    ).toBeVisible();
    await expect(
      map.locator("[data-spatial-interior-portal]").first(),
    ).toBeVisible();
    const player = map.locator("[data-spatial-interior-player]");
    await expect
      .poll(async () => {
        const at = (await stage.getAttribute("data-position"))
          ?.split(",")
          .map(Number);
        const marker = (await player.getAttribute("transform"))?.match(
          /^translate\(([-\d.]+) ([-\d.]+)\)$/u,
        );
        return at && marker
          ? Math.hypot(at[0] - Number(marker[1]), at[1] - Number(marker[2]))
          : Number.POSITIVE_INFINITY;
      })
      .toBeLessThan(0.02);
    const evidence = process.env.LINGOTRIP_GEOGRAPHY_EVIDENCE;
    if (evidence)
      await page.screenshot({
        path: `${evidence}/${info.project.name}-${id}.jpg`,
        type: "jpeg",
        quality: 78,
      });
    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(
      page.getByRole("dialog", { name: "Bản đồ hành trình", exact: true }),
    ).toBeVisible();
  });
}
