// Real worker dispatch + isolated local D1. Only the Google IdP is simulated;
// no tokens, accounts, credentials or requests go to any live Google service.
import { Buffer } from "node:buffer";
import process from "node:process";
import console from "node:console";
import { URL, URLSearchParams } from "node:url";
/* global Response */
import assert from "node:assert/strict";
import { generateKeyPairSync, sign, createHash, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
const base = "https://game.example.test",
  path = "/api/v1/auth",
  clientId = "fixture-client";
const { publicKey, privateKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
});
const alternateFixtureKey = generateKeyPairSync("rsa", {
  modulusLength: 2048,
}).privateKey;
const jwk = {
  ...publicKey.export({ format: "jwk" }),
  kid: "fixture",
  use: "sig",
  alg: "RS256",
};
const fixtureCodes = new Map();
function b64Json(x) {
  return Buffer.from(JSON.stringify(x)).toString("base64url");
}
const mf = new Miniflare(
  convertV4MiniflareOptions({
    modules: true,
    script: (await readFile(process.argv[2], "utf8")).split(
      "//# sourceMappingURL=",
    )[0],
    compatibilityFlags: ["nodejs_compat"],
    compatibilityDate: "2025-11-18",
    d1Databases: ["DB"],
    bindings: {
      AUTH_ENABLED: "true",
      AUTH_ORIGIN: base,
      GOOGLE_CLIENT_ID: clientId,
      GOOGLE_CLIENT_SECRET: "fixture-only",
    },
    outboundService: async (r) => {
      if (r.url === "https://www.googleapis.com/oauth2/v3/certs")
        return Response.json({ keys: [jwk] });
      assert.equal(r.url, "https://oauth2.googleapis.com/token");
      const f = await r.formData(),
        code = f.get("code"),
        known = fixtureCodes.get(code);
      assert.ok(known);
      fixtureCodes.delete(code);
      assert.equal(f.get("redirect_uri"), base + path + "/google/callback");
      assert.equal(f.get("client_id"), clientId);
      assert.equal(f.get("client_secret"), "fixture-only");
      assert.equal(
        createHash("sha256").update(f.get("code_verifier")).digest("base64url"),
        known.challenge,
      );
      const tm = Math.floor(Date.now() / 1000);
      const input =
        b64Json({ alg: "RS256", kid: "fixture" }) +
        "." +
        b64Json({
          iss: "https://accounts.google.com",
          aud: clientId,
          sub: "google-test-user-42",
          exp: tm + 300,
          iat: tm,
          nonce: known.nonce,
          email: "an@example.test",
          email_verified: true,
          ...known.override,
        });
      const token =
        input +
        "." +
        sign(
          "RSA-SHA256",
          Buffer.from(input),
          known.alternateSigner ? alternateFixtureKey : privateKey,
        ).toString("base64url");
      return Response.json({
        access_token: "fixture-only",
        token_type: "Bearer",
        expires_in: 300,
        id_token: token,
      });
    },
  }),
);
const post = (path, body = {}, cookie, origin = base, headers = {}) =>
  mf.dispatchFetch(base + "/api/v1/auth/" + path, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin,
      ...(cookie && { cookie }),
      ...headers,
    },
    body: JSON.stringify(body),
  });
const get = (path, cookie) =>
  mf.dispatchFetch(base + "/api/v1/auth/" + path, {
    redirect: "manual",
    headers: cookie ? { cookie } : {},
  });
function cookie(r, name) {
  const all = r.headers.getSetCookie();
  const s = all.find(
    (x) => x.startsWith(name + "=") && !x.startsWith(name + "=;"),
  );
  assert.ok(s, name);
  return s.split(";")[0];
}
const login = (email, password, agent) =>
  post("login", { email, password }, undefined, base, {
    "CF-Connecting-IP": agent ?? "192.0.2.1",
  });
const session = async (cookie) =>
  (await (await get("session", cookie)).json()).data;
