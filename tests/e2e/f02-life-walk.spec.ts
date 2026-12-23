import { expect, test } from "@playwright/test";
import { resolveLifeStart } from "../../packages/core/life-start-scenario.ts";
import { fresh } from "../../packages/core/profile.ts";

test("Life walk starts both regions without changing the regular journey", async ({
  page,
  isMobile,
}) => {
  // This round trip cold-starts and reloads two distinct 3D worlds.
  test.setTimeout(150_000);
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
    await expect(stage).toHaveAttribute("data-frame-ready", "true", {
      timeout: 30_000,
    });
    await expect(canvas).toHaveAttribute("data-camera-zoom", /\d/);
    await expect(stage).toHaveAttribute(
      "data-position",
      start.position.x.toFixed(2) + "," + start.position.y.toFixed(2),
    );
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
      await canvas.scrollIntoViewIfNeeded();
      const box = (await canvas.boundingBox())!;
      // Point at the visible floor beside the player in the current view,
      // not at legacy isometric coordinates. Never tap through a HUD control.
      for (const [fx, fy] of [
        [0.59, 0.73],
        [0.39, 0.72],
        [0.58, 0.8],
        [0.37, 0.8],
      ]) {
        const x = box.x + box.width * fx!,
          y = box.y + box.height * fy!;
        if (
          !(await canvas.evaluate(
            (el, p) => document.elementFromPoint(p.x, p.y) === el,
            { x, y },
          ))
        )
          continue;
        await page.touchscreen.tap(x, y);
        try {
          await expect(stage).not.toHaveAttribute("data-position", before!, {
            timeout: 2000,
          });
          break;
        } catch {
          // Furniture or a blocked floor square may prevent movement.
        }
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
    // A tap can keep walking after its first frame. Read an identical position
    // from the visible stage and save, then require both to stay there.
    const readSettled = () =>
      page.evaluate(
        ({ destination, previous }) => {
          const stage = document.querySelector(
            '[aria-label="Khu đi thử Life"]',
          );
          const shown = stage?.getAttribute("data-position");
          const raw = localStorage.getItem(
            "lingotrip:life:walk:v1:" + destination,
          );
          if (!shown || shown === previous || !raw) return null;
          const p = JSON.parse(raw).walk.position;
          return p.x.toFixed(2) + "," + p.y.toFixed(2) === shown ? shown : null;
        },
        { destination: country, previous: before },
      );
    let at: string | null = null;
    await expect
      .poll(
        async () => {
          const prev = await readSettled();
          if (!prev) return false;
          await page.waitForTimeout(450);
          at = await readSettled();
          return at === prev;
        },
        { timeout: 15000 },
      )
      .toBe(true);
    await page.reload();
    await expect(stage).toHaveAttribute("data-frame-ready", "true", {
      timeout: 30_000,
    });
    await expect(canvas).toHaveAttribute("data-camera-zoom", /\d/);
    await expect(stage).toHaveAttribute("data-position", at!);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(await page.evaluate(() => innerWidth));
    // The compact HUD deliberately has no character-name heading. Use the
    // actual edit link to check the persisted name rather than CSS visibility.
    const edit = page.getByRole("link", {
      name: "Chỉnh nhân vật",
      exact: true,
    });
    await edit.click();
    await expect(page).toHaveURL(
      (u) =>
        u.searchParams.get("life") === "create" &&
        u.searchParams.get("destination") === country,
    );
    await expect(
      page
        .getByRole("region", { name: "Tạo nhân vật" })
        .getByLabel("Tên hiển thị"),
    ).toHaveValue(country === "china" ? "Lữ khách An" : "Lữ khách Mai");
    if (country === "uk") {
      await page.goBack();
      await expect(stage).toHaveAttribute("data-world", start.world);
    }
  }
  const travel = page.getByRole("link", {
    name: "Chơi chế độ Du lịch",
    exact: true,
  });
  await expect(travel).toHaveAttribute("href", "/?mode=travel");
  await travel.click();
  await expect(page).toHaveURL(
    (url) => url.pathname === "/" && url.search === "?mode=travel",
  );
  await expect(
    page.getByRole("button", { name: "Hồ sơ lữ khách" }),
  ).toContainText("Chuyến đi cũ");
  await page.getByRole("button", { name: "Hồ sơ lữ khách" }).click();
  await expect(page.getByRole("dialog").getByLabel("Tên hiển thị")).toHaveValue(
    "Chuyến đi cũ",
  );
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
