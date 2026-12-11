import { expect, test, type Page } from "@playwright/test";
import { atScene } from "./helpers/j11-hospitality.ts";

const key = "lingotrip:life:clock:v1:china";
const profileKey = "lingotrip:life:character:v1:china";

async function openLife(page: Page, time: number) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(
    ({ key, profileKey, time }) => {
      if (!localStorage.getItem(profileKey))
        localStorage.setItem(
          profileKey,
          JSON.stringify({
            version: 1,
            revision: 1,
            character: {
              destination: "china",
              name: "An",
              role: "logistics",
              goal: "career",
              beginning: "settling",
              look: "traveler-male",
            },
          }),
        );
      if (!localStorage.getItem(key))
        localStorage.setItem(
          key,
          JSON.stringify({
            version: 1,
            destination: "china",
            clock: { version: 1, elapsedMinutes: time },
          }),
        );
    },
    { key, profileKey, time },
  );
  await page.goto("/?mode=life&life=walk&destination=china");
  await atScene(page, "hotel");
}

const menu = (page: Page) =>
  page
    .getByRole("navigation", { name: "Thanh công cụ Life" })
    .getByRole("button", { name: "Menu", exact: true });

async function openClock(page: Page) {
  await menu(page).click();
  const dialog = page.getByRole("dialog", { name: "Menu", exact: true });
  const toggle = dialog.getByRole("button", {
    name: "Đồng hồ và lịch làm việc",
  });
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  const clock = dialog.getByRole("region", { name: "Đồng hồ trong game" });
  await expect(clock).toBeVisible();
  await expect(page.locator('[aria-label="Đồng hồ trong game"]')).toHaveCount(
    1,
  );
  return { dialog, clock, toggle };
}

test("the Life menu uses the same clock and does not scroll the game", async ({
  page,
}, info) => {
  await openLife(page, 480);
  const scroll = () => page.evaluate(() => window.scrollY);
  const top = await scroll();
  const { dialog, clock, toggle } = await openClock(page);
  expect(await scroll()).toBe(top);
  await expect(
    clock.getByRole("region", { name: "Lịch làm việc" }),
  ).toContainText("08:00");
  await expect(
    clock.getByRole("button", { name: "Chờ 15 phút" }),
  ).toBeInViewport();
  await clock
    .getByRole("combobox", { name: "Tốc độ đồng hồ" })
    .selectOption("slow");
  await clock.getByRole("button", { name: "Chờ 15 phút" }).click();
  await expect(clock.getByLabel("Thời gian trong game")).toContainText("08:15");
  if (info.project.name !== "desktop")
    await page.screenshot({ path: info.outputPath("life-clock-in-menu.png") });

  await clock
    .getByRole("button", { name: "Chạy đồng hồ", exact: true })
    .click();
  await expect(clock).toContainText("Đồng hồ tạm dừng trong lúc bạn đọc.");
  await toggle.click();
  await expect(clock).toHaveCount(0);
  await expect(page.locator('[aria-label="Đồng hồ trong game"]')).toHaveCount(
    1,
  );
  await toggle.click();
  await expect(
    clock.getByRole("combobox", { name: "Tốc độ đồng hồ" }),
  ).toHaveValue("slow");
  await expect(clock.getByLabel("Thời gian trong game")).toContainText("08:15");
  await clock
    .getByRole("button", { name: "Tạm dừng đồng hồ", exact: true })
    .click();
  await dialog.getByRole("button", { name: "Đóng", exact: true }).click();
  await expect(menu(page)).toBeFocused();
  expect(await scroll()).toBe(top);
  await expect(page.getByLabel("Thời gian trong game")).toContainText("08:15");

  await page.reload();
  await atScene(page, "hotel");
  await expect(page.getByLabel("Thời gian trong game")).toContainText("08:15");
});

test("waiting across a shift in the HUD keeps the same confirmation and permits the next shift", async ({
  page,
}) => {
  await openLife(page, 705);
  const { clock, dialog } = await openClock(page);
  await expect(clock.getByLabel("Thời gian trong game")).toContainText("11:45");
  const wait = clock.getByRole("button", { name: "Chờ 15 phút", exact: true });
  const warning = clock.getByRole("group", { name: "Chờ qua mốc ca" });
  await wait.click();
  await expect(warning).toContainText("kết thúc ca đang diễn ra");
  await warning.getByRole("button", { name: "Không chờ" }).click();
  await expect(clock.getByLabel("Thời gian trong game")).toContainText("11:45");
  await wait.click();
  await dialog.getByRole("button", { name: "Đóng", exact: true }).click();
  const resumed = await openClock(page);
  await expect(warning).toBeVisible();
  await warning.getByRole("button", { name: "Xác nhận chờ" }).click();
  await expect(clock.getByLabel("Thời gian trong game")).toContainText("12:00");
  await resumed.clock
    .getByRole("button", { name: "Chờ đến ca làm tiếp theo" })
    .click();
  await expect(clock.getByLabel("Thời gian trong game")).toContainText(
    /Ngày 2.*08:00/u,
  );
});
