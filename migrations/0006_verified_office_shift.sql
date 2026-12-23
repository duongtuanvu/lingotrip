CREATE TABLE vw_rank_office_shifts (
  account_id TEXT NOT NULL REFERENCES vw_rank_members(account_id) ON DELETE CASCADE,
  session_hash TEXT NOT NULL REFERENCES account_sessions(token_hash) ON DELETE CASCADE,
  nonce TEXT NOT NULL,
  stage TEXT NOT NULL CHECK(stage IN ('available','requested','board-read','booked','completed')),
  expires_at INTEGER NOT NULL,
  PRIMARY KEY (account_id,session_hash)
);
