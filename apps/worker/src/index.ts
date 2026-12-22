import {
  buildRelease,
  sceneReleasePages,
  locatePointRelease,
  notebookPages,
  releaseInput,
} from "../../../packages/language/release.ts";
import { account } from "./account.ts";
import { accountUser, type AccountBindings } from "./account-shared.ts";
import { virtualWorldRank } from "./virtual-rank.ts";
import { Hono } from "hono";
import type { Context } from "hono";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";
import { readProfile } from "../../../packages/core/profile.ts";
type Env = {
  Bindings: AccountBindings & {
    ASSETS: Fetcher;
    ALLOW_EXPERIMENTAL_SYNC: string;
  };
};
const api = new Hono<Env>().basePath("/api/v1");
const key = "lt_guest",
  week = 7 * 86400;
const err = (
  c: Context<Env>,
  status: 400 | 401 | 403 | 404 | 409 | 413 | 500,
  code: string,
) => c.json({ error: { code } }, status);
const clock = () => Math.floor(Date.now() / 1000);
const hex = (b: ArrayBuffer | Uint8Array) =>
  Array.from(b instanceof Uint8Array ? b : new Uint8Array(b), (v) =>
    v.toString(16).padStart(2, "0"),
  ).join("");
const hash = async (s: string) =>
  hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
