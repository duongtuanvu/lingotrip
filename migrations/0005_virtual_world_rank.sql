CREATE TABLE vw_rank_members (
  account_id TEXT PRIMARY KEY REFERENCES account_users(id) ON DELETE CASCADE,
  alias TEXT NOT NULL UNIQUE
);
CREATE TABLE vw_rank_runs (
  account_id TEXT NOT NULL REFERENCES vw_rank_members(account_id) ON DELETE CASCADE,
  scenario TEXT NOT NULL, id TEXT NOT NULL UNIQUE, node TEXT NOT NULL,
  step INTEGER NOT NULL DEFAULT 0 CHECK(step >= 0),
  state TEXT NOT NULL CHECK(state IN ('active','retry','complete')),
  expires_at INTEGER NOT NULL, transition_id TEXT NOT NULL DEFAULT '',
  PRIMARY KEY(account_id, scenario)
);
CREATE TABLE vw_rank_first_attempts (
  account_id TEXT NOT NULL REFERENCES vw_rank_members(account_id) ON DELETE CASCADE,
  scenario TEXT NOT NULL, node TEXT NOT NULL, correct INTEGER NOT NULL CHECK(correct IN (0,1)),
  transition_id TEXT NOT NULL, PRIMARY KEY(account_id, scenario, node)
);
CREATE TABLE vw_rank_quests (
  account_id TEXT NOT NULL REFERENCES vw_rank_members(account_id) ON DELETE CASCADE,
  quest TEXT NOT NULL, step INTEGER NOT NULL DEFAULT 0 CHECK(step >= 0),
  transition_id TEXT NOT NULL DEFAULT '', PRIMARY KEY(account_id, quest)
);
CREATE TABLE vw_rank_awards (
  account_id TEXT NOT NULL REFERENCES vw_rank_members(account_id) ON DELETE CASCADE,
  kind TEXT NOT NULL, canonical_key TEXT NOT NULL, xp INTEGER NOT NULL, earned_at INTEGER NOT NULL,
  CHECK ((kind='dialogue' AND xp=10) OR (kind='first-answer' AND xp=5)
         OR (kind='quest' AND xp=20) OR (kind='shift' AND xp=40) OR (kind='hard-chain' AND xp=100)),
  PRIMARY KEY(account_id, kind, canonical_key)
);
CREATE INDEX vw_rank_awards_week ON vw_rank_awards(earned_at, account_id, xp);
