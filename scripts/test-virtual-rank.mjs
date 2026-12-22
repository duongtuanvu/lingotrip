// Run with a bundled combined Worker containing /auth and /rank. Local Miniflare/D1 only.
import process from "node:process";
import console from "node:console";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { conversationStops } from "../packages/language/conversation-registry.ts";
import { routes } from "../packages/language/quests.ts";
import { rankWeekStart } from "../apps/worker/src/virtual-rank.ts";
const path = process.argv[2];
if (!path)
  throw Error("Usage: node scripts/test-virtual-rank.mjs <bundled Worker.js>");
const origin = "https://virtual-world.test.invalid";
const mf = new Miniflare(
  convertV4MiniflareOptions({
    modules: true,
    script: (await readFile(path, "utf8")).split("//# sourceMappingURL=")[0],
    compatibilityDate: "2025-11-18",
    compatibilityFlags: ["nodejs_compat"],
    d1Databases: ["DB"],
    bindings: {
      AUTH_ENABLED: "true",
      ALLOW_EXPERIMENTAL_SYNC: "false",
      AUTH_ORIGIN: origin,
    },
  }),
);
async function call(
  url,
  { method = "GET", cookie, value, requestOrigin = origin } = {},
) {
  const headers = new globalThis.Headers();
  if (cookie) headers.set("cookie", cookie);
  if (method === "POST") {
    headers.set("origin", requestOrigin);
    headers.set("content-type", "application/json");
  }
  return mf.dispatchFetch(origin + "/api/v1/" + url, {
    method,
    headers,
    body: value === undefined ? undefined : JSON.stringify(value),
  });
}
const send = (cookie, url, value, requestOrigin) =>
  call(url, { method: "POST", value, cookie, requestOrigin });
async function ok(r) {
  const out = await r;
  const text = await out.text();
  assert.equal(out.status, 200, text);
  return JSON.parse(text).data;
}
async function code(r, status) {
  const resp = await r;
  assert.equal(resp.status, status, await resp.text());
}
const start = (cookie, s) =>
  ok(send(cookie, "rank/world/dialogues", { world: s.world, npc: s.npc }));
const answer = (cookie, run, choice) =>
  send(cookie, "rank/world/dialogues/" + run.id + "/answers", {
    step: run.step,
    choice,
  });
const openQuest = (cookie, quest) =>
  ok(send(cookie, "rank/world/quests", { quest }));
