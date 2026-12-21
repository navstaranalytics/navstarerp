-- Report-card generation is a preparation/output step, not an approval state.
PRAGMA foreign_keys=OFF;
CREATE TABLE report_cards_new (
 id TEXT PRIMARY KEY,
 school_id TEXT NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
 learner_id TEXT NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
 academic_year_id TEXT NOT NULL REFERENCES academic_years(id) ON DELETE CASCADE,
 term_id TEXT REFERENCES terms(id) ON DELETE SET NULL,
 report_data_json TEXT NOT NULL DEFAULT '{}',
 status TEXT NOT NULL DEFAULT 'generated' CHECK(status IN ('generated','draft','approved','published','archived')),
 published_at TEXT,
 created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
INSERT INTO report_cards_new(id,school_id,learner_id,academic_year_id,term_id,report_data_json,status,published_at,created_by,created_at,updated_at)
SELECT id,school_id,learner_id,academic_year_id,term_id,report_data_json,
 CASE WHEN status='draft' THEN 'generated' ELSE status END,
 published_at,created_by,created_at,updated_at FROM report_cards;
DROP TABLE report_cards;
ALTER TABLE report_cards_new RENAME TO report_cards;
CREATE INDEX IF NOT EXISTS ix_report_cards_scope ON report_cards(school_id,academic_year_id,term_id,learner_id);
PRAGMA foreign_keys=ON;
