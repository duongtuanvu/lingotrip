import { test } from "@playwright/test";
import { playFreshPayrollWeek } from "./helpers/j11-fresh-payroll-week.ts";

test("fresh Life logistics week pays four previously unclaimed shifts once, after Friday", async ({
  page,
  isMobile,
  browserName,
}, info) => {
  test.setTimeout(600_000);
  await playFreshPayrollWeek(page, isMobile, browserName, info);
});
