import { expect, test, type Page } from "@playwright/test";

test("supports actual static art, cast changes, and six-frame animation only for the adult man", async ({
  page,
  isMobile,
}, testInfo) => {
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  await page.goto("./studio.html");
  expect(requests.some((url) => /\/assets\/lab-.*\.js$/u.test(url))).toBe(
    false,
  );
  const studio = page.getByRole("region", { name: "Studio nhân vật" });
  await expect(
    studio.getByRole("radio", { name: "Nam", exact: true }),
  ).toBeChecked();
  const walkButton = studio.getByRole("button", { name: "Phát thử bước đi" });
  const canvas = studio.locator("canvas");
  await expect(canvas).toBeHidden();
  await expect(
    studio.getByRole("img", { name: "Nhân vật: Nam" }),
  ).toBeVisible();
  if (isMobile) {
    await studio.getByText("Nữ", { exact: true }).tap();
  } else {
    await page
      .getByRole("link", { name: "Quay lại phòng thử hình ảnh" })
      .focus();
    await page.keyboard.press("Tab");
    await expect(
      studio.getByRole("radio", { name: "Nam", exact: true }),
    ).toBeFocused();
    expect(
      await studio
        .getByRole("radio", { name: "Nam", exact: true })
        .evaluate((radio) => getComputedStyle(radio).outlineWidth),
    ).toBe("3px");
    await page.keyboard.press("ArrowRight");
  }
  await expect(
    studio.getByRole("radio", { name: "Nữ", exact: true }),
  ).toBeChecked();
  await expect(studio.getByRole("img", { name: "Nhân vật: Nữ" })).toBeVisible();
  await expect(walkButton).toBeDisabled();
  await page.screenshot({
    path: testInfo.outputPath("adult-female.png"),
    fullPage: true,
  });
  const femaleSrc = await studio
    .getByRole("img", { name: "Nhân vật: Nữ" })
    .getAttribute("src");
  await studio.getByText("Nhân viên tòa nhà", { exact: true }).click();
  const npc = studio.getByRole("img", { name: "Nhân vật: Nhân viên tòa nhà" });
  await expect(npc).toBeVisible();
  expect(await npc.getAttribute("src")).not.toBe(femaleSrc);
  await expect(walkButton).toBeDisabled();
  await studio.getByText("Nam", { exact: true }).click();
  await walkButton.click();
  await expect(canvas).toBeVisible();
  await expect(
    studio.getByRole("button", { name: "Dừng bước đi", pressed: true }),
  ).toBeVisible();
  await expect
    .poll(async () => canvas.getAttribute("data-frame"))
    .not.toBe("0");
  const pixels = await canvas.evaluate((canvas) => {
    const ctx = (canvas as HTMLCanvasElement).getContext("2d")!;
    return ctx.getImageData(0, 0, 272, 304).data.some((n) => n > 0);
  });
  expect(pixels).toBe(true);
  await page.screenshot({
    path: testInfo.outputPath("male-walk.png"),
    fullPage: true,
  });
  await studio.getByRole("button", { name: "Dừng bước đi" }).click();
  await expect(canvas).toBeHidden();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  expect(
    requests.every((url) => new URL(url).origin === new URL(page.url()).origin),
  ).toBe(true);
  expect(
    await page.evaluate(() => [localStorage.length, sessionStorage.length]),
  ).toEqual([0, 0]);
  await page.screenshot({
    path: testInfo.outputPath("original-cast.png"),
    fullPage: true,
  });
});

test("reduced motion does not start or download the walk atlas", async ({
  page,
}) => {
  const loaded: string[] = [];
  page.on("request", (request) => loaded.push(request.url()));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./studio.html");
  await expect(
    page.getByRole("button", { name: "Phát thử bước đi" }),
  ).toBeDisabled();
  await expect(page.locator("canvas")).toBeHidden();
  await expect(
    page.getByText(/thiết bị đang bật chế độ giảm chuyển động/),
  ).toBeVisible();
  expect(loaded.some((url) => url.includes("walk-sheet"))).toBe(false);
});

