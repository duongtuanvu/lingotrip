import type { Context } from "hono";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";
import { generateRandomState } from "oauth4webapi";
export type AccountBindings = {
  DB: D1Database;
  AUTH_ENABLED?: string;
  AUTH_ORIGIN?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
};
export type AC = Context<{ Bindings: AccountBindings }>;
export const now = () => Math.floor(Date.now() / 1000);
export const digest = async (s: string) =>
  Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)),
    ),
    (v) => v.toString(16).padStart(2, "0"),
  ).join("");
const maxAge = 7 * 86400;
export const sessionCookie = "__Host-lt_account",
  flowCookie = "__Host-lt_google";
const flags = {
  httpOnly: true,
  secure: true,
  sameSite: "Lax",
  path: "/",
} as const;
export function clear(c: AC, name: string) {
  deleteCookie(c, name, flags);
}
export function write(c: AC, name: string, token: string, age: number) {
  setCookie(c, name, token, { ...flags, maxAge: age });
}
export function read(c: AC, name: string) {
  const value = getCookie(c, name);
  return value && /^[A-Za-z0-9_-]{43}$/u.test(value) ? value : undefined;
}
export const error = (
  c: AC,
  code: string,
  status: 400 | 401 | 403 | 409 | 413 | 415 | 429 | 503,
) => c.json({ error: { code } }, status);
export function normalizedEmail(value: unknown) {
  if (typeof value !== "string") return;
  const email = value.trim().toLowerCase();
  if (
    email.length <= 254 &&
    /^[^\s@\p{Cc}]{1,64}@[^\s@\p{Cc}]+\.[^\s@\p{Cc}]+$/u.test(email)
  )
    return email;
}
export async function revoke(c: AC) {
  const old = read(c, sessionCookie);
  if (old)
    await c.env.DB.prepare("DELETE FROM account_sessions WHERE token_hash=?")
      .bind(await digest(old))
      .run();
  clear(c, sessionCookie);
}
export async function startSession(c: AC, id: string) {
  const old = read(c, sessionCookie),
    raw = generateRandomState(),
    db = c.env.DB;
  const changes = [
    db
      .prepare(
        "INSERT INTO account_sessions(token_hash,user_id,expires_at) VALUES(?,?,?)",
      )
      .bind(await digest(raw), id, now() + maxAge),
  ];
  if (old)
    changes.push(
      db
        .prepare("DELETE FROM account_sessions WHERE token_hash=?")
        .bind(await digest(old)),
    );
  await db.batch(changes);
  write(c, sessionCookie, raw, maxAge);
}
export async function rate(
  c: AC,
  action: string,
  who: string,
  max: number,
  seconds: number,
) {
  const t = now();
  // Atomic UPSERT: failed attempts count too. Keep only a bounded number of stale rows per request.
  const row = await c.env.DB.prepare(
    `INSERT INTO account_rate_limits(bucket,hits,expires_at) VALUES(?,1,?)
     ON CONFLICT(bucket) DO UPDATE SET hits=CASE WHEN expires_at<=? THEN 1 ELSE hits+1 END,
       expires_at=CASE WHEN expires_at<=? THEN excluded.expires_at ELSE expires_at END
     WHERE expires_at<=? OR hits<? RETURNING hits`,
  )
    .bind(await digest(action + ":" + who), t + seconds, t, t, t, max)
    .first();
  return !!row;
}
export async function housekeeping(c: AC) {
  const t = now(),
    db = c.env.DB;
  await db.batch(
    ["account_sessions", "account_oidc_flows", "account_rate_limits"].map(
      (table) =>
        db
          .prepare(
            `DELETE FROM ${table} WHERE rowid IN (SELECT rowid FROM ${table} WHERE expires_at<=? LIMIT 16)`,
          )
          .bind(t),
    ),
  );
}
export const peer = (c: AC) => c.req.header("CF-Connecting-IP") || "local";
export type AccountUser = { id: string; email: string; emailVerified: boolean };
export async function accountUser(c: AC): Promise<AccountUser | null> {
  if (c.env.AUTH_ENABLED !== "true") return null;
  const token = read(c, sessionCookie);
  if (!token) return null;
  const row = await c.env.DB.prepare(
    `SELECT u.id,u.email,u.email_verified FROM account_sessions s
    JOIN account_users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>?`,
  )
    .bind(await digest(token), now())
    .first<{ id: string; email: string; email_verified: number }>();
  return row
    ? { id: row.id, email: row.email, emailVerified: row.email_verified === 1 }
    : null;
}
