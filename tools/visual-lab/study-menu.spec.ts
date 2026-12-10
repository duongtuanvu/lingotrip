import { expect, test, type Locator } from "@playwright/test";

test("sample switcher is reachable and lands only existing opt-in experiments", async ({
  page,
  baseURL,
  isMobile,
}, info) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const world = page.locator("#world");
  const toggle = page.getByRole("button", { name: "Mẫu thử", exact: true });
  const panel = page.getByRole("region", { name: "Chọn mẫu thử" });
  const close = panel.getByRole("button", { name: "Đóng danh sách mẫu thử" });
  const activate = async (item: Locator) => {
    if (isMobile) await item.tap();
    else {
      await item.focus();
      await item.press("Enter");
    }
  };
  async function fit() {
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <= window.innerWidth &&
          document.documentElement.scrollHeight <= window.innerHeight,
      ),
    ).toBe(true);
  }
  await expect(world).toHaveAttribute("data-ready", "true");
  await expect(world).toHaveAttribute("data-room", "street");
  const originalPosition = await world.getAttribute("data-position");
  for (const control of ["Cài đặt", "Quanh đây", "Sơ đồ", "Mẫu thử"]) {
    const b = (await page
      .getByRole("button", { name: control, exact: true })
      .boundingBox())!;
    expect(b.height).toBeGreaterThanOrEqual(44);
    expect(b.x).toBeGreaterThanOrEqual(0);
    expect(b.x + b.width).toBeLessThanOrEqual(page.viewportSize()!.width + 1);
  }
  await fit();
  await activate(toggle);
  await expect(panel).toBeVisible();
  await expect(close).toBeFocused();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(
    panel.getByRole("link", { name: /^Cảnh mặc định/ }),
  ).toHaveAttribute("aria-current", "page");
  await expect(panel.getByRole("link")).toHaveCount(9);
  for (const link of await panel.getByRole("link").all()) {
    await link.scrollIntoViewIfNeeded();
    expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    expect(new URL((await link.getAttribute("href"))!, baseURL).origin).toBe(
      new URL(baseURL!).origin,
    );
  }
  await close.scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("sample-switcher.png") });
  if (isMobile) await close.tap();
  else await page.keyboard.press("Escape");
  await expect(toggle).toBeFocused();
  await expect(panel).toBeHidden();
  await expect(world).toHaveAttribute("data-position", originalPosition!);

  for (const [name, query, room, action] of [
    ["Công viên", "?park-study=1", "park", null],
    ["Ga tàu điện", "?metro-study=1", "metro", null],
    ["Nhà hàng", "?restaurant-study=1", "restaurant", null],
    [
      "Cử chỉ hội thoại",
      "?talk-study=1#mo-mau",
      "workplace",
      "Nói chuyện: Nhân viên điều phối",
    ],
    [
      "So sánh dáng chạy",
      "?park-study=1&run-study=1",
      "park",
      "Chạy trên đoạn thử",
    ],
    [
      "Ngồi ghế sofa",
      "?sofa-study=1#mo-mau",
      "apartment",
      "Thử ngồi trên ghế sofa",
    ],
    [
      "Dùng điện thoại",
      "?phone-study=1#mo-mau",
      "workplace",
      "Mở điện thoại mẫu",
    ],
    [
      "Mang kiện hàng",
      "?parcel-study=1#mo-mau",
      "workplace",
      "Nhấc kiện hàng mẫu",
    ],
  ] as const) {
    await activate(toggle);
    const link = panel.getByRole("link", { name: new RegExp(`^${name}`) });
    await link.scrollIntoViewIfNeeded();
    await activate(link);
    await expect(page).toHaveURL(new URL(query, baseURL).href);
    await expect(world).toHaveAttribute("data-room", room);
    await expect(world).toHaveAttribute("data-ready", "true");
    await expect(world).toHaveAttribute("data-style", "premium");
    await fit();
    if (action) {
      const nearby = page.getByRole("button", {
        name: "Quanh đây",
        exact: true,
      });
      await activate(nearby);
      await expect(
        page.getByRole("button", { name: action, exact: true }),
      ).toBeVisible();
      await activate(nearby);
    }
    await activate(toggle);
    await expect(link).toHaveAttribute("aria-current", "page");
    await activate(toggle);
  }

  await activate(toggle);
  await activate(panel.getByRole("link", { name: /^Cảnh mặc định/ }));
  await expect(page).toHaveURL(new URL("/", baseURL).href);
  await expect(world).toHaveAttribute("data-room", "street");
  await expect(world).toHaveAttribute("data-ready", "true");
  await expect(world).toHaveAttribute("data-position", originalPosition!);
  await expect(
    page.getByRole("link", { name: "Mở Studio nhân vật" }),
  ).toBeVisible();
});

test("legacy flag-only URL retains the existing Street startup", async ({
  page,
}) => {
  await page.goto("/?phone-study=1&parcel-study=1");
  const world = page.locator("#world");
  await expect(world).toHaveAttribute("data-ready", "true");
  await expect(world).toHaveAttribute("data-room", "street");
  await expect(world).toHaveAttribute("data-style", "cozy");
  await page.getByRole("button", { name: "Mẫu thử", exact: true }).click();
  await expect(page.locator("#studies-panel [aria-current]")).toHaveCount(0);
  expect(
    await page.evaluate(() => [localStorage.length, sessionStorage.length]),
  ).toEqual([0, 0]);
});
