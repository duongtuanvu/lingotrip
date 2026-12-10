import { test, expect, type Page } from "@playwright/test";
test("learns a luggage word from a world object, saves it and reviews after reload", async ({
  page,
}) => {
  await mockRelease(page);
  await page.goto("/?mode=travel");
  await expect(page.locator("canvas")).toBeVisible();
  await page.getByRole("button", { name: "Tương tác quanh đây" }).click();
  await page
    .getByRole("button", { name: "Biển nhận hành lý", exact: true })
    .click();
  await expect(
    page.getByRole("region", { name: "Thẻ từ đã xuất bản" }),
  ).toContainText("行李");
  await expect(page.getByText("xíngli", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Lưu từ", exact: true }).click();
  await page.getByRole("button", { name: "Tiếp tục chuyến đi" }).click();
  await page.reload();
  await page.getByRole("button", { name: "Sổ từ", exact: true }).click();
  await page
    .getByRole("combobox", { name: "Lọc từ đã gặp" })
    .selectOption("saved");
  await page.getByRole("button", { name: /行李.*hành lý/ }).click();
  await page.getByRole("button", { name: "Luyện tự đọc" }).click();
  await expect(page.getByText("Không thu âm", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Đã nhớ", exact: true }).click();
  await page.getByRole("button", { name: "Về danh sách" }).click();
  await page
    .getByRole("combobox", { name: "Lọc từ đã gặp" })
    .selectOption("mastered");
  await expect(
    page.getByRole("button", { name: /行李.*hành lý/ }),
  ).toBeVisible();
});

test("switches cards at the same hotspot and searches saved words after reload", async ({
  page,
}) => {
  await mockRelease(page);
  await page.goto("/?mode=travel");
  await expect(page.locator("canvas")).toBeVisible();
  await page.getByRole("button", { name: "Tương tác quanh đây" }).click();
  await page
    .getByRole("button", { name: "Biển nhận hành lý", exact: true })
    .click();
  const card = page.getByRole("region", { name: "Thẻ từ đã xuất bản" });
  await expect(card.getByText("xíngli", { exact: true })).toBeVisible();
  await page
    .getByRole("combobox", { name: /Từ tại điểm này/ })
    .selectOption("flight");
  await expect(card.getByText("hángbān", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Lưu từ", exact: true }).click();
  await page.getByRole("button", { name: "Tiếp tục chuyến đi" }).click();
  await page.reload();
  await page.getByRole("button", { name: "Sổ từ", exact: true }).click();
  const search = page.getByRole("searchbox", { name: "Tìm từ đã gặp" });
  await search.fill("chuyen bay");
  await expect(
    page.getByRole("button", { name: /航班.*chuyến bay/ }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /行李.*hành lý/ })).toHaveCount(
    0,
  );
  await search.fill("hangban");
  await expect(
    page.getByRole("button", { name: /航班.*chuyến bay/ }),
  ).toBeVisible();
  await search.fill("护照");
  await expect(
    page.getByText("Không có từ khớp", { exact: false }),
  ).toBeVisible();
});

// Presentation fixtures only: do not register them in the server release or human review.
const common = {
  version: 1,
  status: "PUBLISHED",
  locale: "zh-Hans-CN",
  language: "zh",
  curriculumId: "gf0025",
  curriculumVersion: "2021",
  levelId: "1",
  topicIds: ["airport"],
  objectiveIds: ["find-baggage"],
  register: "neutral",
  contextVi: "Fixture kiểm thử trình bày.",
  provenance: "editorial",
  sourceRefs: [],
};
const record = (id: string, lemma: string, pinyin: string, vi: string) => ({
  ...common,
  id,
  kind: "vocabulary",
  payload: {
    lemma,
    variants: [],
    partOfSpeech: "Danh từ",
    senses: [{ id: "main", meaningVi: vi, contextVi: "Fixture." }],
    pronunciations: [],
    synonyms: [],
    antonyms: [],
    collocations: [],
    examples: [],
    details: { language: "zh", simplified: lemma, pinyin },
  },
});
const refs = ["luggage", "flight"].map((id) => ({ id, version: 1 }));
const fixture = [
  {
    ...common,
    id: "fixture-airport",
    kind: "lesson",
    payload: {
      locationId: "pek-arrivals",
      units: refs,
      interactions: [
        {
          kind: "object",
          sceneId: "pek-arrivals",
          entityId: "bags-info",
          units: refs,
        },
      ],
    },
  },
  record("luggage", "行李", "xíngli", "hành lý"),
  record("flight", "航班", "hángbān", "chuyến bay"),
];
async function mockRelease(page: Page, data: () => unknown[] = () => fixture) {
  await page.route("**/api/v1/language/**", (r) =>
    r.fulfill({
      json: { data: { version: "0.1.0", records: data() } },
      headers: { "Cache-Control": "no-store" },
    }),
  );
}
async function openBaggage(page: Page) {
  await page.getByRole("button", { name: "Tương tác quanh đây" }).click();
  await page
    .getByRole("button", { name: "Biển nhận hành lý", exact: true })
    .click();
}
test("rejects unapproved content across object, NPC and old notebook progress", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      "lingotrip:vocab:v1",
      JSON.stringify({
        luggage: {
          id: "luggage",
          seen: 1,
          saved: true,
          reviews: 0,
          mastered: false,
          lastSeen: 1,
        },
      }),
    ),
  );
  await mockRelease(page, () =>
    fixture.map((r) => ({ ...r, status: "DRAFT" })),
  );
  await page.goto("/?mode=travel");
  await expect(page.locator("canvas")).toBeVisible();
  await openBaggage(page);
  await expect(page.getByText("Điểm này hiện chỉ để khám phá.")).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Thẻ từ đã xuất bản" }),
  ).toHaveCount(0);
  await page.screenshot({
    path: test.info().outputPath("closed-gate.png"),
    fullPage: true,
  });
  await page.getByRole("button", { name: "Tiếp tục chuyến đi" }).click();
  await page.getByRole("button", { name: "Tương tác quanh đây" }).click();
  await page.getByRole("button", { name: "Lý Mai", exact: true }).click();
  await expect(page.getByText("Điểm này hiện chỉ để khám phá.")).toBeVisible();
  await page.getByRole("button", { name: "Tiếp tục chuyến đi" }).click();
  await page.getByRole("button", { name: "Sổ từ", exact: true }).click();
  await expect(
    page.getByText("Tiến độ cũ vẫn được lưu.", { exact: false }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /行李.*hành lý/ })).toHaveCount(
    0,
  );
});
test("revalidates on reopen after revocation and never serves stale content offline", async ({
  page,
  context,
}) => {
  let active = true;
  await mockRelease(page, () => (active ? fixture : []));
  await page.goto("/?mode=travel");
  await expect(page.locator("canvas")).toBeVisible();
  await openBaggage(page);
  await expect(
    page.getByRole("region", { name: "Thẻ từ đã xuất bản" }),
  ).toBeVisible();
  await context.setOffline(true);
  await expect(
    page.getByRole("region", { name: "Thẻ từ đã xuất bản" }),
  ).toHaveCount(0);
  active = false;
  await context.setOffline(false);
  await page.getByRole("button", { name: "Tiếp tục chuyến đi" }).click();
  await openBaggage(page);
  await expect(page.getByText("Điểm này hiện chỉ để khám phá.")).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Thẻ từ đã xuất bản" }),
  ).toHaveCount(0);
});

