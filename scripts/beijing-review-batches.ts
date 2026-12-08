import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { buildRelease, releaseInput } from "../packages/language/release.ts";
import { packsById } from "../packages/language/packs.ts";
import { validateRevision } from "../packages/language/schema.ts";
import {
  referencedRevisions,
  revisionKey,
  revisionDigest,
  validateContent,
  validatorVersion,
} from "../packages/language/quality.ts";
import { canPublish } from "../packages/language/gate.ts";
import {
  draftLegacyWord,
  draftLegacyExample,
} from "../packages/language/legacy.ts";
import type { Revision } from "../packages/language/model.ts";
import { worldById } from "../packages/core/content.ts";
import { wordsById } from "../packages/core/vocabulary.ts";
import pilot from "../content/language/pilots/airport-baggage.draft.json" with { type: "json" };
import approval from "../content/language/reviews/airport-owner-editorial.json" with { type: "json" };

const now = new Date().toISOString();
const ref = (id: string, version = 1) => ({ id, version });
const source = (
  await readFile("content/language/batches/beijing-followup.txt", "utf8")
)
  .split("\n")
  .filter((s) => !s.startsWith("#"))
  .join("\n")
  .trim();
const records = new Map<string, Revision>();
const append = (r: Revision) => {
  const key = revisionKey(r);
  assert.ok(!records.has(key), key);
  assert.deepEqual(validateRevision(r, packsById), [], key);
  records.set(key, r);
};

assert.equal(approval.kind, "EDITORIAL_FEEDBACK");
assert.equal(approval.sourceCommit, "48e6795a55efef502fcea9e476efcde7c1800041");
assert.equal(approval.records.length, pilot.length);
for (const content of pilot) {
  const r = content as Revision;
  const entry = approval.records.find(
    (a) => a.id === r.id && a.version === r.version,
  );
  assert.ok(entry, "approval must address exact revision " + r.id);
  assert.equal(
    entry.digest,
    await revisionDigest(r),
    "approval no longer applies to " + r.id,
  );
  assert.equal(entry.validatorVersion, validatorVersion);
  assert.equal(r.status, "DRAFT");
  append(r);
}

