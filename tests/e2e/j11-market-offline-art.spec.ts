import { expect, test } from "@playwright/test";

const fixture = {
  "lingotrip:life:character:v1:china": {
    version: 1,
    revision: 1,
    character: {
      destination: "china",
      name: "An Nhiên",
      role: "office",
      goal: "career",
      beginning: "settling",
      look: "traveler-male",
    },
  },
  "lingotrip:life:walk:v1:china": {
    version: 1,
    walk: { world: "market", position: { x: 10.2, y: 10.85 } },
  },
};
const assets = [
  "/art/market-cartoon/inward-seasonal.webp",
  "/art/market-cartoon/inward-greens.webp",
  "/art/market-cartoon/inward-spices.webp",
  "/art/chibi/market-seasonal-vendor-inward.webp",
  "/art/chibi/market-greens-vendor-inward.webp",
  "/art/chibi/market-spice-vendor-inward.webp",
];

test("Beijing market reloads the counter art and unchanged Life state offline", async ({
  page,
  context,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "Chromium network-offline mode");
  test.setTimeout(75_000);
  await page.addInitScript((records) => {
    for (const [key, value] of Object.entries(records)) {
      if (localStorage.getItem(key) === null)
        localStorage.setItem(key, JSON.stringify(value));
    }
  }, fixture);
  await page.goto("/?mode=life&life=walk&destination=china");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect
    .poll(() =>
      page.evaluate(() => Boolean(navigator.serviceWorker.controller)),
    )
    .toBe(true);
  const stage = page.getByRole("region", { name: "Khu đi thử Life" });
  const canvas = stage.locator("canvas");
  await expect(canvas).toHaveAttribute("data-scene", "market");
  await expect(stage).toHaveAttribute("data-position", "10.20,10.85");
  const records = () =>
    page.evaluate(
      (keys) => keys.map((key) => localStorage.getItem(key)),
      [
        ...Object.keys(fixture),
        "lingotrip:life:wallet:v1:china",
        "lingotrip:rpg:inventory:beijing:v1",
      ],
    );
  const before = await records();
  expect(before.slice(2)).toEqual([null, null]);

  await context.setOffline(true);
  try {
    expect((await page.reload())?.fromServiceWorker()).toBe(true);
    await expect.poll(() => page.evaluate(() => navigator.onLine)).toBe(false);
    await expect(canvas).toHaveAttribute("data-scene", "market");
    await expect(stage).toHaveAttribute("data-position", "10.20,10.85");
    for (const id of ["aromatics", "greens-shelf", "seasonal-fruit"]) {
      await expect(canvas).toHaveAttribute(
        "data-market-cartoon-fixtures",
        new RegExp(id, "u"),
      );
    }
    const images = await page.evaluate(
      (urls) =>
        Promise.all(
          urls.map(async (url) => {
            const response = await fetch(url);
            return {
              url,
              ok: response.ok,
              type: response.headers.get("content-type"),
              bytes: (await response.arrayBuffer()).byteLength,
            };
          }),
        ),
      assets,
    );
    for (const img of images) {
      expect(img.ok, img.url).toBe(true);
      expect(img.type, img.url).toMatch(/^image\/webp/u);
      expect(img.bytes, img.url).toBeGreaterThan(0);
    }
    expect(await records()).toEqual(before);
  } finally {
    await context.setOffline(false);
  }
});
