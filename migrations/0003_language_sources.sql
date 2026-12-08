CREATE TABLE language_source_registry (
 source_id TEXT NOT NULL,
 dataset_version TEXT NOT NULL,
 revision_json TEXT NOT NULL CHECK(json_valid(revision_json)),
 PRIMARY KEY(source_id, dataset_version)
);
CREATE TABLE language_import_checkpoints (
 source_id TEXT NOT NULL,
 dataset_version TEXT NOT NULL,
 checksum TEXT NOT NULL CHECK(length(checksum)=64),
 imported_at TEXT NOT NULL,
 outcome_json TEXT NOT NULL CHECK(json_valid(outcome_json)),
 PRIMARY KEY(source_id,dataset_version,checksum),
 FOREIGN KEY(source_id,dataset_version) REFERENCES language_source_registry
);
