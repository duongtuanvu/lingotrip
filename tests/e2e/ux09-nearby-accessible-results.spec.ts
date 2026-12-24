import { expect, test } from "@playwright/test";
import { fresh } from "../../packages/core/profile.ts";

test.beforeEach(async ({ page }) => {
  const profile = fresh("pek-arrivals");
  profile.interactions = ["pek-arrivals-mei", "pek-arrivals-bags-info"];
  await page.addInitScript((guest) => {
    localStorage.setItem("lingotrip:profile:v1", JSON.stringify(guest));
    localStorage.setItem(
      "lingotrip:quests:v1",
      JSON.stringify({ version: 1, active: "arrival-v1", completed: {} }),
    );
  }, profile);
  await page.goto("/?mode=travel");
  await expect(
    page.getByRole("region", { name: "Thế giới trò chơi" }).locator("canvas"),
  ).toHaveAttribute("data-scene", "pek-arrivals");
});

test("nearby rows retain exact names and expose action and relevant metadata", async ({
  page,
  isMobile,
}) => {
  const open = page.getByRole("button", {
    name: "Tương tác quanh đây",
    exact: true,
  });
  if (isMobile) await open.tap();
  else await open.click();
  const nearby = page.getByRole("dialog", { name: "Tương tác quanh đây" });
  const npc = nearby.getByRole("button", { name: "Lý Mai", exact: true });
  const prop = nearby.getByRole("button", {
    name: "Biển nhận hành lý",
    exact: true,
  });
  const portal = nearby.getByRole("button", {
    name: "Xuống Airport Express",
    exact: true,
  });
  await expect(npc).toHaveAccessibleDescription(
    "Nói chuyện Nhân viên sân bay Mục tiêu",
  );
  await expect(prop).toHaveAccessibleDescription("Xem Đã gặp");
  await expect(portal).toHaveAccessibleDescription("Đi qua Ga Đông Trực Môn");

  const collectIds = () =>
    nearby
      .locator(".nearby button")
      .evaluateAll((rows) =>
        rows.flatMap((row) =>
          (row.getAttribute("aria-describedby") ?? "")
            .split(/\s+/)
            .filter(Boolean),
        ),
      );
  const ids = await collectIds();
  expect(ids.length).toBeGreaterThan(3);
  expect(new Set(ids).size).toBe(ids.length);
  const npcIds = await npc.getAttribute("aria-describedby");
  const search = nearby.getByRole("searchbox", { name: "Tìm điểm quanh đây" });
  await search.fill("ly mai");
  await expect(npc).toHaveAttribute("aria-describedby", npcIds!);
  await expect(npc).toHaveAccessibleName("Lý Mai");
});

test("accent-free search updates one polite results status and can be cleared by keyboard", async ({
  page,
  isMobile,
}) => {
  const open = page.getByRole("button", {
    name: "Tương tác quanh đây",
    exact: true,
  });
  await expect(open).toBeEnabled();
  if (isMobile) await open.tap();
  else {
    await open.focus();
    await page.keyboard.press("Enter");
  }
  const nearby = page.getByRole("dialog", { name: "Tương tác quanh đây" });
  const rowButtons = nearby.locator(".nearby button");
  const count = await rowButtons.count();
  expect(count).toBeGreaterThanOrEqual(6);
  const status = nearby.getByRole("status");
  await expect(status).toHaveCount(1);
  await expect(status).toHaveText("");
  const originalStatus = (await status.elementHandle())!;
  const search = nearby.getByRole("searchbox", { name: "Tìm điểm quanh đây" });
  await search.fill("khong-co-diem-nay");
  await expect(status).toHaveText(
    "Không tìm thấy điểm phù hợp. Bạn hãy thử từ khác.",
  );
  await expect(rowButtons).toHaveCount(0);
  await expect(search).toBeFocused();
  await search.press("ControlOrMeta+A");
  await search.press("Backspace");
  await expect(search).toHaveValue("");
  await expect(search).toBeFocused();
  await expect(status).toHaveText(`${count} điểm tương tác.`);
  await expect(rowButtons).toHaveCount(count);
  await search.fill("bien nhan hanh ly");
  await expect(status).toHaveText("1 điểm phù hợp.");
  await expect(status).toHaveCount(1);
  expect(
    await status.evaluate(
      (node, original) => node === original,
      originalStatus,
    ),
  ).toBe(true);
  const prop = nearby.getByRole("button", {
    name: "Biển nhận hành lý",
    exact: true,
  });
  if (isMobile) await prop.tap();
  else {
    await page.keyboard.press("Tab");
    await expect(prop).toBeFocused();
    await page.keyboard.press("Enter");
  }
  const details = page.getByRole("dialog", { name: "Biển nhận hành lý" });
  await expect(details).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(details).toHaveCount(0);
  await expect(open).toBeFocused();
});