test("opens the separate Studio page from the Lab and returns to the playable room", async ({
  page,
  isMobile,
}) => {
  await page.goto("./");
  await expect(page.locator("#world")).toHaveAttribute("data-ready", "true");
  await activate(page, "Mở Studio nhân vật", isMobile);
  await expect(page).toHaveURL(/studio\.html$/);
  await expect(
    page.getByRole("heading", { name: "Studio nhân vật" }),
  ).toBeVisible();
  await expect(page.locator("#world")).toHaveCount(0);
  await activate(page, "Quay lại phòng thử hình ảnh", isMobile);
  await expect(
    page.getByRole("heading", { name: "LingoTrip · Phòng thử hình ảnh" }),
  ).toBeVisible();
  await expect(page.locator("#world")).toHaveAttribute("data-ready", "true");
});

async function activate(page: Page, label: string, touch: boolean) {
  const link = page.getByRole("link", { name: label });
  if (touch) {
    await link.tap();
  } else {
    await link.focus();
    await expect(link).toBeFocused();
    await page.keyboard.press("Enter");
  }
}

test("combines two real wardrobes for one identity without persistence", async ({
  page,
  isMobile,
}, testInfo) => {
  await page.goto("./studio.html");
  const hair = page.getByRole("combobox", { name: "Kiểu tóc" });
  const outfit = page.getByRole("combobox", { name: "Trang phục" });
  await expect(hair).toBeHidden();
  await expect(outfit).toBeHidden();
  if (isMobile) await page.getByText("Nữ", { exact: true }).tap();
  else await page.getByRole("radio", { name: "Nữ", exact: true }).check();
  const portrait = page.getByRole("img", { name: "Nhân vật: Nữ" });
  await expect(portrait).toBeVisible();
  await expect(hair).toHaveValue("tied");
  await expect(outfit).toHaveValue("office");
  const states = [];
  for (const [kind, dress] of [
    ["tied", "office"],
    ["tied", "casual"],
    ["loose", "office"],
    ["loose", "casual"],
  ]) {
    await hair.selectOption(kind);
    await outfit.selectOption(dress);
    await expect(portrait).toHaveAttribute(
      "src",
      new RegExp(`female-${kind}-${dress}-.*\\.webp$`),
    );
    expect(
      await portrait.evaluate(async (im: HTMLImageElement) => {
        await im.decode();
        return [im.naturalWidth, im.naturalHeight];
      }),
    ).toEqual([272, 304]);
    states.push(await portrait.getAttribute("src"));
  }
  expect(new Set(states).size).toBe(4);
  await expect(
    page.getByText("Nữ. Tóc bob thả, áo bomber thường ngày."),
  ).toBeVisible();
  await page.screenshot({
    path: testInfo.outputPath("one-identity-wardrobe.png"),
    fullPage: true,
  });
  await page.reload();
  await page.getByText("Nữ", { exact: true }).click();
  await expect(hair).toHaveValue("tied");
  await expect(outfit).toHaveValue("office");
});

