import { expect, test } from "@playwright/test";

test("an older Life profile and the regular game both keep their original player", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "lingotrip:life:character:v1:china",
      JSON.stringify({
        version: 1,
        revision: 1,
        character: {
          name: "Hồ sơ Life cũ",
          destination: "china",
          look: "traveler-female",
          role: "logistics",
          beginning: "settling",
          goal: "independence",
        },
      }),
    );
  });
  await page.goto("/?life=walk&destination=china");
  const life = page.locator("canvas");
  await expect(life).toHaveAttribute("data-scene", "hotel");
  await expect(life).toHaveAttribute("data-camera-zoom", /\d/);
  await expect(life).not.toHaveAttribute("data-life-appearance", /.+/);
  await page.getByRole("link", { name: "Chơi chế độ Du lịch" }).click();
  await expect(page.locator("canvas")).toHaveAttribute(
    "data-camera-zoom",
    /\d/,
  );
  await expect(page.locator("canvas")).not.toHaveAttribute(
    "data-life-appearance",
    /.+/,
  );
  await expect(
    page.getByRole("heading", { name: "Hồ sơ Life cũ" }),
  ).toHaveCount(0);
});
