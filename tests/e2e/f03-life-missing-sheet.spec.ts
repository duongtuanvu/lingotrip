import { expect, test } from "@playwright/test";

test.use({ serviceWorkers: "block" });

for (const failure of ["missing", "wrong-size"] as const) {
  test(`Life remains playable with a ${failure} outfit sheet and leaves the choice saved`, async ({
    page,
    isMobile,
  }) => {
    const saveKey = "lingotrip:life:character:v1:china";
    const original = JSON.stringify({
      version: 1,
      revision: 4,
      character: {
        name: "Minh An",
        destination: "china",
        look: "traveler-female",
        hair: "loose",
        outfit: "office",
        role: "logistics",
        beginning: "settling",
        goal: "career",
      },
    });
    await page.addInitScript(
      ({ saveKey, original }) => {
        if (localStorage.getItem(saveKey) === null)
          localStorage.setItem(saveKey, original);
      },
      { saveKey, original },
    );

    let outfitRequests = 0;
    await page.route(
      "**/art/life-wardrobe-walk/female-loose-office.webp",
      async (route) => {
        outfitRequests++;
        if (failure === "missing") {
          await route.fulfill({
            status: 404,
            contentType: "text/plain",
            body: "Missing",
          });
        } else {
          await route.fulfill({
            status: 200,
            contentType: "image/png",
            body: Buffer.from(
              "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aCh0AAAAASUVORK5CYII=",
              "base64",
            ),
          });
        }
      },
    );
    const pageErrors: string[] = [];
    page.on("pageerror", ({ message }) => pageErrors.push(message));

    await page.goto("/?life=walk&destination=china");
    const stage = page.getByRole("region", { name: "Khu đi thử Life" });
    const canvas = stage.locator("canvas");
    await expect(canvas).toHaveAttribute("data-scene", "hotel");
    await expect(canvas).toHaveAttribute("data-camera-zoom", /\d/);
    await expect.poll(() => outfitRequests).toBeGreaterThan(0);
    await expect(canvas).not.toHaveAttribute("data-life-appearance", /.+/);
    // Phones give the header's space to the map.
    if (!isMobile)
      await expect(
        page.getByRole("heading", { name: "Minh An" }),
      ).toBeVisible();

    const location = await stage.getAttribute("data-position");
    await page.keyboard.down("ArrowRight");
    try {
      await expect(stage).not.toHaveAttribute("data-position", location!);
    } finally {
      await page.keyboard.up("ArrowRight");
    }
    expect(
      await page.evaluate((key) => localStorage.getItem(key), saveKey),
    ).toBe(original);
    expect(pageErrors).toEqual([]);
  });
}
