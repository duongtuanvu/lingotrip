import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { googleCallback, googleConfig, googleStart } from "./account-google.ts";
import { hashPassword, validPassword } from "./account-password.ts";
import {
  type AccountBindings,
  accountUser,
  error,
  housekeeping,
  normalizedEmail,
  now,
  peer,
  rate,
  revoke,
  startSession,
} from "./account-shared.ts";
export const account = new Hono<{ Bindings: AccountBindings }>();
account.use("*", async (c, next) => {
  c.header("Cache-Control", "no-store");
  if (c.req.path.endsWith("/session") && c.req.method === "GET") return next();
  if (c.env.AUTH_ENABLED !== "true") return error(c, "AUTH_UNAVAILABLE", 503);
  return next();
});
account.get("/session", async (c) =>
  c.json({
    data: {
      user: await accountUser(c),
      enabled: c.env.AUTH_ENABLED === "true",
      googleAvailable: c.env.AUTH_ENABLED === "true" && !!googleConfig(c),
    },
  }),
);
account.use(
  "*",
  bodyLimit({ maxSize: 2048, onError: (c) => error(c, "BODY_TOO_LARGE", 413) }),
);
for (const mode of ["register", "login"] as const) {
  account.post("/" + mode, async (c) => {
    if (
      c.req.header("content-type")?.split(";")[0]?.trim() !== "application/json"
    )
      return error(c, "JSON_REQUIRED", 415);
    const value: unknown = await c.req.json().catch(() => null);
    if (
      !value ||
      typeof value !== "object" ||
      !("password" in value) ||
      !("email" in value)
    )
      return error(c, "INVALID_CREDENTIALS", 400);
    const email = normalizedEmail(value.email),
      pw = value.password;
    if (!email || typeof pw !== "string" || pw.length > 256 || !pw.length)
      return error(c, "INVALID_CREDENTIALS", 400);
    if (mode === "register" && Array.from(pw).length < 15)
      return error(c, "PASSWORD_TOO_SHORT", 400);
    // Bound work for a single origin IP before hashing/checking any per-address bucket.
    if (
      !(await rate(
        c,
        mode + "-ip",
        peer(c),
        mode === "register" ? 8 : 40,
        900,
      )) ||
      !(await rate(c, mode + "-email", email, mode === "register" ? 4 : 8, 900))
    )
      return error(c, "TRY_LATER", 429);
    const db = c.env.DB;
    if (mode === "register") {
      const id = crypto.randomUUID(),
        hash = await hashPassword(pw);
      const out = await db
        .prepare(
          `INSERT INTO account_users(id,method,login_key,email,email_verified,password_hash,created_at)
       VALUES(?,'password',?,?,0,?,?) ON CONFLICT(method,login_key) DO NOTHING`,
        )
        .bind(id, email, email, hash, now())
        .run();
      // Generic response even for an already-registered address. New and existing
      // users sign in separately; no automatic session on a duplicate registration.
      if (out.meta.changes) await housekeeping(c);
      return c.json({ data: { signInRequired: true } }, 200);
    }
    const row = await db
      .prepare(
        "SELECT id,password_hash,email,email_verified FROM account_users WHERE method='password' AND login_key=?",
      )
      .bind(email)
      .first<{
        id: string;
        password_hash: string;
        email: string;
        email_verified: number;
      }>();
    if (!(await validPassword(pw, row?.password_hash)) || !row)
      return error(c, "INVALID_CREDENTIALS", 401);
    await housekeeping(c);
    await startSession(c, row.id);
    return c.json({
      data: {
        user: {
          id: row.id,
          email: row.email,
          emailVerified: row.email_verified === 1,
        },
      },
    });
  });
}
account.post("/logout", async (c) => {
  await revoke(c);
  return c.body(null, 204);
});
account.post("/google/start", googleStart);
account.get("/google/callback", googleCallback);
