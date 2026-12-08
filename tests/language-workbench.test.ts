import test from "node:test";
import assert from "node:assert/strict";
import pilot from "../content/language/pilots/airport-baggage.draft.json" with { type: "json" };
import {
  prepareWorkbook,
  signWorkbook,
} from "../packages/language/review-workbench.ts";
import {
  authenticReview,
  canPublish,
  type Reviewer,
} from "../packages/language/gate.ts";
import type { Revision } from "../packages/language/model.ts";
const at = "2026-12-08T00:00:00Z";
const revision = pilot.find(
  (i) => i.kind === "exercise",
) as Revision<"exercise">;
test("blank bulk review never signs; explicit decisions are bound to role, locale and exact revision", async () => {
  const keys = await crypto.subtle.generateKey(
    { name: "ECDSA", namedCurve: "P-256" },
    true,
    ["sign", "verify"],
  );
  const reviewer: Reviewer = {
    id: "fixture-reviewer",
    roles: ["linguist"],
    locales: [revision.locale],
    publicKey: await crypto.subtle.exportKey("jwk", keys.publicKey),
  };
  const { workbook, findings } = await prepareWorkbook(
    [revision],
    reviewer.id,
    "linguist",
    at,
  );
  assert.equal(workbook.entries[0].decision, null);
  await assert.rejects(
    signWorkbook([revision], workbook, reviewer, keys.privateKey, at),
    /DECISION_REQUIRED/u,
  );
  const completed = {
    ...workbook,
    entries: workbook.entries.map((e) => ({
      ...e,
      decision: "APPROVE" as const,
      notes: "Test receipt only",
      covered: findings[0].eligibleCoverage,
    })),
  };
  const signed = await signWorkbook(
    [revision],
    completed,
    reviewer,
    keys.privateKey,
    at,
  );
  assert.equal(signed.length, 1);
  assert.equal(
    await authenticReview(signed[0], revision, signed[0].digest, [reviewer]),
    true,
  );
  assert.equal(
    await authenticReview(signed[0], revision, signed[0].digest),
    false,
  );
  assert.equal(
    (await canPublish(revision, new Map(), signed, at, [reviewer])).ok,
    false,
  );
  const changed = {
    ...revision,
    payload: { ...revision.payload, prompt: "Changed prompt" },
  };
  await assert.rejects(
    signWorkbook([changed], completed, reviewer, keys.privateKey, at),
    /STALE_REVIEW/u,
  );
  await assert.rejects(
    signWorkbook(
      [revision],
      completed,
      { ...reviewer, roles: ["license"] },
      keys.privateKey,
      at,
    ),
    /ROLE_MISMATCH/u,
  );
  const overreach = {
    ...completed,
    entries: completed.entries.map((e) => ({
      ...e,
      covered: ["source:sourceRefs"],
    })),
  };
  await assert.rejects(
    signWorkbook([revision], overreach, reviewer, keys.privateKey, at),
    /UNSUPPORTED_COVERAGE/u,
  );
  const stranger = await crypto.subtle.generateKey(
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign", "verify"],
  );
  await assert.rejects(
    signWorkbook([revision], completed, reviewer, stranger.privateKey, at),
    /SIGNING_KEY_MISMATCH/u,
  );
});
