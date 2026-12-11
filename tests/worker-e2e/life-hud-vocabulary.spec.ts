import { expect, test } from "@playwright/test";
import { lifeWorldById } from "../../packages/core/life-worlds.ts";

const cases = [
  ["china", "dongzhimen", "zh-Hans-CN", "车票", "vé tàu hoặc xe"],
  ["uk", "london-tube", "en-GB", "single ticket", "vé một chiều"],
  ["uk", "london-cafe", "en-GB", "menu", "thực đơn"],
] as const;

for (const [destination, worldId, locale, lemma, meaning] of cases) {
  test(`Life HUD loads ${worldId} vocabulary and recovers after network loss`, async ({
    page,
    context,
  }) => {
    const world = lifeWorldById(destination, worldId)!;
    await page.addInitScript(
      ({ destination, worldId, spawn }) => {
        localStorage.setItem(
          `lingotrip:life:character:v1:${destination}`,
          JSON.stringify({
            version: 1,
            revision: 1,
            character: {
              destination,
              name: "An",
              role: "hospitality",
              goal: "career",
              beginning: "settling",
              look: "traveler-male",
            },
          }),
        );
        localStorage.setItem(
          `lingotrip:life:walk:v1:${destination}`,
          JSON.stringify({
            version: 1,
            walk: { world: worldId, position: spawn },
          }),
        );
      },
      { destination, worldId, spawn: world.spawn },
    );
    await page.goto(`/?mode=life&life=walk&destination=${destination}`);
    await expect(
      page.locator(`.stage[data-world="${worldId}"] canvas`),
    ).toBeVisible();
    const path = `/api/v1/language/${locale}/${worldId}`;
    const load = () =>
      page.waitForResponse((res) => new URL(res.url()).pathname === path);
    const first = load();
    await page
      .getByRole("navigation", { name: "Thanh công cụ Life" })
      .getByRole("button", { name: "Từ vựng", exact: true })
      .click();
    expect((await first).status()).toBe(200);
    const panel = page.getByRole("dialog", { name: "Từ vựng", exact: true });
    const word = panel.getByText(lemma, { exact: true });
    await expect(word).toHaveAttribute("lang", locale);
    await expect(word.locator("..")).toContainText(meaning);

    await context.setOffline(true);
    await expect(panel).toContainText(
      "Chưa tải được từ vựng. Bạn có thể thử lại khi có mạng.",
    );
    await expect(word).toHaveCount(0);

    const retry = load();
    await context.setOffline(false);
    expect((await retry).status()).toBe(200);
    await expect(word).toHaveAttribute("lang", locale);
    await expect(word.locator("..")).toContainText(meaning);
  });
}