test("decodes both authored angles and all three expressions only on the supported wardrobe", async ({
  page,
  isMobile,
}, testInfo) => {
  await page.goto("./studio.html");
  const expression = page.getByRole("combobox", { name: "Biểu cảm" });
  const camera = page.getByRole("combobox", { name: "Góc nhìn" });
  await expect(camera).toBeHidden();
  await expect(expression).toBeHidden();
  if (isMobile) await page.getByText("Nữ", { exact: true }).tap();
  else await page.getByRole("radio", { name: "Nữ", exact: true }).check();

  const portrait = page.getByRole("img", { name: "Nhân vật: Nữ" });
  const hair = page.getByRole("combobox", { name: "Kiểu tóc" });
  const outfit = page.getByRole("combobox", { name: "Trang phục" });
  const paths = new Set<string>();
  for (const angle of ["original", "opposite"]) {
    await camera.selectOption(angle);
    for (const face of ["neutral", "smile", "surprised"]) {
      await expression.selectOption(face);
      const prefix =
        angle === "original" && face === "neutral"
          ? "female-tied-office"
          : `female-office-${angle}-${face}`;
      await expect(portrait).toHaveAttribute(
        "src",
        new RegExp(`${prefix}-.*\\.webp$`),
      );
      const decoded = await portrait.evaluate(async (im: HTMLImageElement) => {
        await im.decode();
        return [im.naturalWidth, im.naturalHeight];
      });
      expect(decoded).toEqual([272, 304]);
      paths.add((await portrait.getAttribute("src"))!);
    }
  }
  expect(paths.size).toBe(6);
  await expect(page.getByText(/Góc 3\/4 từ trái\. Ngạc nhiên\./)).toBeVisible();
  await page.screenshot({
    path: testInfo.outputPath("studio-face-options.png"),
    fullPage: true,
  });

  await outfit.selectOption("casual");
  await expect(camera).toBeHidden();
  await expect(expression).toBeHidden();
  await expect(hair).toHaveValue("tied");
  await expect(portrait).toHaveAttribute("src", /female-tied-casual-.*\.webp$/);
  await expect(page.getByText(/Để đổi góc nhìn và biểu cảm/)).toBeVisible();
  await hair.selectOption("loose");
  await expect(outfit).toHaveValue("casual");
  await expect(portrait).toHaveAttribute(
    "src",
    /female-loose-casual-.*\.webp$/,
  );
  await outfit.selectOption("office");
  await expect(camera).toBeHidden();
  await hair.selectOption("tied");
  await expect(camera).toHaveValue("opposite");
  await expect(expression).toHaveValue("surprised");
  await expect(portrait).toHaveAttribute(
    "src",
    /female-office-opposite-surprised-.*\.webp$/,
  );
});

test("switches the same adult man into genuine office clothes without borrowing the casual walk", async ({
  page,
  isMobile,
}, info) => {
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  await page.goto("./studio.html");
  const outfit = page.getByRole("combobox", {
    name: "Phối đồ cho nhân vật nam",
  });
  const portrait = page.getByRole("img", { name: "Nhân vật: Nam" });
  const walk = page.getByRole("button", { name: "Phát thử bước đi" });
  const canvas = page.locator(".lt-character-motion");
  await expect(outfit).toHaveValue("casual");
  const casualSrc = await portrait.getAttribute("src");
  expect(requests.some((url) => /male-office-.*\.webp$/.test(url))).toBe(false);
  await page.screenshot({
    path: info.outputPath("male-casual.png"),
    fullPage: true,
  });

  if (isMobile) await walk.tap();
  else {
    await walk.focus();
    await page.keyboard.press("Enter");
  }
  await expect(canvas).toBeVisible();
  await outfit.selectOption("office");
  await expect(canvas).toBeHidden();
  await expect(walk).toBeDisabled();
  await expect(portrait).toHaveAttribute("src", /male-office-.*\.webp$/);
  const px = await portrait.evaluate(async (im: HTMLImageElement) => {
    await im.decode();
    const image = document.createElement("canvas");
    image.width = im.naturalWidth;
    image.height = im.naturalHeight;
    const ctx = image.getContext("2d")!;
    ctx.drawImage(im, 0, 0);
    return [image.width, image.height, ctx.getImageData(0, 0, 1, 1).data[3]];
  });
  expect(px).toEqual([272, 304, 0]);
  await expect(
    page.getByText(/Blazer, sơ mi và cà vạt công sở, tóc ngắn/),
  ).toBeVisible();
  await expect(
    page.getByText(/Trang phục công sở hiện chỉ có tư thế đứng/),
  ).toBeVisible();
  for (const name of ["Kiểu tóc", "Góc nhìn", "Biểu cảm"])
    await expect(page.getByRole("combobox", { name })).toBeHidden();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(await page.evaluate(() => window.innerWidth));
  await page.screenshot({
    path: info.outputPath("male-office.png"),
    fullPage: true,
  });

  await outfit.selectOption("casual");
  await expect(portrait).toHaveAttribute("src", casualSrc!);
  await expect(walk).toBeEnabled();
  await outfit.selectOption("office");
  await page.reload();
  await expect(outfit).toHaveValue("casual");
  await expect(portrait).toHaveAttribute("src", casualSrc!);
  expect(
    await page.evaluate(() => [localStorage.length, sessionStorage.length]),
  ).toEqual([0, 0]);
});

