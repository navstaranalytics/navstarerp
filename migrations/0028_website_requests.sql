-- Public website enquiry and school onboarding requests.
CREATE TABLE IF NOT EXISTS website_requests (
 id TEXT PRIMARY KEY,
 contact_name TEXT NOT NULL,
 email TEXT NOT NULL,
 phone TEXT,
 school_name TEXT NOT NULL,
 county TEXT,
 request_type TEXT NOT NULL,
 curriculum TEXT,
 message TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new','in_progress','contacted','closed')),
 source TEXT NOT NULL DEFAULT 'public_website',
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS ix_website_requests_status_created ON website_requests(status,created_at DESC);
INSERT OR IGNORE INTO schema_migrations(version,description)
VALUES('0028_website_requests','Public website school enquiries and onboarding request inbox');
