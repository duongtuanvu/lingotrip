import { expect, test, type Page } from "@playwright/test";

async function startLife(
  page: Page,
  role: "student" | "hospitality",
  elapsedMinutes: number,
) {
  await page.addInitScript(
    ({ role, elapsedMinutes }) => {
      if (!localStorage.getItem("lingotrip:life:character:v1:china")) {
        localStorage.setItem(
          "lingotrip:life:character:v1:china",
          JSON.stringify({
            version: 1,
            revision: 1,
            character: {
              destination: "china",
              look: "traveler-male",
              role,
              beginning: "settling",
              goal: "friends",
              name: "Lữ khách An",
            },
          }),
        );
        localStorage.setItem(
          "lingotrip:life:clock:v1:china",
          JSON.stringify({
            version: 1,
            destination: "china",
            clock: { version: 1, elapsedMinutes },
          }),
        );
      }
    },
    { role, elapsedMinutes },
  );
  await page.goto("/?life=walk&destination=china");
}

test("student's lesson becomes active as Life wait reaches the start time", async ({
  page,
  isMobile,
}) => {
  await startLife(page, "student", 8 * 60 + 45);
  const schedule = page.getByRole("region", { name: "Lịch học" });
  await expect(schedule).toContainText(
    "Buổi học tiếp theo: Thứ Hai, ngày 1, từ 09:00 đến 12:00.",
  );
  const wait = page.getByRole("button", { name: "Chờ 15 phút" });
  await expect(wait).toBeEnabled();
  if (isMobile) await wait.tap();
  else await wait.click();
  await expect(schedule).toContainText(
    "Buổi học đang diễn ra: Thứ Hai, ngày 1, từ 09:00 đến 12:00.",
  );
  await page.reload();
  await expect(schedule).toContainText("Buổi học đang diễn ra");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(await page.evaluate(() => innerWidth));
});

test("role-specific rest day shows next shift in the game calendar", async ({
  page,
}) => {
  await startLife(page, "hospitality", 8 * 60);
  const schedule = page.getByRole("region", { name: "Lịch làm việc" });
  await expect(schedule).toContainText("Hôm nay bạn được nghỉ.");
  await expect(schedule).toContainText(
    "Ca làm tiếp theo: Thứ Tư, ngày 3, từ 14:00 đến 18:00.",
  );
});
