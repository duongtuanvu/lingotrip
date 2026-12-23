import { rankedOffice } from "./office-rank.ts";
import { Hono, type Context } from "hono";
import { bodyLimit } from "hono/body-limit";
import { conversationStops } from "../../../packages/language/conversation-registry.ts";
import { nextConversationTurn } from "../../../packages/language/conversation.ts";
import { routes } from "../../../packages/language/quests.ts";

type RankEnv = { Bindings: { DB: D1Database; AUTH_ENABLED?: string } };
type Principal = { id: string };
type Run = {
  id: string;
  scenario: string;
  node: string;
  step: number;
  state: "active" | "retry" | "complete";
  expires_at: number;
};
const ttl = 15 * 60,
  day = 86400;
const xp = { dialogue: 10, first: 5, quest: 20 } as const;
const canon = new Map(conversationStops.map((s) => [s.scenario.id, s]));
const quests = new Map(routes.map((r) => [r.id, r]));
const slug = /^[a-z][a-z0-9-]{0,79}$/u;
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/u;
function isKey(value: unknown): value is string {
  return typeof value === "string" && slug.test(value);
}
// Monday 00:00 in Viet Nam (UTC+7). Date times and XP are never provided by clients.
export function rankWeekStart(now: number) {
  const localDays = Math.floor((now + 7 * 3600) / day);
  return (localDays - ((localDays + 3) % 7)) * day - 7 * 3600;
}
function payloadView(r: Run) {
  const scenario = canon.get(r.scenario)!.scenario,
    item = scenario.nodes[r.node];
  return {
    id: r.id,
    scenario: r.scenario,
    step: r.step,
    state: r.state,
    expiresAt: r.expires_at,
    node: r.node,
    npc: item.npc,
    ...("choices" in item
      ? {
          prompt: item.promptVi,
          choices: item.choices.map(({ id, zh, vi }) => ({ id, zh, vi })),
        }
      : { message: item.summaryVi }),
  };
}
async function member(db: D1Database, user: string) {
  const alias =
    "Lữ khách " +
    crypto.randomUUID().replaceAll("-", "").slice(0, 16).toUpperCase();
  await db
    .prepare(
      "INSERT INTO vw_rank_members(account_id,alias) VALUES(?,?) ON CONFLICT(account_id) DO NOTHING",
    )
    .bind(user, alias)
    .run();
}
async function body(c: Context, keys: string[]) {
  if (
    (c.req.header("content-type") ?? "").split(";")[0].trim() !==
    "application/json"
  )
    return null;
  let val: unknown;
  try {
    val = await c.req.json();
  } catch {
    return null;
  }
  if (
    !val ||
    typeof val !== "object" ||
    Array.isArray(val) ||
    keys.length !== Object.keys(val).length ||
    !keys.every((k) => Object.hasOwn(val as object, k))
  )
    return null;
  return val as Record<string, unknown>;
}
const error = (
  c: Context,
  status: 400 | 401 | 403 | 404 | 409 | 413,
  code: string,
) => c.json({ error: { code } }, status);
export function virtualWorldRank<E extends RankEnv>(
  identify: (c: Context<E>) => Promise<Principal | null>,
  seconds: () => number = () => Math.floor(Date.now() / 1000),
) {
  const app = new Hono<E>();
  app.use("*", async (c, next) => {
    c.header("Cache-Control", "no-store");
    if (c.env.AUTH_ENABLED !== "true") return error(c, 404, "RANK_DISABLED");
    if (
      c.req.method !== "GET" &&
      c.req.method !== "HEAD" &&
      c.req.header("Origin") !== new URL(c.req.url).origin
    )
      return error(c, 403, "ORIGIN_REQUIRED");
    await next();
  });
  app.use(
    "*",
    bodyLimit({ maxSize: 2048, onError: (c) => error(c, 413, "TOO_LARGE") }),
  );
  app.get("/leaderboard", async (c) => {
    const params = new URL(c.req.url).searchParams;
    const period = params.get("period") ?? "week",
      raw = params.get("limit") ?? "25";
    if (
      [...params.keys()].some((k) => !["period", "limit"].includes(k)) ||
      params.getAll("period").length > 1 ||
      params.getAll("limit").length > 1 ||
      !["week", "all"].includes(period) ||
      !/^(?:[1-9][0-9]?|100)$/u.test(raw)
    )
      return error(c, 400, "INVALID_RANGE");
    const now = seconds(),
      from = period === "week" ? rankWeekStart(now) : 0;
    const user = await identify(c);
    const limit = Number(raw);
    // One snapshot/aggregation for both the public top N and the private user's
    // own standing outside it. Never return the internal account ID or extra row.
    const ranked = await c.env.DB.prepare(
      `
      WITH scores AS (
        SELECT account_id, SUM(xp) AS xp FROM vw_rank_awards
        WHERE earned_at>=? AND earned_at<=? GROUP BY account_id
      ), standings AS (
        SELECT m.account_id,m.alias,s.xp,RANK() OVER (ORDER BY s.xp DESC) AS position,
          ROW_NUMBER() OVER (ORDER BY s.xp DESC,m.alias) AS ordinal
        FROM scores s JOIN vw_rank_members m ON m.account_id=s.account_id
      )
      SELECT alias,xp,position,ordinal,account_id=? AS mine FROM standings
      WHERE ordinal<=? OR account_id=? ORDER BY ordinal
    `,
    )
      .bind(from, now, user?.id ?? "", limit, user?.id ?? "")
      .all<{
        alias: string;
        xp: number;
        position: number;
        ordinal: number;
        mine: number;
      }>();
    const visible = ({
      alias,
      xp,
      position,
    }: {
      alias: string;
      xp: number;
      position: number;
    }) => ({ alias, xp, position });
    const mine = ranked.results.find((r) => r.mine === 1);
    const own = mine ? visible(mine) : null;
    const rows = ranked.results.filter((r) => r.ordinal <= limit).map(visible);
    return c.json({
      data: {
        own,
        period,
        from: period === "week" ? from : null,
        timeZone: "Asia/Ho_Chi_Minh",
        rows,
      },
    });
  });
  app.post("/world/dialogues", async (c) => {
    const user = await identify(c);
    if (!user) return error(c, 401, "ACCOUNT_REQUIRED");
    const data = await body(c, ["world", "npc"]);
    if (!data || !isKey(data.world) || !isKey(data.npc))
      return error(c, 400, "INVALID_STOP");
    const s = conversationStops.find(
      (t) => t.world === data.world && t.npc === data.npc,
    )?.scenario;
    if (!s) return error(c, 404, "UNKNOWN_STOP");
    const db = c.env.DB,
      now = seconds(),
      id = crypto.randomUUID();
    await member(db, user.id);
    // Two tabs resume the same currently active server challenge. New attempts cannot reset first answers.
    const result = await db.batch([
      db
        .prepare(
          `INSERT INTO vw_rank_runs(account_id,scenario,id,node,step,state,expires_at)
       VALUES(?,?,?,?,0,'active',?) ON CONFLICT(account_id,scenario) DO UPDATE SET
       id=excluded.id,node=excluded.node,step=0,state='active',expires_at=excluded.expires_at,transition_id=''
       WHERE vw_rank_runs.state<>'active' OR vw_rank_runs.expires_at<=?`,
        )
        .bind(user.id, s.id, id, s.start, now + ttl, now),
      db
        .prepare(
          "SELECT id,scenario,node,step,state,expires_at FROM vw_rank_runs WHERE account_id=? AND scenario=?",
        )
        .bind(user.id, s.id),
    ]);
    return c.json({ data: payloadView(result[1].results[0] as Run) });
  });
  app.post("/world/quests", async (c) => {
    const user = await identify(c);
    if (!user) return error(c, 401, "ACCOUNT_REQUIRED");
    const data = await body(c, ["quest"]);
    if (!data || !isKey(data.quest)) return error(c, 400, "INVALID_QUEST");
    const quest = quests.get(data.quest);
    if (!quest) return error(c, 404, "UNKNOWN_QUEST");
    const db = c.env.DB;
    await member(db, user.id);
    const [, state] = await db.batch([
      db
        .prepare(
          "INSERT INTO vw_rank_quests(account_id,quest) VALUES(?,?) ON CONFLICT(account_id,quest) DO NOTHING",
        )
        .bind(user.id, quest.id),
      db
        .prepare(
          "SELECT step FROM vw_rank_quests WHERE account_id=? AND quest=?",
        )
        .bind(user.id, quest.id),
    ]);
    const step = Number((state.results[0] as { step: number }).step);
    return c.json({
      data: { quest: quest.id, step, next: quest.goals[step] ?? null },
    });
  });
  app.get("/world/dialogues/:id", async (c) => {
    const user = await identify(c);
    if (!user) return error(c, 401, "ACCOUNT_REQUIRED");
    const id = c.req.param("id");
    if (!uuid.test(id)) return error(c, 400, "INVALID_RUN");
    const r = await c.env.DB.prepare(
      "SELECT id,scenario,node,step,state,expires_at FROM vw_rank_runs WHERE account_id=? AND id=?",
    )
      .bind(user.id, id)
      .first<Run>();
    if (!r) return error(c, 404, "UNKNOWN_RUN");
    if (r.expires_at <= seconds()) return error(c, 409, "RUN_EXPIRED");
    return c.json({ data: payloadView(r) });
  });
  app.post("/world/dialogues/:id/answers", async (c) => {
    const user = await identify(c);
    if (!user) return error(c, 401, "ACCOUNT_REQUIRED");
    const id = c.req.param("id"),
      data = await body(c, ["step", "choice"]);
    if (
      !uuid.test(id) ||
      !data ||
      typeof data.step !== "number" ||
      !Number.isSafeInteger(data.step) ||
      data.step < 0 ||
      data.step > 100 ||
      !isKey(data.choice)
    )
      return error(c, 400, "INVALID_ANSWER");
    const db = c.env.DB,
      now = seconds();
    const r = await db
      .prepare(
        "SELECT id,scenario,node,step,state,expires_at FROM vw_rank_runs WHERE account_id=? AND id=?",
      )
      .bind(user.id, id)
      .first<Run>();
    if (!r) return error(c, 404, "UNKNOWN_RUN");
    if (r.expires_at <= now) return error(c, 409, "RUN_EXPIRED");
    if (r.state !== "active" || r.step !== data.step)
      return error(c, 409, "STALE_TURN");
    const s = canon.get(r.scenario)!;
    const choice = nextConversationTurn(s.scenario, r.node, data.choice);
    if (!choice) return error(c, 400, "CHOICE_NOT_OFFERED");
    const target = s.scenario.nodes[choice.next],
      state = "outcome" in target ? target.outcome : "active";
    const token = crypto.randomUUID(),
      owner = user.id;
    // Every write after the CAS is conditional on its unguessable per-request transition.
    // D1 batch is a single transaction. A stale/concurrent answer cannot insert even a zero-XP attempt.
    const statements = [
      db
        .prepare(
          "UPDATE vw_rank_runs SET node=?,step=step+1,state=?,transition_id=? WHERE account_id=? AND id=? AND step=? AND node=? AND state='active' AND expires_at>?",
        )
        .bind(choice.next, state, token, owner, id, r.step, r.node, now),
      db
        .prepare(
          `INSERT INTO vw_rank_first_attempts(account_id,scenario,node,correct,transition_id)
        SELECT account_id,scenario,?,?,transition_id FROM vw_rank_runs WHERE account_id=? AND id=? AND transition_id=?
        ON CONFLICT(account_id,scenario,node) DO NOTHING`,
        )
        .bind(r.node, state === "retry" ? 0 : 1, owner, id, token),
      db
        .prepare(
          `INSERT INTO vw_rank_awards(account_id,kind,canonical_key,xp,earned_at)
        SELECT account_id,'first-answer',scenario||'/'||node,?,? FROM vw_rank_first_attempts
        WHERE account_id=? AND scenario=? AND node=? AND correct=1 AND transition_id=?
        ON CONFLICT(account_id,kind,canonical_key) DO NOTHING`,
        )
        .bind(xp.first, now, owner, r.scenario, r.node, token),
    ];
    const credits = new Map([[2, Number(xp.first)]]);
    if (state === "complete") {
      credits.set(statements.length, xp.dialogue);
      statements.push(
        db
          .prepare(
            `INSERT INTO vw_rank_awards(account_id,kind,canonical_key,xp,earned_at)
        SELECT account_id,'dialogue',scenario,?,? FROM vw_rank_runs WHERE account_id=? AND id=? AND state='complete' AND transition_id=?
        ON CONFLICT(account_id,kind,canonical_key) DO NOTHING`,
          )
          .bind(xp.dialogue, now, owner, id, token),
      );
      for (const q of routes) {
        const at = q.goals.findIndex(
          (g) => g.world === s.world && g.npc === s.npc,
        );
        if (at < 0) continue;
        statements.push(
          db
            .prepare(
              `UPDATE vw_rank_quests SET step=step+1, transition_id=?
          WHERE account_id=? AND quest=? AND step=? AND EXISTS
          (SELECT 1 FROM vw_rank_runs WHERE id=? AND account_id=? AND transition_id=? AND state='complete')`,
            )
            .bind(token, owner, q.id, at, id, owner, token),
        );
        if (at === q.goals.length - 1) {
          credits.set(statements.length, xp.quest);
          statements.push(
            db
              .prepare(
                `INSERT INTO vw_rank_awards(account_id,kind,canonical_key,xp,earned_at)
          SELECT account_id,'quest',quest,?,? FROM vw_rank_quests WHERE account_id=? AND quest=? AND step=? AND transition_id=?
          ON CONFLICT(account_id,kind,canonical_key) DO NOTHING`,
              )
              .bind(xp.quest, now, owner, q.id, q.goals.length, token),
          );
        }
      }
    }
    const result = await db.batch(statements);
    if (!result[0].meta.changes) return error(c, 409, "STALE_TURN");
    const awardedXp = [...credits].reduce(
      (sum, [i, value]) => sum + result[i].meta.changes * value,
      0,
    );
    return c.json({
      data: {
        ...payloadView({ ...r, node: choice.next, step: r.step + 1, state }),
        awardedXp,
        feedback: choice.feedbackVi,
      },
    });
  });
  app.route("/world/office-shift", rankedOffice(identify, member, seconds));
  return app;
}
