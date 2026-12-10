import { expect, test } from "@playwright/test";

test("the retail journal reports a saved H11 handoff outside working hours without modifying progress", async ({
  page,
}) => {
  const key = "lingotrip:life:career:retail:v1:substitute:china";
  const travel = "lingotrip:rpg:inventory:beijing:v1";
  const completed = JSON.stringify({
    version: 1,
    qualifiedDay: 1,
    startedDay: 2,
    stage: "handed-over",
  });
  await page.addInitScript(
    ({ key, completed, travel }) => {
      const seed = (key: string, value: string) => {
        if (localStorage.getItem(key) === null)
          localStorage.setItem(key, value);
      };
      seed(
        "lingotrip:life:character:v1:china",
        JSON.stringify({
          version: 1,
          revision: 1,
          character: {
            name: "An",
            role: "retail",
            destination: "china",
            goal: "career",
            beginning: "settling",
            look: "traveler-male",
          },
        }),
      );
      seed(
        "lingotrip:life:clock:v1:china",
        JSON.stringify({
          version: 1,
          destination: "china",
          clock: { version: 1, elapsedMinutes: 2 * 1440 + 20 * 60 },
        }),
      );
      seed(key, completed);
      seed(travel, "travel-read-only");
    },
    { key, completed, travel },
  );
  await page.goto("/?life=walk&destination=china");
  const journal = page.getByRole("region", { name: "Nhật ký nghề Life" });
  await expect(journal).toBeVisible();
  await journal.getByText("Nhật ký nghề", { exact: true }).click();
  await expect(journal.getByText("Đề nghị đồ uống thay thế")).toBeVisible();
  await expect(journal.getByText("Đã hoàn thành")).toBeVisible();
  await expect(journal.getByText("Ngày nhận yêu cầu: 2.")).toBeVisible();
  expect(
    await page.evaluate(
      (keys) => keys.map((k) => localStorage.getItem(k)),
      [key, travel],
    ),
  ).toEqual([completed, "travel-read-only"]);
  await page.evaluate((key) => localStorage.setItem(key, "broken save"), key);
  await journal.getByText("Nhật ký nghề", { exact: true }).click();
  await journal.getByText("Nhật ký nghề", { exact: true }).click();
  await expect(journal.getByRole("status")).toContainText(
    "Không đọc được nhật ký nghề",
  );
  expect(await page.evaluate((k) => localStorage.getItem(k), key)).toBe(
    "broken save",
  );
});
