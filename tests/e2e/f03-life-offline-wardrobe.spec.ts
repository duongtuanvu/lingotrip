import { expect, test } from "@playwright/test";

test("Life walk animates a saved outfit and redraws it offline", async ({
  page,
  context,
}) => {
  test.setTimeout(65_000);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/?life=create");
  const studio = page.getByRole("region", { name: "Tạo nhân vật" });
  await studio.getByLabel("Tên hiển thị").fill("Châu An");
  await studio.getByLabel("Hoàn cảnh khởi đầu").selectOption("settling");
  await studio.getByLabel("Kiểu tóc").selectOption("loose");
  await studio
    .getByRole("combobox", { name: "Trang phục" })
    .selectOption("office");
  await studio.getByRole("button", { name: "Lưu nhân vật mới" }).click();
  await expect(studio.getByRole("status")).toHaveText(
    "Đã lưu nhân vật trên thiết bị này.",
  );
  await studio
    .getByRole("link", { name: "Đi thử với nhân vật đã lưu" })
    .click();
  const canvas = page
    .getByRole("region", { name: "Khu đi thử Life" })
    .locator("canvas");
  await expect(canvas).toHaveAttribute(
    "data-life-appearance",
    "female-loose-office",
    { timeout: 15000 },
  );
  await expect(canvas).toHaveAttribute("data-player-pose", "idle");
  const facingBefore = await canvas.getAttribute("data-facing");
  await page.keyboard.down("ArrowRight");
  try {
    await expect(canvas).toHaveAttribute("data-player-pose", /^walk:/);
    await expect(canvas).not.toHaveAttribute("data-facing", facingBefore ?? "");
    await expect(canvas).toHaveAttribute(
      "data-life-appearance",
      "female-loose-office",
    );
  } finally {
    await page.keyboard.up("ArrowRight");
  }
  await expect(canvas).toHaveAttribute("data-player-pose", "idle");
  await expect
    .poll(
      () =>
        page.evaluate(
          async () =>
            (await navigator.serviceWorker.getRegistration())?.active?.state,
        ),
      { timeout: 25000 },
    )
    .toBe("activated");
  if (
    !(await page.evaluate(() => Boolean(navigator.serviceWorker.controller)))
  ) {
    await page.reload();
  }
  await expect
    .poll(
      () => page.evaluate(() => navigator.serviceWorker.controller?.state),
      { timeout: 25000 },
    )
    .toBe("activated");
  await context.setOffline(true);
  const document = await page.reload();
  expect(document?.fromServiceWorker()).toBe(true);
  await expect(canvas).toHaveAttribute(
    "data-life-appearance",
    "female-loose-office",
  );
  const response = await page.evaluate(async () => {
    const response = await fetch(
      "/art/life-wardrobe-walk/female-loose-office.webp",
    );
    const bytes = new Uint8Array(await response.arrayBuffer());
    const fourCC = String.fromCharCode(...bytes.slice(8, 12));
    return { ok: response.ok, fourCC };
  });
  expect(response).toEqual({ ok: true, fourCC: "WEBP" });
});