test("shows one genuine café uniform and low bun without inventing pose combinations", async ({
  page,
  isMobile,
}, info) => {
  const requested: string[] = [];
  page.on("request", (r) => requested.push(r.url()));
  await page.goto("./studio.html");
  const chooseFemale = page.getByText("Nữ", { exact: true });
  if (isMobile) await chooseFemale.tap();
  else await page.getByRole("radio", { name: "Nữ", exact: true }).check();

  const hair = page.getByRole("combobox", { name: "Kiểu tóc" });
  const outfit = page.getByRole("combobox", {
    name: "Trang phục",
    exact: true,
  });
  const view = page.getByRole("combobox", { name: "Góc nhìn" });
  const face = page.getByRole("combobox", { name: "Biểu cảm" });
  const portrait = page.getByRole("img", { name: "Nhân vật: Nữ" });
  await expect(outfit).toHaveValue("office");
  expect(
    requested.some((url) => /female-hospitality-.*\.webp$/.test(url)),
  ).toBe(false);
  await view.selectOption("opposite");
  await face.selectOption("smile");
  await outfit.selectOption("hospitality");
  await expect(portrait).toHaveAttribute("src", /female-hospitality-.*\.webp$/);
  expect(
    await portrait.evaluate(async (img: HTMLImageElement) => {
      await img.decode();
      const c = document.createElement("canvas");
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      const ctx = c.getContext("2d")!;
      ctx.drawImage(img, 0, 0);
      return [c.width, c.height, ctx.getImageData(0, 0, 1, 1).data[3]];
    }),
  ).toEqual([272, 304, 0]);
  const figure = page.locator("figcaption");
  await expect(figure).toContainText("Tóc búi thấp");
  await expect(figure).toContainText("tạp dề phục vụ quán cà phê");
  await expect(
    page.getByText(/chỉ có tóc búi thấp, một góc nhìn và tư thế đứng/),
  ).toBeVisible();
  for (const locator of [hair, view, face]) await expect(locator).toBeHidden();
  await expect(
    page.getByRole("button", { name: "Phát thử bước đi" }),
  ).toBeDisabled();
  await expect(page.locator(".lt-character-motion")).toBeHidden();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(await page.evaluate(() => window.innerWidth));
  await page.screenshot({
    path: info.outputPath("hospitality-studio.png"),
    fullPage: true,
  });

  await outfit.selectOption("office");
  await expect(hair).toHaveValue("tied");
  await expect(view).toHaveValue("opposite");
  await expect(face).toHaveValue("smile");
  await expect(portrait).toHaveAttribute(
    "src",
    /female-office-opposite-smile-.*\.webp$/,
  );
  await hair.selectOption("loose");
  await outfit.selectOption("hospitality");
  await outfit.selectOption("casual");
  await expect(hair).toHaveValue("loose");
  await expect(portrait).toHaveAttribute(
    "src",
    /female-loose-casual-.*\.webp$/,
  );
  expect(
    await page.evaluate(() => [localStorage.length, sessionStorage.length]),
  ).toEqual([0, 0]);
});
