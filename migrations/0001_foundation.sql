CREATE TABLE guest_sessions (
  token_hash TEXT PRIMARY KEY CHECK(length(token_hash)=64),
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL CHECK(expires_at > created_at)
);
CREATE INDEX guest_sessions_expiry ON guest_sessions(expires_at);
CREATE TABLE guest_profiles (
  owner_hash TEXT PRIMARY KEY REFERENCES guest_sessions(token_hash) ON DELETE CASCADE,
  snapshot TEXT NOT NULL CHECK(length(snapshot)<=8192 AND json_valid(snapshot)),
  revision INTEGER NOT NULL DEFAULT 1 CHECK(revision > 0),
  updated_at INTEGER NOT NULL
);