test("published practice distinguishes alternate answers from unknown and wrong-context answers", async ({
  page,
}) => {
  const exercise = {
    ...common,
    id: "fixture-exercise",
    kind: "exercise",
    payload: {
      prompt: "Hỏi nơi lấy hành lý.",
      explanationVi: "Hỏi vị trí lấy hành lý, không hỏi đường tới ga.",
      prerequisites: [{ id: "luggage", version: 1 }],
      answers: [
        {
          text: "请问，在哪里取行李？",
          locale: common.locale,
          classification: "correct",
          rationaleVi: "Đúng mục tiêu.",
        },
        {
          text: "请问，行李在哪里取？",
          locale: common.locale,
          classification: "alternative",
          rationaleVi: "Một cách hỏi tương đương.",
        },
        {
          text: "请问，地铁站在哪里？",
          locale: common.locale,
          classification: "out-of-context",
          rationaleVi: "Bạn đang hỏi ga tàu điện.",
        },
      ],
    },
  };
  await mockRelease(page, () => [
    {
      ...fixture[0],
      payload: {
        ...fixture[0].payload,
        units: [...refs, { id: exercise.id, version: 1 }],
      },
    },
    ...fixture.slice(1),
    exercise,
  ]);
  await page.goto("/?mode=travel");
  await expect(page.locator("canvas")).toBeVisible();
  await openBaggage(page);
  const card = page.getByRole("region", { name: "Bài tập đã xuất bản" });
  for (const [value, result] of [
    ["请问，行李在哪里取？", "cách diễn đạt khác"],
    ["请问，地铁站在哪里？", "Không đúng ngữ cảnh"],
    ["行李去哪儿拿", "Chưa chấm được"],
  ] as const) {
    await card.getByRole("textbox", { name: "Câu trả lời" }).fill(value);
    await card.getByRole("button", { name: "Kiểm tra câu trả lời" }).click();
    await expect(card.getByRole("status")).toContainText(result);
  }
});

