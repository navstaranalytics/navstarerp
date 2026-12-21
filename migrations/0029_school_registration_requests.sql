-- Public school registration queue. No login credentials are created at this stage.
CREATE TABLE IF NOT EXISTS school_registration_requests (
 id TEXT PRIMARY KEY,
 contact_name TEXT NOT NULL,
 email TEXT NOT NULL,
 phone TEXT NOT NULL,
 school_name TEXT NOT NULL,
 county TEXT NOT NULL,
 username TEXT NOT NULL,
 username_normalized TEXT NOT NULL,
 curriculum TEXT NOT NULL,
 school_levels TEXT NOT NULL,
 plan_id TEXT NOT NULL,
 plan_name TEXT NOT NULL,
 billing_model TEXT NOT NULL,
 rate_kes REAL NOT NULL DEFAULT 0,
 onboarding_fee_kes REAL NOT NULL DEFAULT 0,
 quoted_total_kes REAL NOT NULL DEFAULT 0,
 selected_modules_json TEXT NOT NULL DEFAULT '[]',
 message TEXT,
 terms_accepted INTEGER NOT NULL DEFAULT 0,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','reviewing','approved','rejected','activated')),
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE UNIQUE INDEX IF NOT EXISTS ux_school_registration_username_pending
 ON school_registration_requests(username_normalized)
 WHERE status IN ('pending','reviewing','approved');
CREATE INDEX IF NOT EXISTS ix_school_registration_status_created
 ON school_registration_requests(status,created_at DESC);
INSERT OR IGNORE INTO schema_migrations(version,description)
VALUES('0029_school_registration_requests','Priced public school registration requests with reserved usernames and activation review');