let checks = 0;
function ok(s) {
  console.log("PASS", ++checks, s);
}
try {
  const db = await mf.getD1Database("DB");
  const migration = await readFile(
    "migrations/0004_optional_accounts.sql",
    "utf8",
  );
  await db.batch(
    migration
      .split(";")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((sql) => db.prepare(sql)),
  );
  assert.deepEqual(await session(), {
    user: null,
    enabled: true,
    googleAvailable: true,
  });
  ok("Guest still works; optional providers reported");
  const cred = {
    email: " An@Example.TEST ",
    password: "local demo password long enough",
  };
  assert.equal(
    (await post("register", cred, undefined, "https://other.invalid")).status,
    403,
  );
  assert.equal(
    (await post("register", { ...cred, password: "abc" })).status,
    400,
  );
  assert.equal(
    (await post("register", { ...cred, password: "x".repeat(3000) })).status,
    413,
  );
  assert.equal(
    (
      await post("register", cred, undefined, base, {
        "content-type": "text/plain",
      })
    ).status,
    415,
  );
  ok("same-origin, body, content type and password requirements");
  const r = await post("register", cred);
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { data: { signInRequired: true } });
  const dup = await post("register", {
    ...cred,
    email: "an@example.test",
    password: "someone-elses-long-password",
  });
  assert.equal(dup.status, 200);
  assert.ok(!dup.headers.get("set-cookie"));
  const row = await db
    .prepare("SELECT * FROM account_users WHERE method='password'")
    .first();
  assert.match(row.password_hash, /^scrypt-v1:[a-f0-9]{32}:[a-f0-9]{64}$/u);
  assert.equal(row.email, "an@example.test");
  assert.equal((await login(cred.email, "incorrect password")).status, 401);
  assert.equal(
    (await login("new@example.test", "incorrect password")).status,
    401,
  );
  ok(
    "separate registration/sign-in, normalized address, generic rejection and no password overwritten on duplicate",
  );
  const good = await login(cred.email, cred.password);
  assert.equal(good.status, 200);
  const local = cookie(good, "__Host-lt_account");
  assert.match(good.headers.get("set-cookie"), /HttpOnly/u);
  assert.match(good.headers.get("set-cookie"), /Secure/u);
  assert.match(good.headers.get("set-cookie"), /SameSite=Lax/u);
  assert.match(good.headers.get("set-cookie"), /Path=\//u);
  assert.equal((await session(local)).user.id, row.id);
  assert.equal((await session(local)).user.emailVerified, false);
  assert.notEqual(
    (await db.prepare("SELECT token_hash FROM account_sessions").first())
      .token_hash,
    local.split("=")[1],
  );
  assert.equal((await session("lt_guest=" + local.split("=")[1])).user, null);
  const rotated = await post("login", cred, local);
  const next = cookie(rotated, "__Host-lt_account");
  assert.notEqual(next, local);
  assert.equal((await session(local)).user, null);
  assert.equal(
    (await post("logout", {}, next, "https://other.invalid")).status,
    403,
  );
  assert.ok((await session(next)).user);
  assert.equal((await post("logout", {}, next)).status, 204);
  assert.equal((await session(next)).user, null);
  ok(
    "opaque account-only secure session; rotation, CSRF rejection and server-side logout",
  );
  const expired = cookie(
    await login(cred.email, cred.password),
    "__Host-lt_account",
  );
  await db.prepare("UPDATE account_sessions SET expires_at=1").run();
  assert.equal((await session(expired)).user, null);
  ok("expired cookie cannot authenticate");
  for (let i = 0; i < 8; i++)
    assert.equal(
      (await login("fresh@example.test", "incorrect password", "192.0.2.9"))
        .status,
      401,
    );
  assert.equal(
    (await login("fresh@example.test", "incorrect password", "192.0.2.10"))
      .status,
    429,
  );
  ok("per-identity throttle spans IPs");
  async function flow(override = {}, alternateSigner = false) {
    const s = await post("google/start");
    assert.equal(s.status, 200);
    const browser = cookie(s, "__Host-lt_google");
    const u = new URL((await s.json()).data.url);
    assert.equal(u.origin, "https://accounts.google.com");
    assert.equal(u.searchParams.get("code_challenge_method"), "S256");
    assert.equal(u.searchParams.get("scope"), "openid email");
    const code = randomUUID();
    fixtureCodes.set(code, {
      nonce: u.searchParams.get("nonce"),
      challenge: u.searchParams.get("code_challenge"),
      override,
      alternateSigner,
    });
    return {
      url:
        "google/callback?" +
        new URLSearchParams({
          code,
          state: u.searchParams.get("state"),
        }).toString(),
      browser,
    };
  }
  const f = await flow();
  assert.equal((await get(f.url)).status, 400);
  const g = await get(f.url, f.browser);
  assert.equal(g.status, 303);
  assert.equal(new URL(g.headers.get("location"), base).href, base + "/");
  const gs = await session(cookie(g, "__Host-lt_account"));
  assert.equal(gs.user.emailVerified, true);
  assert.equal(gs.user.email, row.email);
  assert.notEqual(gs.user.id, row.id);
  assert.equal((await get(f.url, f.browser)).status, 400);
  const f2 = await flow({ email: "changed@example.test" });
  const g2 = await get(f2.url, f2.browser);
  assert.equal(
    (await session(cookie(g2, "__Host-lt_account"))).user.id,
    gs.user.id,
  );
  ok(
    "consented Google roundtrip with signed fixture, PKCE, browser-bound one-use state and stable provider subject; never links password identity by email",
  );
  for (const overrides of [
    { nonce: "wrong" },
    { aud: "other-app" },
    { email_verified: false },
    { iss: "https://other-idp.invalid" },
    { exp: 1 },
  ]) {
    const g = await flow(overrides);
    const denied = await get(g.url, g.browser);
    assert.equal(denied.status, 400);
    assert.ok(
      !denied.headers
        .getSetCookie()
        .some((x) => x.startsWith("__Host-lt_account=")),
    );
  }
  const otherSigner = await flow({}, true);
  assert.equal((await get(otherSigner.url, otherSigner.browser)).status, 400);
  ok(
    "provider signature, nonce, audience, expiry, email verification and issuer enforced; no session on rejection",
  );
  assert.equal(
    (await db.prepare("SELECT count(*) n FROM account_users").first()).n,
    2,
  );
  const fDecline = await flow(),
    declineUrl = new URL(base + path + "/" + fDecline.url);
  declineUrl.searchParams.delete("code");
  declineUrl.searchParams.set("error", "access_denied");
  const failedDocument = async (url, cookieValue) => {
    const r = await mf.dispatchFetch(url.toString(), {
      redirect: "manual",
      headers: {
        cookie: cookieValue,
        accept: "text/html",
        "sec-fetch-dest": "document",
      },
    });
    assert.equal(r.status, 303);
    assert.equal(
      new URL(r.headers.get("location"), base).href,
      base + "/?auth=google-error",
    );
    assert.equal(r.headers.get("referrer-policy"), "no-referrer");
    assert.ok(
      !r.headers.getSetCookie().some((x) => x.startsWith("__Host-lt_account=")),
    );
  };
  await failedDocument(declineUrl, fDecline.browser);
  const fExpired = await flow();
  await db.prepare("UPDATE account_oidc_flows SET expires_at=0").run();
  await failedDocument(
    new URL(base + path + "/" + fExpired.url),
    fExpired.browser,
  );
  await failedDocument(
    new URL(
      base +
        path +
        "/google/callback?state=unknown&next=https://elsewhere.invalid",
    ),
    fExpired.browser,
  );
  ok(
    "browser cancellation, expired or unknown state all return to the same safe local message; API callers still receive JSON errors",
  );
  for (const enabled of [false, true]) {
    const limited = new Miniflare(
      convertV4MiniflareOptions({
        modules: true,
        script: (await readFile(process.argv[2], "utf8")).split(
          "//# sourceMappingURL=",
        )[0],
        compatibilityFlags: ["nodejs_compat"],
        compatibilityDate: "2025-11-18",
        d1Databases: ["DB"],
        bindings: { AUTH_ENABLED: String(enabled) },
      }),
    );
    try {
      const info = await (
        await limited.dispatchFetch(base + path + "/session")
      ).json();
      assert.deepEqual(info.data, {
        user: null,
        enabled,
        googleAvailable: false,
      });
      assert.equal(
        (
          await limited.dispatchFetch(base + path + "/google/start", {
            method: "POST",
            headers: { origin: base },
          })
        ).status,
        503,
      );
      if (!enabled)
        assert.equal(
          (
            await limited.dispatchFetch(base + path + "/login", {
              method: "POST",
              headers: { origin: base },
            })
          ).status,
          503,
        );
    } finally {
      await limited.dispose();
    }
  }
  ok(
    "email-only configuration and accounts-off default both leave guest session checks available",
  );
  console.log(
    "Account checks:",
    checks,
    "groups. External services called: 0.",
  );
} finally {
  await mf.dispose();
}