const board = (period = "all") => ok(call("rank/leaderboard?period=" + period));
async function login(n) {
  const value = {
    email: n + "@local.test",
    password: "Test-only example 127 xx",
  };
  await code(send(null, "auth/register", value), 200);
  const response = await send(null, "auth/login", value);
  assert.equal(response.status, 200);
  const cookie = response.headers.get("set-cookie").split(";")[0];
  assert.match(cookie, /^__Host-lt_account=/u);
  return { cookie, id: (await response.json()).data.user.id };
}
async function complete(cookie, s) {
  let run = await start(cookie, s),
    total = 0;
  for (let i = 0; run.state === "active" && i < 10; i++) {
    const node = s.scenario.nodes[run.node],
      choice = node.choices.find(
        (x) => s.scenario.nodes[x.next].outcome !== "retry",
      );
    assert(run.choices.some((c) => c.id === choice.id));
    run = await ok(answer(cookie, run, choice.id));
    total += run.awardedXp;
  }
  assert.equal(run.state, "complete");
  return total;
}
try {
  const disabled = new Miniflare(
    convertV4MiniflareOptions({
      modules: true,
      script: (await readFile(path, "utf8")).split("//# sourceMappingURL=")[0],
      compatibilityDate: "2025-11-18",
      compatibilityFlags: ["nodejs_compat"],
      d1Databases: ["DB"],
      bindings: { AUTH_ENABLED: "false", ALLOW_EXPERIMENTAL_SYNC: "false" },
    }),
  );
  try {
    // No schema has been created. Disabling accounts must not query rank storage.
    const res = await disabled.dispatchFetch(
      origin + "/api/v1/rank/leaderboard",
    );
    assert.equal(res.status, 404);
    assert.equal((await res.json()).error.code, "RANK_DISABLED");
  } finally {
    await disabled.dispose();
  }
  const db = await mf.getD1Database("DB");
  for (const file of [
    "0004_optional_accounts.sql",
    "0005_virtual_world_rank.sql",
    "0006_verified_office_shift.sql",
  ]) {
    const sql = await readFile("migrations/" + file, "utf8");
    await db.batch(
      sql
        .split(";")
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s) => db.prepare(s)),
    );
  }
  const tue = Date.parse("2026-12-22T10:15:00Z") / 1000,
    monday = Date.parse("2026-12-20T17:00:00Z") / 1000;
  assert.equal(rankWeekStart(tue), monday);
  assert.equal(rankWeekStart(monday - 1), monday - 7 * 86400);
  assert.equal(rankWeekStart(monday), monday);
  assert.deepEqual((await board()).rows, []);
  for (const q of [
    "limit=0",
    "limit=101",
    "limit=-1",
    "limit=1.5",
    "limit=01",
    "period=month",
    "period=all&period=week",
    "limit=1&limit=5",
    "user=other",
  ])
    await code(call("rank/leaderboard?" + q), 400);
  const a = await login("a"),
    b = await login("b"),
    A = a.cookie,
    B = b.cookie;
  const airport = conversationStops.find((s) => s.world === "pek-arrivals"),
    hotel = conversationStops.find((s) => s.world === "hotel");
  const req = { world: airport.world, npc: airport.npc };
  await code(send(null, "rank/world/dialogues", req), 401);
  await code(send("lt_guest=test-only", "rank/world/dialogues", req), 401);
  await code(
    send(A, "rank/world/dialogues", req, "https://not-the-app.invalid"),
    403,
  );
  await code(send(A, "rank/world/dialogues", { ...req, xp: 999 }), 400);
  await code(
    send(A, "rank/world/dialogues", { world: "flashcards", npc: "mei" }),
    404,
  );
  await code(send(A, "rank/world/quests", { quest: "shift-terminal" }), 404);
  await code(
    send(A, "rank/world/quests", { quest: "arrival-v1", completed: true }),
    400,
  );
  await code(
    send(A, "rank/world/dialogues", { world: "a".repeat(3000), npc: "mei" }),
    413,
  );
  await code(
    send(A, "rank/world/dialogues/invalid/answers", { step: 0, choice: "x" }),
    400,
  );
  const [first, second] = await Promise.all([
    start(A, airport),
    start(A, airport),
  ]);
  assert.equal(first.id, second.id);
  assert.equal(
    (await ok(call("rank/world/dialogues/" + first.id, { cookie: A }))).step,
    0,
  );
  await code(call("rank/world/dialogues/" + first.id, { cookie: B }), 404);
  await code(answer(B, first, "get-bags"), 404);
  await code(
    send(A, "rank/world/dialogues/" + first.id + "/answers", {
      step: 0,
      choice: "get-bags",
      xp: 100,
    }),
    400,
  );
  await code(answer(A, first, "not-offered"), 400);
  await code(answer(A, { ...first, step: 1 }, "get-bags"), 409);
  assert.equal((await board()).rows.length, 0); // opening, moving, invalid actions: no awards.
  const both = await Promise.all([
    answer(A, first, "get-bags"),
    answer(A, second, "get-bags"),
  ]);
  assert.deepEqual(both.map((r) => r.status).sort(), [200, 409]);
  const next = await ok(both.find((r) => r.status === 200));
  assert.equal(next.awardedXp, 5);
  assert.equal(next.step, 1);
  const completed = await ok(answer(A, next, "check-screen"));
  assert.equal(completed.awardedXp, 15);
  await code(answer(A, next, "check-screen"), 409);
  assert.equal(await complete(A, airport), 0);
  const failed = await start(B, airport);
  assert.equal((await ok(answer(B, failed, "buy-ticket"))).awardedXp, 0);
  assert.equal(await complete(B, airport), 15); // prior failed first node does not earn a first-answer bonus later
  assert.equal(await complete(B, airport), 0);
  const aborted = await start(B, hotel);
  await db
    .prepare("UPDATE vw_rank_runs SET expires_at=0 WHERE id=?")
    .bind(aborted.id)
    .run();
  await code(answer(B, aborted, "reserved"), 409);
  await code(call("rank/world/dialogues/" + aborted.id, { cookie: B }), 409);
  const resumed = await start(B, hotel);
  assert.notEqual(resumed.id, aborted.id);
  await code(answer(B, aborted, "reserved"), 404);
  const arrival = await openQuest(A, "arrival-v1");
  assert.equal(arrival.step, 0);
  await complete(A, hotel);
  assert.equal((await openQuest(A, "arrival-v1")).step, 0); // out of order does not advance
  for (const q of routes) {
    assert.equal((await openQuest(A, q.id)).step, 0);
    for (let i = 0; i < q.goals.length; i++) {
      const s = conversationStops.find(
        (s) => s.world === q.goals[i].world && s.npc === q.goals[i].npc,
      );
      assert(s);
      const val = await complete(A, s);
      const st = await openQuest(A, q.id);
      assert.equal(st.step, i + 1);
      assert.equal(st.next?.world ?? null, q.goals[i + 1]?.world ?? null);
      if (i === q.goals.length - 1) assert(val >= 20);
    }
    const last = q.goals.at(-1);
    assert.equal(
      await complete(
        A,
        conversationStops.find(
          (s) => s.world === last.world && s.npc === last.npc,
        ),
      ),
      0,
    );
  }
  const totals = await board();
  assert.deepEqual(
    totals.rows.map((x) => x.xp),
    [260, 15],
  ); // ten dialogues + twenty first answers + three quests
  assert.deepEqual(
    totals.rows.map((x) => x.position),
    [1, 2],
  );
  for (const row of totals.rows) {
    assert.deepEqual(Object.keys(row).sort(), ["alias", "position", "xp"]);
    assert.match(row.alias, /^Lữ khách [A-F0-9]{16}$/u);
  }
  assert.equal(totals.own, null);
  const personal = await ok(
    call("rank/leaderboard?period=all&limit=1", { cookie: B }),
  );
  assert.deepEqual(personal.rows, [totals.rows[0]]);
  assert.deepEqual(personal.own, totals.rows[1]);
  const visible = JSON.stringify([totals, personal]);
  for (const secret of [a.id, b.id, "@local.test", "__Host-lt_account"])
    assert(!visible.includes(secret));
  const week = await board("week");
  const now = Math.floor(Date.now() / 1000),
    from = rankWeekStart(now);
  assert.equal(week.from, from);
  assert.deepEqual(week.rows, totals.rows);
  await db
    .prepare(
      "UPDATE vw_rank_awards SET earned_at=? WHERE account_id=? AND kind='quest'",
    )
    .bind(from - 1, a.id)
    .run();
  assert.deepEqual(
    (await board("week")).rows.map((x) => x.xp),
    [200, 15],
  );
  await db
    .prepare(
      "UPDATE vw_rank_awards SET earned_at=? WHERE account_id=? AND kind='quest'",
    )
    .bind(from, a.id)
    .run();
  assert.deepEqual(
    (await board("week")).rows.map((x) => x.xp),
    [260, 15],
  );
  assert.equal((await ok(call("rank/leaderboard?limit=1"))).rows.length, 1);
  const logs = await db
    .prepare(
      "SELECT kind,COUNT(*) AS n FROM vw_rank_awards WHERE account_id=? GROUP BY kind ORDER BY kind",
    )
    .bind(a.id)
    .all();
  assert.deepEqual(logs.results, [
    { kind: "dialogue", n: 10 },
    { kind: "first-answer", n: 20 },
    { kind: "quest", n: 3 },
  ]);
  // Dedicated independent office run: session scoped, four live ordered actions, one career award.
  const pathOffice = "rank/world/office-shift",
    coworker = "life-office-coworker",
    desk = "life-office-meeting-board";
  const begin = (cookie) => ok(send(cookie, pathOffice, { at: coworker })),
    advance = (cookie, run, action) =>
      send(cookie, pathOffice + "/actions", { nonce: run.nonce, action });
  const receive = { at: coworker, type: "receive" },
    readBoard = { at: desk, type: "read-board" },
    book = { at: desk, type: "book", room: "302", time: "16:00" },
    report = { at: coworker, type: "report", choice: "confirmed" };
  await code(send(null, pathOffice, { at: coworker }), 401);
  await code(send(A, pathOffice, { at: desk }), 400);
  let office = await begin(A);
  assert.equal(office.stage, "available");
  await code(advance(A, office, report), 409);
  await code(advance(A, office, { ...receive, xp: 40 }), 400);
  await code(advance(B, office, receive), 409);
  assert.equal(await ok(call(pathOffice, { cookie: B })), null);
  await db
    .prepare("UPDATE vw_rank_office_shifts SET expires_at=0 WHERE account_id=?")
    .bind(a.id)
    .run();
  await code(advance(A, office, receive), 409);
  const refreshed = await begin(A);
  assert.notEqual(refreshed.nonce, office.nonce);
  office = refreshed;
  const otherResp = await send(null, "auth/login", {
    email: "a@local.test",
    password: "Test-only example 127 xx",
  });
  assert.equal(otherResp.status, 200);
  const other = otherResp.headers.get("set-cookie").split(";")[0];
  await otherResp.text();
  await code(advance(other, office, receive), 409);
  for (const input of [receive, readBoard]) {
    const previous = office;
    office = await ok(advance(A, office, input));
    await code(advance(A, previous, input), 409);
    assert.equal(office.awardedXp, 0);
  }
  office = await ok(advance(A, office, { ...book, room: "201" }));
  assert.equal(office.stage, "board-read");
  assert.equal(office.correct, false);
  office = await ok(advance(A, office, book));
  office = await ok(advance(A, office, { ...report, choice: "wrong-time" }));
  assert.equal(office.stage, "booked");
  const finished = await Promise.all([
    advance(A, office, report),
    advance(A, office, report),
  ]);
  assert.deepEqual(finished.map((r) => r.status).sort(), [200, 409]);
  assert.equal((await ok(finished.find((r) => r.ok))).awardedXp, 40);
  office = await begin(other);
  for (const input of [receive, readBoard, book, report])
    office = await ok(advance(other, office, input));
  assert.equal(office.stage, "completed");
  assert.equal(office.awardedXp, 0);
  assert.deepEqual(
    (await board()).rows.map((r) => r.xp),
    [300, 15],
  );
  await code(send(A, "auth/logout", {}), 204);
  await code(advance(A, office, report), 401);
  await code(send(A, "rank/world/dialogues", req), 401);
  console.log(
    "PASS: local Worker + D1, two real login sessions; ten dialogues/three ordered quests; concurrency, expiry, retries, malformed inputs, weekly boundary, privacy, limits and logout. Additional real authenticated office shift with 4 server steps, expiry/session isolation/retry and duplicate guard. Final totals: 300/15 XP.",
  );
} finally {
  await mf.dispose();
}
