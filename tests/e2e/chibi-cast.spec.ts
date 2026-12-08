import { expect, test } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";

test("Nam and Nữ persist, and appear in the playable Cố Cung art view", async ({
  page,
  isMobile,
}, info) => {
  await page.addInitScript(
    (p) => {
      if (!localStorage.getItem("lingotrip:profile:v1"))
        localStorage.setItem("lingotrip:profile:v1", JSON.stringify(p));
    },
    { ...fresh("palace"), avatar: "player" },
  );
  const loadedImages = new Set<string>();
  page.on("response", (r) => {
    const path = new URL(r.url()).pathname;
    if (r.ok() && path.startsWith("/art/chibi/")) loadedImages.add(path);
  });
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: "Tương tác quanh đây" }),
  ).toBeEnabled({ timeout: 15_000 });
  const profile = page.getByRole("button", { name: "Hồ sơ lữ khách" });
  await profile.click();
  await expect(
    page.getByRole("button", { name: "Gạch nung", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Nam", exact: true }).click();
  await page.getByRole("button", { name: "Lưu hồ sơ" }).click();
  await expect(profile.locator("img")).toHaveAttribute(
    "src",
    "/art/chibi/male-front.webp",
  );
  if (!isMobile) {
    await page.getByRole("button", { name: "Ngắm Cố Cung" }).click();
    await expect(page.getByRole("img", { name: "Nhân vật Nam" })).toBeVisible();
    await expect(
      page.getByRole("img", { name: "Nhân vật Nam" }),
    ).toHaveJSProperty("complete", true);
    await page.screenshot({ path: info.outputPath("nam.png") });
    await page.getByRole("button", { name: "Đóng", exact: true }).click();
  }
  await profile.click();
  await page.getByRole("button", { name: "Nữ", exact: true }).click();
  await page.getByRole("button", { name: "Lưu hồ sơ" }).click();
  await page.reload();
  await expect(profile.locator("img")).toHaveAttribute(
    "src",
    /female-front\.webp$/,
  );
  await page.getByRole("button", { name: "Ngắm Cố Cung" }).click();
  const view = page.getByRole("region", { name: "Cảnh chibi ở Cố Cung" });
  const actor = view.getByRole("img", { name: "Nhân vật Nữ" });
  await expect(actor).toHaveAttribute("src", /female-front\.webp$/);
  await view.getByRole("button", { name: "Góc sau vai" }).click();
  await expect(actor).toHaveAttribute("src", /female-back\.webp$/);
  const stage = view.locator("[data-walk-y]");
  await view.focus();
  await page.keyboard.down("ArrowUp");
  await expect(stage).not.toHaveAttribute("data-walk-y", "94.00");
  await page.keyboard.up("ArrowUp");
  await view.getByRole("button", { name: "Xem chính diện" }).click();
  await expect(actor).toHaveAttribute("src", /female-front\.webp$/);
  await expect(actor).toHaveJSProperty("complete", true);
  await page.screenshot({ path: info.outputPath("nu.png") });
  await page.getByRole("button", { name: "Đóng", exact: true }).click();
  await expect(
    page.getByRole("region", { name: "Thế giới trò chơi" }),
  ).toHaveAttribute("data-world", "palace");
  for (const name of [
    "palace",
    "male-front",
    "male-back",
    "female-front",
    "female-back",
  ]) {
    expect(loadedImages.has("/art/chibi/" + name + ".webp"), name).toBe(true);
  }
});