const hardened = (url: string) => new URL(url).protocol === "https:";
async function owner(c: Context<Env>) {
  const token = getCookie(c, key);
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const h = await hash(token);
  const row = await c.env.DB.prepare(
    "SELECT token_hash FROM guest_sessions WHERE token_hash=? AND expires_at>?",
  )
    .bind(h, clock())
    .first<{ token_hash: string }>();
  return row?.token_hash ?? null;
}
api.use("*", async (c, next) => {
  c.header("Cache-Control", "no-store");
  c.header("X-Content-Type-Options", "nosniff");
  if (
    c.req.method !== "GET" &&
    c.req.method !== "HEAD" &&
    c.req.header("Origin") !== new URL(c.req.url).origin
  )
    return err(c, 403, "ORIGIN_REQUIRED");
  await next();
});
api.route("/auth", account);
api.route("/rank", virtualWorldRank(accountUser));
api.get("/health", (c) =>
  c.json({
    data: {
      status: "ok",
      apiVersion: 1,
      guestLocal: true,
      sync: c.env.ALLOW_EXPERIMENTAL_SYNC === "true",
      ai: false,
    },
  }),
);
let release: ReturnType<typeof buildRelease> | undefined;
api.get("/language/:locale/:scene", async (c) => {
  const { locale, scene } = c.req.param();
  const point = c.req.query("point");
  const page = c.req.query("page");
  if (
    !/^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8}){0,3}$/u.test(locale) ||
    !/^[-a-z0-9]{1,80}$/u.test(scene) ||
    (point !== undefined && !/^[-a-z0-9]{1,80}$/u.test(point)) ||
    (page !== undefined && (point !== undefined || !/^\d{1,6}$/u.test(page))) ||
    (scene === "catalog" && point !== undefined)
  )
    return err(c, 400, "INVALID_LANGUAGE_QUERY");
  release ??= buildRelease(releaseInput, new Date().toISOString());
  const manifest = await release;
  if (scene === "catalog") {
    const index = Number(page ?? "0");
    const supported = [...manifest.records.values()].some(
      ({ record }) => record.locale === locale,
    );
    const pages = supported ? notebookPages(manifest, locale) : [];
    return c.json({
      data: {
        version: manifest.version,
        records: pages[index] ?? [],
        next: index + 1 < pages.length ? index + 1 : null,
      },
    });
  }
  if (point !== undefined)
    return c.json({
      data: {
        version: manifest.version,
        records: locatePointRelease(manifest, locale, scene, point),
      },
    });
  const index = Number(page ?? "0");
  const pages = sceneReleasePages(manifest, locale, scene);
  return c.json({
    data: {
      version: manifest.version,
      records: pages[index] ?? [],
      next: index + 1 < pages.length ? index + 1 : null,
    },
  });
});
api.use("/guest/*", async (c, next) =>
  c.env.ALLOW_EXPERIMENTAL_SYNC === "true"
    ? next()
    : err(c, 404, "SYNC_DISABLED"),
);
api.post("/guest/session", async (c) => {
  if (await owner(c)) return c.json({ data: { guest: true } });
  const token = hex(crypto.getRandomValues(new Uint8Array(32))),
    now = clock();
  const db = c.env.DB;
  await db
    .prepare(
      "INSERT INTO guest_sessions(token_hash,created_at,expires_at) VALUES(?,?,?)",
    )
    .bind(await hash(token), now, now + week)
    .run();
  setCookie(c, key, token, {
    httpOnly: true,
    secure: hardened(c.req.url),
    sameSite: "Strict",
    maxAge: week,
    path: "/api/v1",
  });
  return c.json({ data: { guest: true } }, 201);
});
api.delete("/guest/session", async (c) => {
  const h = await owner(c);
  if (h)
    await c.env.DB.batch([
      c.env.DB.prepare("DELETE FROM guest_profiles WHERE owner_hash=?").bind(h),
      c.env.DB.prepare("DELETE FROM guest_sessions WHERE token_hash=?").bind(h),
    ]);
  deleteCookie(c, key, {
    path: "/api/v1",
    httpOnly: true,
    secure: hardened(c.req.url),
    sameSite: "Strict",
  });
  return c.body(null, 204);
});
api.get("/guest/profile", async (c) => {
  const h = await owner(c);
  if (!h) return err(c, 401, "NO_SESSION");
  const row = await c.env.DB.prepare(
    "SELECT snapshot,revision FROM guest_profiles WHERE owner_hash=?",
  )
    .bind(h)
    .first<{ snapshot: string; revision: number }>();
  return c.json({
    data: row
      ? { profile: JSON.parse(row.snapshot) as unknown, revision: row.revision }
      : null,
  });
});
api.put("/guest/profile", async (c) => {
  const h = await owner(c);
  if (!h) return err(c, 401, "NO_SESSION");
  if (
    c.req.header("Content-Type")?.split(";")[0]?.trim() !== "application/json"
  )
    return err(c, 400, "JSON_REQUIRED");
  const reader = c.req.raw.body?.getReader();
  if (!reader) return err(c, 400, "INVALID_JSON");
  let total = 0,
    text = "";
  const decoder = new TextDecoder();
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      total += value.length;
      if (total > 8192) {
        await reader.cancel();
        return err(c, 413, "TOO_LARGE");
      }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
  } finally {
    reader.releaseLock();
  }
  let body: { profile?: unknown; revision?: unknown };
  try {
    const val: unknown = JSON.parse(text);
    if (!val || typeof val !== "object" || Array.isArray(val))
      return err(c, 400, "INVALID_JSON");
    body = val;
  } catch {
    return err(c, 400, "INVALID_JSON");
  }
  const parsed = readProfile(body.profile),
    r = body.revision;
  if (
    !parsed ||
    typeof r !== "number" ||
    !Number.isSafeInteger(r) ||
    r < 0 ||
    r >= Number.MAX_SAFE_INTEGER
  )
    return err(c, 400, "INVALID_PROFILE");
  const db = c.env.DB,
    raw = JSON.stringify(parsed),
    updated = clock();
  const q =
    r === 0
      ? db
          .prepare(
            "INSERT OR IGNORE INTO guest_profiles(owner_hash,snapshot,updated_at) VALUES(?,?,?)",
          )
          .bind(h, raw, updated)
      : db
          .prepare(
            "UPDATE guest_profiles SET snapshot=?, updated_at=?, revision=revision+1 WHERE owner_hash=? AND revision=?",
          )
          .bind(raw, updated, h, r);
  const result = await q.run();
  if (!result.meta.changes) return err(c, 409, "REVISION_CONFLICT");
  return c.json({ data: { revision: r + 1 } });
});
api.notFound((c) => err(c, 404, "NOT_FOUND"));
api.onError((_e, c) => {
  console.error(JSON.stringify({ event: "api_error", version: 1 }));
  return err(c, 500, "INTERNAL");
});
export default api;
