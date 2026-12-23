CREATE TABLE account_users (
  id TEXT PRIMARY KEY,
  method TEXT NOT NULL CHECK(method IN ('password','google')),
  login_key TEXT NOT NULL,
  email TEXT NOT NULL,
  email_verified INTEGER NOT NULL DEFAULT 0 CHECK(email_verified IN (0,1)),
  password_hash TEXT,
  created_at INTEGER NOT NULL,
  UNIQUE(method, login_key),
  CHECK((method='password' AND password_hash IS NOT NULL) OR
        (method='google' AND password_hash IS NULL))
);
CREATE TABLE account_sessions (
  token_hash TEXT PRIMARY KEY CHECK(length(token_hash)=64),
  user_id TEXT NOT NULL REFERENCES account_users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
CREATE INDEX account_sessions_expiry ON account_sessions(expires_at);
CREATE TABLE account_oidc_flows (
  state_hash TEXT PRIMARY KEY,
  browser_hash TEXT NOT NULL,
  verifier TEXT NOT NULL,
  nonce TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX account_flow_expiry ON account_oidc_flows(expires_at);
CREATE TABLE account_rate_limits (
  bucket TEXT PRIMARY KEY, hits INTEGER NOT NULL, expires_at INTEGER NOT NULL
);
CREATE INDEX account_rate_expiry ON account_rate_limits(expires_at);
