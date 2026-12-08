import assert from "node:assert/strict";
import pilot from "../content/language/pilots/airport-baggage.draft.json" with { type: "json" };
import { worldById } from "../packages/core/content.ts";
import type { Revision } from "../packages/language/model.ts";
import { packsById } from "../packages/language/packs.ts";
import { validateRevision } from "../packages/language/schema.ts";
import {
  revisionKey,
  validateContent,
  validatorVersion,
} from "../packages/language/quality.ts";
import { canPublish } from "../packages/language/gate.ts";
import { releaseInput } from "../packages/language/release.ts";
const now = new Date().toISOString();
const byId = new Map<string, Revision>();
for (const raw of pilot) {
  assert.deepEqual(validateRevision(raw, packsById), [], raw.id);
  assert.equal(raw.status, "DRAFT");
  const r = raw as Revision;
  assert.ok(!byId.has(revisionKey(r)));
  byId.set(revisionKey(r), r);
  if (r.kind === "lesson")
    for (const p of r.payload.interactions) {
      assert.ok(
        worldById
          .get(p.sceneId)
          ?.entities.some((e) => e.id === p.entityId && e.kind === p.kind),
      );
    }
}
assert.ok(!releaseInput.records.some((r) => byId.has(revisionKey(r))));
const queue = [];
for (const r of byId.values()) {
  const issues = await validateContent(r, { records: byId, at: now });
  const gate = await canPublish(r, byId, [], now);
  assert.equal(gate.ok, false);
  assert.ok(!issues.some((i) => i.code === "MISSING_CONTENT_LINK"));
  queue.push({
    id: r.id,
    version: r.version,
    kind: r.kind,
    digest: gate.digest,
    validatorVersion,
    unresolved: issues
      .filter((i) => i.status !== "PASS")
      .map((i) => ({ code: i.code, severity: i.severity, field: i.field })),
    blocked: gate.reasons,
    reviewers: [],
  });
}
console.log(
  JSON.stringify(
    { status: "DRAFT", records: queue.length, published: 0, queue },
    null,
    2,
  ),
);
