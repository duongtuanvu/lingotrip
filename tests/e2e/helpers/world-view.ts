import { expect, type Page } from "@playwright/test";
import { worldViewKey } from "../../../apps/web/src/world-view.ts";

/** Most specs locate targets with the 2D projection, so configs open that view. */
export const classicWorld = (origin: string) => ({
  cookies: [],
  origins: [
    { origin, localStorage: [{ name: worldViewKey, value: "classic" }] },
  ],
});
/** Use the view that players get by default: test.use({ storageState: world3d }). */
export const world3d = { cookies: [], origins: [] };

/** Turn the 3D camera until an object is in view, then tap it like a player. */
export async function tapObject(page: Page, mobile: boolean, id: string) {
  const game = page.locator("canvas[data-scene]");
  await expect(game).toHaveAttribute("data-world3d", /./, { timeout: 30000 });
  await game.scrollIntoViewIfNeeded();
  const box = (await game.boundingBox())!;
  const find = async (): Promise<[number, number] | undefined> => {
    const hits = JSON.parse(
      (await game.getAttribute("data-world-hits")) || "{}",
    );
    if (!hits[id]) return;
    const [x, y] = [box.x + hits[id][0], box.y + hits[id][1]];
    const clear = await page.evaluate(
      ([x, y]) =>
        document.elementFromPoint(x, y)?.matches("canvas[data-scene]"),
      [x, y],
    );
    return clear ? [x, y] : undefined;
  };
  let point = await find();
  for (let turn = 0; !point && turn < 24; turn++) {
    const yaw = await game.getAttribute("data-world-yaw");
    const x = box.x + box.width * 0.62,
      y = box.y + box.height * 0.52;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 45, y, { steps: 3 });
    await page.mouse.up();
    await expect(game).not.toHaveAttribute("data-world-yaw", yaw!);
    point = await find();
  }
  expect(point, id + " can be reached in 3D").toBeDefined();
  if (mobile) await page.touchscreen.tap(...point!);
  else await page.mouse.click(...point!);
}
