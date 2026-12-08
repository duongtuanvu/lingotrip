CREATE TABLE language_packs (
 pack_id TEXT NOT NULL,
 pack_version TEXT NOT NULL,
 metadata_json TEXT NOT NULL CHECK(json_valid(metadata_json)),
 PRIMARY KEY(pack_id, pack_version)
);
CREATE TABLE language_content_revisions (
 content_id TEXT NOT NULL,
 version INTEGER NOT NULL CHECK(version > 0),
 pack_id TEXT NOT NULL,
 pack_version TEXT NOT NULL,
 kind TEXT NOT NULL,
 body_json TEXT NOT NULL CHECK(json_valid(body_json)),
 digest TEXT NOT NULL CHECK(length(digest)=64),
 PRIMARY KEY(content_id, version),
 FOREIGN KEY(pack_id,pack_version) REFERENCES language_packs
);
CREATE INDEX language_content_by_pack ON language_content_revisions(pack_id,pack_version,kind);
CREATE TABLE language_content_state (
 content_id TEXT NOT NULL,
 version INTEGER NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('DRAFT','VALIDATING','VALIDATION_FAILED','AUTO_VALIDATED','HUMAN_REVIEW_REQUIRED','APPROVED','PUBLISHED','REJECTED','DEPRECATED','REVOKED')),
 PRIMARY KEY(content_id,version),
 FOREIGN KEY(content_id,version) REFERENCES language_content_revisions
);
CREATE TABLE language_content_reviews (
 review_id TEXT PRIMARY KEY,
 content_id TEXT NOT NULL,
 version INTEGER NOT NULL,
 digest TEXT NOT NULL CHECK(length(digest)=64),
 reviewer_id TEXT NOT NULL,
 role TEXT NOT NULL CHECK(role IN ('linguist','license','audio')),
 decision TEXT NOT NULL CHECK(decision IN ('APPROVE','REJECT')),
 reviewed_at TEXT NOT NULL,
 notes TEXT NOT NULL,
 FOREIGN KEY(content_id,version) REFERENCES language_content_revisions
);
CREATE TABLE language_validation_results (
 content_id TEXT NOT NULL,
 version INTEGER NOT NULL,
 digest TEXT NOT NULL CHECK(length(digest)=64),
 validator_id TEXT NOT NULL,
 rule_version TEXT NOT NULL,
 field TEXT NOT NULL,
 issue_code TEXT NOT NULL,
 run_at TEXT NOT NULL,
 result_json TEXT NOT NULL CHECK(json_valid(result_json)),
 PRIMARY KEY(content_id,version,validator_id,rule_version,field,issue_code,run_at),
 FOREIGN KEY(content_id,version) REFERENCES language_content_revisions
);
CREATE TRIGGER language_revision_immutable BEFORE UPDATE ON language_content_revisions
 BEGIN SELECT RAISE(ABORT,'Create a new language content revision'); END;
