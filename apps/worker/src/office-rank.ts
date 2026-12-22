import { Hono, type Context } from "hono";
import { getCookie } from "hono/cookie";
import { digest, sessionCookie } from "./account-shared.ts";
import {
  nextOfficeShiftStage,
  officeShiftTargets as at,
  type OfficeShiftAction,
  type OfficeShiftStage,
} from "../../../packages/core/life-office-shift.ts";
type Bindings = { DB: D1Database; AUTH_ENABLED?: string };
type State = { nonce: string; stage: OfficeShiftStage; expires_at: number };
const key = "beijing-office-room-reschedule-v1";
const scope = {
  mode: "life",
  role: "office",
  destination: "china",
  world: at.world,
};
function exact(obj: unknown, keys: string[]): obj is Record<string, unknown> {
  return (
    !!obj &&
    typeof obj === "object" &&
    !Array.isArray(obj) &&
    Object.keys(obj).length === keys.length &&
    keys.every((k) => Object.hasOwn(obj, k))
  );
}
function option(input: unknown): OfficeShiftAction | undefined {
  if (exact(input, ["at", "type"])) {
    if (input.at === at.coworker && input.type === "receive")
      return { at: at.coworker, type: "receive" };
    if (input.at === at.board && input.type === "read-board")
      return { at: at.board, type: "read-board" };
  }
  if (
    exact(input, ["at", "type", "room", "time"]) &&
    input.at === at.board &&
    input.type === "book" &&
    (input.room === "201" || input.room === "302") &&
    (input.time === "15:00" || input.time === "16:00")
  )
    return { at: at.board, type: "book", room: input.room, time: input.time };
  if (
    exact(input, ["at", "type", "choice"]) &&
    input.at === at.coworker &&
    input.type === "report" &&
    (input.choice === "confirmed" ||
      input.choice === "wrong-time" ||
      input.choice === "wrong-room")
  )
    return { at: at.coworker, type: "report", choice: input.choice };
}
const publicRun = (r: State) => ({
  stage: r.stage,
  nonce: r.nonce,
  expiresAt: r.expires_at,
});
export function rankedOffice<E extends { Bindings: Bindings }>(
  identify: (c: Context<E>) => Promise<{ id: string } | null>,
  member: (db: D1Database, id: string) => Promise<void>,
  seconds: () => number,
) {
  const api = new Hono<E>();
  const err = (c: Context, status: 400 | 401 | 409, code: string) =>
    c.json({ error: { code } }, status);
  async function session(c: Context<E>) {
    const token = getCookie(c, sessionCookie);
    if (!token) return;
    const user = await identify(c);
    if (user) return { id: user.id, hash: await digest(token) };
  }
  const row = (db: D1Database, id: string, hash: string, now: number) =>
    db
      .prepare(
        "SELECT nonce,stage,expires_at FROM vw_rank_office_shifts WHERE account_id=? AND session_hash=? AND expires_at>?",
      )
      .bind(id, hash, now)
      .first<State>();
  async function json(c: Context) {
    if (
      c.req.header("content-type")?.split(";")[0].trim() !== "application/json"
    )
      return null;
    try {
      return await c.req.json();
    } catch {
      return null;
    }
  }
  api.get("/", async (c) => {
    const s = await session(c);
    if (!s) return err(c, 401, "ACCOUNT_REQUIRED");
    const r = await row(c.env.DB, s.id, s.hash, seconds());
    return c.json({ data: r ? publicRun(r) : null });
  });
  api.post("/", async (c) => {
    const s = await session(c);
    if (!s) return err(c, 401, "ACCOUNT_REQUIRED");
    const b = await json(c);
    if (!exact(b, ["at"]) || b.at !== at.coworker)
      return err(c, 400, "INVALID_OFFICE_ENROLLMENT");
    const db = c.env.DB,
      t = seconds();
    await member(db, s.id);
    await db
      .prepare(
        `INSERT INTO vw_rank_office_shifts(account_id,session_hash,nonce,stage,expires_at)
    SELECT ?,token_hash,?,'available',? FROM account_sessions WHERE token_hash=? AND user_id=? AND expires_at>?
    ON CONFLICT(account_id,session_hash) DO UPDATE SET nonce=excluded.nonce,stage='available',expires_at=excluded.expires_at WHERE vw_rank_office_shifts.expires_at<=?`,
      )
      .bind(s.id, crypto.randomUUID(), t + 60 * 60, s.hash, s.id, t, t)
      .run();
    const r = await row(db, s.id, s.hash, t);
    return r ? c.json({ data: publicRun(r) }) : err(c, 401, "SESSION_ENDED");
  });
  api.post("/actions", async (c) => {
    const s = await session(c);
    if (!s) return err(c, 401, "ACCOUNT_REQUIRED");
    const b = await json(c);
    if (
      !exact(b, ["nonce", "action"]) ||
      typeof b.nonce !== "string" ||
      !/^[0-9a-f-]{36}$/u.test(b.nonce)
    )
      return err(c, 400, "INVALID_OFFICE_INPUT");
    const action = option(b.action);
    if (!action) return err(c, 400, "INVALID_OFFICE_ACTION");
    const db = c.env.DB,
      t = seconds(),
      r = await row(db, s.id, s.hash, t);
    if (!r || r.nonce !== b.nonce || r.stage === "completed")
      return err(c, 409, "STALE_CHECKPOINT");
    const next = nextOfficeShiftStage(scope, r.stage, action);
    if (next.state !== "saved" && next.state !== "wrong")
      return err(c, 409, "OUT_OF_SEQUENCE");
    const stage = next.state === "saved" ? next.stage : r.stage,
      nonce = crypto.randomUUID();
    const batch = [
      db
        .prepare(
          `UPDATE vw_rank_office_shifts SET stage=?,nonce=? WHERE account_id=? AND session_hash=? AND nonce=? AND stage=? AND expires_at>? AND EXISTS(SELECT 1 FROM account_sessions WHERE token_hash=? AND user_id=? AND expires_at>?)`,
        )
        .bind(stage, nonce, s.id, s.hash, r.nonce, r.stage, t, s.hash, s.id, t),
    ];
    if (stage === "completed")
      batch.push(
        db
          .prepare(
            `INSERT INTO vw_rank_awards(account_id,kind,canonical_key,xp,earned_at)
     SELECT account_id,'shift',?,40,? FROM vw_rank_office_shifts WHERE account_id=? AND session_hash=? AND nonce=? AND stage='completed'
     ON CONFLICT(account_id,kind,canonical_key) DO NOTHING`,
          )
          .bind(key, t, s.id, s.hash, nonce),
      );
    const res = await db.batch(batch);
    if (res[0].meta.changes !== 1) return err(c, 409, "STALE_CHECKPOINT");
    return c.json({
      data: {
        ...publicRun({ ...r, nonce, stage }),
        correct: next.state === "saved",
        ...(next.state === "wrong" ? { feedback: next.feedback } : {}),
        awardedXp: res[1]?.meta.changes ? 40 : 0,
      },
    });
  });
  return api;
}
