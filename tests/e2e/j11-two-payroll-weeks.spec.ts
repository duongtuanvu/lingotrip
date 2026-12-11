import { test } from "@playwright/test";
import {
  playFreshPayrollWeek,
  playSecondFreshPayrollWeek,
} from "./helpers/j11-fresh-payroll-week.ts";

test("fresh logistics character works two real weeks and claims each closed payroll once", async ({
  page,
  isMobile,
  browserName,
}, info) => {
  test.setTimeout(660_000);
  await playFreshPayrollWeek(page, isMobile, browserName, info, {
    capture: false,
  });
  await playSecondFreshPayrollWeek(page, isMobile);
});