test("device listening uses an installed Mandarin voice, supports a slow rate and cancels on closing the card", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const log: string[] = [];
    Object.defineProperty(window, "speechSynthesis", {
      value: {
        getVoices: () => [
          {
            lang: "zh-Hans-CN",
            localService: false,
            default: true,
            name: "Remote",
          },
          { lang: "zh-CN", localService: true, default: true, name: "Local" },
        ],
        speak: (u: SpeechSynthesisUtterance) => {
          log.push([u.text, u.voice?.name, u.rate.toFixed(2)].join(":"));
          document.body.dataset.voiceLog = log.join("|");
        },
        cancel: () => {
          log.push("cancel");
          document.body.dataset.voiceLog = log.join("|");
        },
      },
    });
    // Make the browser test independent of the host's actual OS voice handler.
    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      value: class {
        constructor(public text: string) {}
      },
    });
  });
  await mockRelease(page);
  await page.goto("/?mode=travel");
  await expect(page.locator("canvas")).toBeVisible();
  await openBaggage(page);
  await page.getByRole("button", { name: "Nghe từ", exact: true }).click();
  await expect(page.locator("body")).toHaveAttribute(
    "data-voice-log",
    "行李:Local:1.00",
  );
  await page.getByRole("button", { name: "Nghe chậm", exact: true }).click();
  await expect(page.locator("body")).toHaveAttribute(
    "data-voice-log",
    "行李:Local:1.00|cancel|行李:Local:0.72",
  );
  await page.getByRole("button", { name: "Tiếp tục chuyến đi" }).click();
  await expect(page.locator("body")).toHaveAttribute(
    "data-voice-log",
    "行李:Local:1.00|cancel|行李:Local:0.72|cancel",
  );
});

test("device listening explains when the only voice is remote", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, "speechSynthesis", {
      value: {
        getVoices: () => [
          { lang: "zh-Hans-CN", localService: false, default: true },
        ],
        speak: () => {
          document.body.dataset.remoteSpeech = "called";
        },
      },
    }),
  );
  await mockRelease(page);
  await page.goto("/?mode=travel");
  await expect(page.locator("canvas")).toBeVisible();
  await openBaggage(page);
  const card = page.getByRole("region", { name: "Thẻ từ đã xuất bản" });
  await card.getByRole("button", { name: "Nghe từ", exact: true }).click();
  await expect(card.getByRole("status")).toContainText(
    "chưa tìm thấy giọng đọc phù hợp",
  );
  expect(
    await page.locator("body").getAttribute("data-remote-speech"),
  ).toBeNull();
});
