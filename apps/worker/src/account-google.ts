import * as oidc from "oauth4webapi";
import type { AC } from "./account-shared.ts";
import {
  clear,
  digest,
  error,
  flowCookie,
  housekeeping,
  normalizedEmail,
  now,
  peer,
  rate,
  read,
  startSession,
  write,
} from "./account-shared.ts";

// Fixed Google OIDC endpoints. Never select an issuer or JWKS URL from user input.
const google: oidc.AuthorizationServer = {
  issuer: "https://accounts.google.com",
  authorization_endpoint: "https://accounts.google.com/o/oauth2/v2/auth",
  token_endpoint: "https://oauth2.googleapis.com/token",
  jwks_uri: "https://www.googleapis.com/oauth2/v3/certs",
};
export function googleConfig(c: AC) {
  const {
    AUTH_ORIGIN: origin,
    GOOGLE_CLIENT_ID: id,
    GOOGLE_CLIENT_SECRET: secret,
  } = c.env;
  if (
    !origin ||
    !id ||
    !secret ||
    new URL(c.req.url).origin !== origin ||
    !origin.startsWith("https://")
  )
    return;
  return {
    client: {
      client_id: id,
      id_token_signed_response_alg: "RS256",
    } satisfies oidc.Client,
    secret,
    redirect: origin + "/api/v1/auth/google/callback",
  };
}
export async function googleStart(c: AC) {
  const config = googleConfig(c);
  if (!config) return error(c, "GOOGLE_UNAVAILABLE", 503);
  if (!(await rate(c, "google", peer(c), 15, 600)))
    return error(c, "TRY_LATER", 429);
  await housekeeping(c);
  const state = oidc.generateRandomState(),
    nonce = oidc.generateRandomNonce(),
    verifier = oidc.generateRandomCodeVerifier(),
    browser = oidc.generateRandomState();
  await c.env.DB.prepare(
    "INSERT INTO account_oidc_flows(state_hash,browser_hash,verifier,nonce,expires_at) VALUES(?,?,?,?,?)",
  )
    .bind(
      await digest(state),
      await digest(browser),
      verifier,
      nonce,
      now() + 600,
    )
    .run();
  write(c, flowCookie, browser, 600);
  const u = new URL(google.authorization_endpoint!);
  for (const [k, v] of Object.entries({
    client_id: config.client.client_id,
    scope: "openid email",
    response_type: "code",
    redirect_uri: config.redirect,
    state,
    nonce,
    code_challenge_method: "S256",
    code_challenge: await oidc.calculatePKCECodeChallenge(verifier),
  }))
    u.searchParams.set(k, v);
  return c.json({ data: { url: u.href } });
}
export async function googleCallback(c: AC) {
  c.header("Referrer-Policy", "no-referrer");
  // Top-level navigations should land on the sign-in dialog, not a JSON
  // error page. Forward neither user input nor provider details into the URL.
  const failure = (
    code: "GOOGLE_UNAVAILABLE" | "GOOGLE_SIGNIN_FAILED",
    status: 400 | 503,
  ) =>
    c.req.header("Sec-Fetch-Dest") === "document" &&
    c.req.header("Accept")?.includes("text/html")
      ? c.redirect("/?auth=google-error", 303)
      : error(c, code, status);
  const config = googleConfig(c);
  if (!config) return failure("GOOGLE_UNAVAILABLE", 503);
  const url = new URL(c.req.url),
    state = url.searchParams.get("state"),
    browser = read(c, flowCookie);
  if (!state || !browser || !/^[A-Za-z0-9_-]{43}$/u.test(state))
    return failure("GOOGLE_SIGNIN_FAILED", 400);
  const flow = await c.env.DB.prepare(
    "DELETE FROM account_oidc_flows WHERE state_hash=? AND browser_hash=? AND expires_at>? RETURNING verifier,nonce",
  )
    .bind(await digest(state), await digest(browser), now())
    .first<{ verifier: string; nonce: string }>();
  if (!flow) return failure("GOOGLE_SIGNIN_FAILED", 400);
  clear(c, flowCookie);
  let sub: string, email: string;
  try {
    const params = oidc.validateAuthResponse(google, config.client, url, state);
    const response = await oidc.authorizationCodeGrantRequest(
      google,
      config.client,
      oidc.ClientSecretPost(config.secret),
      params,
      config.redirect,
      flow.verifier,
      { signal: AbortSignal.timeout(8000) },
    );
    const tokens = await oidc.processAuthorizationCodeResponse(
      google,
      config.client,
      response,
      { requireIdToken: true, expectedNonce: flow.nonce },
    );
    await oidc.validateApplicationLevelSignature(google, response, {
      signal: AbortSignal.timeout(8000),
    });
    const claims = oidc.getValidatedIdTokenClaims(tokens),
      canonical = normalizedEmail(claims?.email);
    if (
      !claims ||
      !canonical ||
      claims.email_verified !== true ||
      typeof claims.sub !== "string" ||
      !claims.sub ||
      claims.sub.length > 255
    )
      return failure("GOOGLE_SIGNIN_FAILED", 400);
    sub = claims.sub;
    email = canonical;
  } catch {
    return failure("GOOGLE_SIGNIN_FAILED", 400);
  }
  // Google identifies an account by issuer+sub, never by email. A password
  // account registered with the same unverified address remains independent.
  const row = await c.env.DB.prepare(
    `INSERT INTO account_users(id,method,login_key,email,email_verified,created_at)
   VALUES(?,'google',?,?,1,?) ON CONFLICT(method,login_key) DO UPDATE SET email=excluded.email RETURNING id`,
  )
    .bind(crypto.randomUUID(), sub, email, now())
    .first<{ id: string }>();
  if (!row) throw new Error("account_write_failed");
  await startSession(c, row.id);
  return c.redirect("/", 303);
}
