import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { fresh } from "../packages/core/profile.ts";
const base = "https://lingotrip-test.invalid";
const scriptPath = process.argv[2];
if (!scriptPath) throw new Error("Missing bundled worker");
const mf = new Miniflare(
  convertV4MiniflareOptions({
    modules: true,
    script: (await readFile(scriptPath, "utf8")).split(
      "//# sourceMappingURL=",
    )[0],
    compatibilityDate: "2025-11-18",
    compatibilityFlags: ["nodejs_compat"],
    d1Databases: ["DB"],
    bindings: { ALLOW_EXPERIMENTAL_SYNC: "true" },
  }),
);
try {
  const db = await mf.getD1Database("DB");
  const migration = await readFile("migrations/0001_foundation.sql", "utf8");
  await db.batch(
    migration
      .split(";")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => db.prepare(s)),
  );
  const origin = new URL(base).origin;
  async function req(
    path: string,
    method = "GET",
    cookie?: string,
    value?: unknown,
    forcedOrigin = origin,
  ) {
    const headers: Record<string, string> = {};
    if (cookie) headers.cookie = cookie;
    if (method !== "GET") headers.origin = forcedOrigin;
    const body = value === undefined ? undefined : JSON.stringify(value);
    if (body !== undefined) headers["content-type"] = "application/json";
    return mf.dispatchFetch(base + "/api/v1" + path, { method, headers, body });
  }
  const h = await req("/health");
  assert.equal(h.status, 200);
  const content = await req("/language/zh-Hans-CN/pek-arrivals");
  assert.equal(content.status, 200);
  assert.equal(content.headers.get("cache-control"), "no-store");
  const airport = (await content.json()) as {
    data: { version: string; records: { id: string; kind: string }[] };
  };
  assert.ok(airport.data.records.some((r) => r.id === "luggage"));
  const hasDialogue = airport.data.records.some(
    (r) => r.id === "airport-find-baggage-dialogue",
  );
  assert.ok(hasDialogue);
  assert.ok(airport.data.records.some((r) => r.kind === "exercise"));
  for (const scene of [
    "dongzhimen",
    "dongcheng",
    "hutong",
    "hotel",
    "restaurant",
    "market",
    "convenience",
    "beihai",
    "palace",
  ]) {
    const response = await req("/language/zh-Hans-CN/" + scene);
    assert.equal(response.status, 200);
    const body = (await response.json()) as {
      data: { records: { kind: string }[] };
    };
    const records = body.data.records;
    assert.ok(
      records.some((r) => r.kind === "vocabulary"),
      scene,
    );
  }
  assert.equal((await req("/language/1/pek-arrivals")).status, 400);

  assert.equal(((await h.json()) as { data: { ai: boolean } }).data.ai, false);
  assert.equal(
    (
      await req(
        "/guest/session",
        "POST",
        undefined,
        undefined,
        "https://unrelated.invalid",
      )
    ).status,
    403,
  );
  assert.equal((await req("/guest/profile")).status, 401);
  const a = await req("/guest/session", "POST"),
    b = await req("/guest/session", "POST");
  assert.equal(a.status, 201);
  assert.equal(b.status, 201);
  const raw = a.headers.get("set-cookie")!;
  assert.match(raw, /HttpOnly/);
  assert.match(raw, /SameSite=Strict/);
  assert.match(raw, /Secure/);
  const owner = raw.split(";")[0],
    other = b.headers.get("set-cookie")!.split(";")[0];
  assert.notEqual(owner, other);
  assert.equal(
    (
      await req("/guest/profile", "PUT", owner, {
        profile: fresh(),
        revision: 0,
      })
    ).status,
    200,
  );
  assert.equal(
    (
      await req("/guest/profile", "PUT", owner, {
        profile: fresh(),
        revision: 0,
      })
    ).status,
    409,
  );
  const otherData = await (await req("/guest/profile", "GET", other)).json();
  assert.equal((otherData as { data: unknown }).data, null);
  const saved = await (await req("/guest/profile", "GET", owner)).json();
  assert.equal(
    (saved as { data: { profile: { name: string } } }).data.profile.name,
    "Lữ khách",
  );
  assert.equal(
    (
      await req("/guest/profile", "PUT", owner, {
        profile: { ...fresh(), name: "<img>" },
        revision: 1,
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await req("/guest/profile", "PUT", owner, {
        profile: "x".repeat(9000),
        revision: 1,
      })
    ).status,
    413,
  );
  const writes = await Promise.all([
    req("/guest/profile", "PUT", owner, {
      profile: { ...fresh(), name: "An Nhiên" },
      revision: 1,
    }),
    req("/guest/profile", "PUT", owner, {
      profile: { ...fresh(), name: "Viễn Du" },
      revision: 1,
    }),
  ]);
  assert.deepEqual(writes.map((x) => x.status).sort(), [200, 409]);
  assert.equal((await req("/guest/session", "DELETE", owner)).status, 204);
  assert.equal((await req("/guest/profile", "GET", owner)).status, 401);
  console.log(
    "PASS real Worker + D1 local: health, origin checks, cookie, isolation, optimistic revisions and concurrent writes, size, validation, deletion.",
  );
} finally {
  await mf.dispose();
}
