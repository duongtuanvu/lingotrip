import { test } from "@playwright/test";
import { expectWorldDensity } from "./hidpi-world-fixture.ts";

const publicWorlds = [
  ["chợ Bắc Kinh", "market"],
  ["phố Đông Thành", "dongcheng"],
  ["ngõ hutong", "hutong"],
  ["công viên Bắc Hải", "beihai"],
  ["Cố Cung", "palace"],
  ["ga tàu điện London", "london-tube"],
  ["quán cà phê London", "london-cafe"],
] as const;

for (const [label, world] of publicWorlds) {
  test(`Canvas và nhãn thích ứng theo mật độ điểm ảnh tại ${label}`, async ({
    page,
  }) => {
    await expectWorldDensity(page, world, "travel");
  });
}
