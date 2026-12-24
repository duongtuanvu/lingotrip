import { expect, test } from "@playwright/test";
import { resolveLifeStart } from "../../packages/core/life-start-scenario.ts";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { fresh } from "../../packages/core/profile.ts";

test("Life walk starts both regions without changing the regular journey", async ({
  page,
  isMobile,
}) => {
  await page.addInitScript(
    (profile) => {
      if (!localStorage.getItem("lingotrip:profile:v1"))
        localStorage.setItem("lingotrip:profile:v1", JSON.stringify(profile));
      for (const destination of ["china", "uk"]) {
        const key = "lingotrip:life:character:v1:" + destination;
        if (!localStorage.getItem(key))
          localStorage.setItem(
            key,
            JSON.stringify({
              version: 1,
              revision: 1,
              character: {
                destination,
                look: "traveler-male",
                role: "logistics",
                beginning: "arrival",
                goal: "friends",
                name: destination === "china" ? "Lữ khách An" : "Lữ khách Mai",
              },
            }),
          );
      }
    },
    { ...fresh("market"), name: "Chuyến đi cũ" },
  );
  for (const country of ["china", "uk"] as const) {
    const start = resolveLifeStart(country, "arrival");
    await page.goto(`/?life=walk&destination=${country}`);
    const stage = page.getByRole("region", { name: "Khu đi thử Life" });
    await expect(stage).toHaveAttribute("data-world", start.world);
    const canvas = stage.locator("canvas");
    await expect(canvas).toHaveAttribute("data-camera-zoom", /\d/);
    await expect(stage).toHaveAttribute(
      "data-position",
      start.position.x.toFixed(2) + "," + start.position.y.toFixed(2),
    );
    // Phones give the header's space to the map.
    if (!isMobile)
      await expect(
        page.getByRole("heading", {
          name: country === "china" ? "Lữ khách An" : "Lữ khách Mai",
        }),
      ).toBeVisible();
    if (process.env.LINGO_LIFE_EVIDENCE) {
      await page.screenshot({
        path: `${process.env.LINGO_LIFE_EVIDENCE}/walk-${country}-${page.viewportSize()!.width}.jpg`,
        type: "jpeg",
        quality: 88,
        fullPage: true,
      });
    }
    const before = await stage.getAttribute("data-position");
    if (isMobile) {
      const box = (await canvas.boundingBox())!;
      const zoom = Number(await canvas.getAttribute("data-camera-zoom"));
      const cx = Number(await canvas.getAttribute("data-camera-x"));
      const cy = Number(await canvas.getAttribute("data-camera-y"));
      const [x, y] = before!.split(",").map(Number);
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const p = layerProject({ x: x + dx, y: y + dy });
        const hit = {
          x: box.x + box.width / 2 + (p.x - cx) * zoom,
          y: box.y + box.height / 2 + (p.y - cy) * zoom,
        };
        if (
          hit.x < box.x ||
          hit.y < box.y ||
          hit.x > box.x + box.width ||
          hit.y > box.y + box.height
        )
          continue;
        await page.touchscreen.tap(hit.x, hit.y);
        await page.waitForTimeout(650);
        if (before !== (await stage.getAttribute("data-position"))) break;
      }
    } else {
      for (const key of ["d", "a", "s", "w"]) {
        await page.keyboard.down(key);
        await page.waitForTimeout(270);
        await page.keyboard.up(key);
        if (before !== (await stage.getAttribute("data-position"))) break;
      }
    }
    await expect(stage).not.toHaveAttribute("data-position", before!);
    // Read the settled position and the saved position in the same frame.
    // A keyup can land between earlier locator and final movement updates.
    await expect
      .poll(() =>
        page.evaluate(
          ({ destination, previous }) => {
            const raw = localStorage.getItem(
              "lingotrip:life:walk:v1:" + destination,
            );
            const shown = document
              .querySelector('[aria-label="Khu đi thử Life"]')
              ?.getAttribute("data-position");
            if (!raw || !shown || shown === previous) return false;
            const p = JSON.parse(raw).walk.position;
            return p.x.toFixed(2) + "," + p.y.toFixed(2) === shown;
          },
          { destination: country, previous: before },
        ),
      )
      .toBe(true);
    const at = await stage.getAttribute("data-position");
    await page.reload();
    await expect(canvas).toHaveAttribute("data-camera-zoom", /\d/);
    await expect(stage).toHaveAttribute("data-position", at!);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(await page.evaluate(() => innerWidth));
  }
  await page.getByRole("link", { name: "Chơi chế độ Du lịch" }).click();
  await expect(
    page.getByRole("button", { name: "Hồ sơ lữ khách" }),
  ).toContainText("Chuyến đi cũ");
  const journey = await page.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem("lingotrip:profile:v1")!);
    return saved.profile ?? saved;
  });
  expect(journey.world).toBe("market");
});

test("the normal Life profile launches its saved settling start", async ({
  page,
}) => {
  await page.goto("/?mode=travel");
  await page.getByRole("button", { name: "Hồ sơ lữ khách" }).click();
  await page
    .getByRole("button", { name: "Tạo nhân vật cho hành trình mới" })
    .click();
  const form = page.getByRole("dialog", { name: "Tạo nhân vật", exact: true });
  await form.getByLabel("Tên hiển thị").fill("Lữ khách An");
  await form.getByLabel("Hoàn cảnh khởi đầu").selectOption("settling");
  await form.getByRole("button", { name: "Lưu nhân vật mới" }).click();
  await expect(form.getByRole("status")).toContainText("Đã lưu");
  await form.getByRole("link", { name: "Đi thử với nhân vật đã lưu" }).click();
  await expect(
    page.getByRole("region", { name: "Khu đi thử Life" }),
  ).toHaveAttribute("data-world", "hotel");
  expect(new URL(page.url()).searchParams.has("visual-style")).toBe(false);
  await page.getByRole("link", { name: "Chỉnh nhân vật" }).click();
  await expect(
    page
      .getByRole("region", { name: "Tạo nhân vật" })
      .getByLabel("Tên hiển thị"),
  ).toHaveValue("Lữ khách An");
});
