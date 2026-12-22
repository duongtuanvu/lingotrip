import { test, expect, type Page } from "@playwright/test";
test.skip(
  process.env.LINGOTRIP_E2E_ACCOUNTS !== "1",
  "Opt in to isolated real Worker + D1 account tests.",
);
const dialog = (p: Page) => p.getByRole("dialog");
const headerButton = (p: Page, name: string) =>
  p.getByRole("banner").getByRole("button", { name, exact: true });
async function open(p: Page, name = "Đăng nhập") {
  await headerButton(p, name).click();
  await expect(dialog(p)).toBeVisible();
}
test("guest can register, sign in, reload, and sign out without losing their local language choice", async ({
  page,
}, info) => {
  test.setTimeout(75000);
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Hôm nay bạn muốn học gì?" }),
  ).toBeVisible();
  const localChoice = page
    .getByRole("group", { name: "Ngôn ngữ muốn học" })
    .getByRole("button", { name: "Tiếng Anh", exact: false });
  await localChoice.click();
  await expect(localChoice).toHaveAttribute("aria-pressed", "true");
  await open(page);
  const modal = dialog(page),
    form = modal.locator("form");
  await expect(
    modal.getByRole("button", { name: "Đăng nhập bằng Google" }),
  ).toHaveCount(0);
  await modal
    .getByRole("button", { name: "Tạo tài khoản", exact: true })
    .click();
  await expect(
    modal.getByRole("heading", { name: "Tạo tài khoản" }),
  ).toBeVisible();
  const email = "ui-" + crypto.randomUUID() + "@example.test",
    pass = "local fixture long password";
  await modal.getByLabel("Email", { exact: true }).fill(email);
  await modal.getByLabel("Mật khẩu", { exact: true }).fill("short");
  await form.getByRole("button", { name: "Tạo tài khoản" }).click();
  await expect(modal.getByRole("alert")).toContainText("15 ký tự");
  await modal.getByLabel("Mật khẩu", { exact: true }).fill(pass);
  await modal
    .getByRole("button", { name: "Hiện mật khẩu", exact: true })
    .click();
  await expect(modal.getByLabel("Mật khẩu", { exact: true })).toHaveAttribute(
    "type",
    "text",
  );
  await modal.getByRole("button", { name: "Ẩn mật khẩu", exact: true }).click();
  let release!: () => void;
  const gate = new Promise<void>((resolve) => (release = resolve));
  let attempts = 0;
  await page.route("**/api/v1/auth/register", async (route) => {
    attempts++;
    await gate;
    await route.continue();
  });
  await form.getByRole("button", { name: "Tạo tài khoản" }).click();
  try {
    await expect(
      form.getByRole("button", { name: "Đang xử lý…" }),
    ).toBeDisabled();
    await modal.getByLabel("Mật khẩu", { exact: true }).press("Enter");
  } finally {
    release();
  }
  await expect(modal.getByRole("heading", { name: "Đăng nhập" })).toBeVisible();
  expect(attempts).toBe(1);
  await expect(modal.getByLabel("Email", { exact: true })).toHaveValue(email);
  await expect(modal.getByLabel("Mật khẩu", { exact: true })).toHaveValue("");
  await modal.getByLabel("Mật khẩu", { exact: true }).fill("not the right one");
  await form.getByRole("button", { name: "Đăng nhập" }).click();
  await expect(modal.getByRole("alert")).toContainText(
    "Email hoặc mật khẩu chưa đúng",
  );
  await modal.getByLabel("Mật khẩu", { exact: true }).fill(pass);
  await form.getByRole("button", { name: "Đăng nhập" }).click();
  await expect(
    modal.getByRole("heading", { name: "Tài khoản của bạn" }),
  ).toBeVisible();
  await expect(modal.getByText(email)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(modal).not.toBeVisible();
  await expect(headerButton(page, "Tài khoản")).toBeFocused();
  await page.reload();
  await open(page, "Tài khoản");
  await expect(modal.getByText(email)).toBeVisible();
  await modal.getByRole("button", { name: "Đăng xuất" }).click();
  await expect(modal.getByRole("status")).toContainText("Đã đăng xuất");
  await expect(modal.getByLabel("Mật khẩu", { exact: true })).toHaveValue("");
  await modal.getByRole("button", { name: "Đóng cửa sổ tài khoản" }).click();
  await expect(localChoice).toHaveAttribute("aria-pressed", "true");
  await expect(headerButton(page, "Đăng nhập")).toBeVisible();
  await expect
    .poll(
      async () =>
        (await (await page.request.get("/api/v1/auth/session")).json()).data
          .user,
    )
    .toBeNull();
  await open(page);
  await expect(modal.getByLabel("Email", { exact: true })).toHaveValue("");
  await page.screenshot({ path: info.outputPath("login.png") });
  await expect(
    modal.getByRole("button", { name: "Đóng cửa sổ tài khoản" }),
  ).toBeInViewport();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
test("mobile narrow forms fit, network retry works, and Google fallback stays local", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 320, height: 650 });
  await page.goto("/?auth=google-error");
  const modal = dialog(page);
  await expect(modal.getByRole("alert")).toContainText(
    "Chưa đăng nhập được bằng Google",
  );
  await expect(page).not.toHaveURL(/auth=/u);
  await modal.getByRole("button", { name: "Đóng cửa sổ tài khoản" }).click();
  await page.route("**/api/v1/auth/session", (r) =>
    r.abort("internetdisconnected"),
  );
  await open(page);
  await expect(modal.getByRole("alert")).toContainText("Không kết nối");
  await page.unroute("**/api/v1/auth/session");
  await modal.getByRole("button", { name: "Thử lại" }).click();
  await expect(modal.locator("form")).toBeVisible();
  await modal.getByRole("button", { name: "Tạo tài khoản" }).click();
  await expect(
    modal.locator("form").getByRole("button", { name: "Tạo tài khoản" }),
  ).toBeInViewport();
  const rect = (await modal.boundingBox())!;
  expect(rect.width).toBeLessThanOrEqual(320 - 20);
  expect(rect.x).toBeGreaterThan(0);
  await page.screenshot({ path: info.outputPath("register-320.png") });
});