const newStart = records.size;
const chapter = [
  "Batch 1 · Đi lại (ga, phố, ngõ)",
  "Batch 2 · Lưu trú và ăn uống (khách sạn, quán ăn, chợ)",
  "Batch 3 · Mua sắm và tham quan",
];
const groups = source.split(/\n\s*\n/u);
assert.equal(groups.length, 9);
const lines = [
  "# Phiếu duyệt chung: 9 cảnh Bắc Kinh",
  "",
  "Tất cả là bản nháp. Duyệt một lượt và ghi mã cảnh nếu cần sửa. Không có khai báo cấp HSK/GF, audio hoặc phê duyệt xuất bản. Giá và chỉ dẫn trong game là ví dụ giả lập.",
  "",
];
for (const [index, block] of groups.entries()) {
  const [header, ...body] = block.split("\n");
  const cols = header.split("|");
  assert.equal(cols.length, 9);
  const [scene, npc, object, objective, title, goal, words, alt, wrong] = cols;
  const world = worldById.get(scene);
  assert.ok(world, scene);
  const char = world.entities.find((e) => e.id === npc && e.kind === "npc");
  assert.ok(char, scene);
  assert.ok(
    world.entities.some((e) => e.id === object && e.kind === "object"),
    scene,
  );
  const turns = body.map((l) => {
    const data = l.split("|");
    assert.equal(data.length, 3, l);
    assert.ok(data.every(Boolean), l);
    return {
      speaker: data[0],
      text: data[1],
      translationVi: data[2],
      responses: [],
    };
  });
  assert.equal(turns.length, 3);
  assert.equal(new Set([turns[0].text, alt, wrong]).size, 3);
  const context = {
    version: 1,
    language: "zh",
    locale: "zh-Hans-CN",
    curriculumId: "gf0025",
    curriculumVersion: "2021",
    levelId: null,
    topicIds: [
      objective === "check-in"
        ? "hotel"
        : objective === "order-food"
          ? "food"
          : objective === "ask-price"
            ? "shopping"
            : "transport",
    ],
    objectiveIds: [objective],
    register: "polite" as const,
    contextVi:
      "Cảnh giả lập; không dùng làm chỉ dẫn địa điểm hoặc giá thực tế.",
    status: "DRAFT" as const,
    provenance: "editorial" as const,
    sourceRefs: [],
  };
  const wordsHere = words.split(",").map((id) => {
    const w = wordsById.get(id);
    assert.ok(w, id);
    const r = { ...draftLegacyWord(w), ...context, id, version: 2 };
    const ex = {
      ...draftLegacyExample(w),
      ...context,
      payload: {
        text: w.example,
        translationVi: w.translation,
        vocabulary: [ref(id, 2)],
      },
    };
    append(r);
    append(ex);
    return w;
  });
  const wordRefs = wordsHere.map((w) => ref(w.id, 2));
  const dialogueId = scene + "-followup-dialogue";
  const exerciseId = scene + "-followup-check";
  append({
    ...context,
    id: dialogueId,
    kind: "dialogue",
    payload: {
      npcRole: char.role ?? char.label ?? "Nhân vật",
      locationId: scene,
      relationship: "Khách hỏi người tại địa điểm",
      goal,
      turns,
      contextVi: "Áp dụng trong đối thoại lịch sự với người không quen.",
      vocabulary: wordRefs,
      grammar: [],
      culture: [],
    },
  });
  const answers = [
    {
      text: turns[0].text,
      locale: "zh-Hans-CN",
      classification: "correct" as const,
      rationaleVi: "Hỏi/đề nghị đúng mục tiêu trong cảnh.",
    },
    {
      text: alt,
      locale: "zh-Hans-CN",
      classification: "alternative" as const,
      rationaleVi: "Một cách diễn đạt khác cho cùng mục tiêu.",
    },
    {
      text: wrong,
      locale: "zh-Hans-CN",
      classification: "out-of-context" as const,
      rationaleVi:
        "Câu có thể dùng trong ngữ cảnh khác, không thực hiện mục tiêu đã nêu.",
    },
  ];
  append({
    ...context,
    id: exerciseId,
    kind: "exercise",
    payload: {
      prompt: goal,
      answers,
      explanationVi:
        "Chọn câu thực hiện đúng mục tiêu; đúng ngữ pháp không có nghĩa là đúng ngữ cảnh.",
      prerequisites: [ref(dialogueId)],
    },
  });
  append({
    ...context,
    id: scene + "-followup-lesson",
    kind: "lesson",
    payload: {
      locationId: scene,
      units: [...wordRefs, ref(dialogueId), ref(exerciseId)],
      interactions: [
        {
          kind: "npc",
          sceneId: scene,
          entityId: npc,
          units: [ref(dialogueId)],
        },
        { kind: "object", sceneId: scene, entityId: object, units: wordRefs },
      ],
    },
  });
  if (index % 3 === 0) lines.push("## " + chapter[index / 3], "");
  lines.push(
    "### " + (index + 1) + ". " + title + " (`" + scene + "`)",
    "",
    goal,
    "",
    "**Từ và ví dụ**",
    "",
  );
  for (const w of wordsHere) {
    lines.push(
      "- " +
        w.zh +
        " (" +
        w.pinyin +
        "): " +
        w.vi +
        ". " +
        w.example +
        " → " +
        w.translation,
    );
  }
  lines.push("", "**Hội thoại**", "");
  for (const t of turns)
    lines.push("- " + t.speaker + ": " + t.text + " → " + t.translationVi);
  lines.push(
    "",
    "**Bài tập:** câu đầu trong hội thoại và `" +
      alt +
      "` được đề xuất chấp nhận; `" +
      wrong +
      "` đúng ngữ pháp nhưng sai mục tiêu.",
    "",
  );
}
const severity: Record<string, number> = {};
for (const r of records.values()) {
  assert.equal(r.status, "DRAFT");
  for (const q of referencedRevisions(r))
    assert.ok(
      records.has(revisionKey(q)),
      revisionKey(r) + " -> " + revisionKey(q),
    );
  const results = await validateContent(r, { records, at: now });
  for (const i of results)
    if (i.status !== "PASS") {
      const key = i.status + ":" + i.severity;
      severity[key] = (severity[key] ?? 0) + 1;
    }
  assert.equal((await canPublish(r, records, [], now)).ok, false);
}
const released = await buildRelease(releaseInput, now);
assert.equal(released.records.size, 0);
const path = "docs/language/BEIJING_BATCH_REVIEW.md";
const md = lines.join("\n").trimEnd() + "\n";
if (process.argv.includes("--write")) await writeFile(path, md);
else
  assert.equal(
    await readFile(path, "utf8"),
    md,
    "Run with --write to update reviewer packet.",
  );
console.log(
  JSON.stringify(
    {
      approvedEditorialRevisions: approval.records.length,
      batches: 3,
      additionalScenes: groups.length,
      additionalDraftRevisions: records.size - newStart,
      totalDraftRevisions: records.size,
      published: released.records.size,
      validatorResults: severity,
    },
    null,
    2,
  ),
);
