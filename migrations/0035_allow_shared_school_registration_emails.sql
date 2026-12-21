-- A contact email may be reused for multiple school registration requests.
-- Keep username reservations unique, but do not block a contact person from
-- registering more than one school with the same email address.
DROP INDEX IF EXISTS ux_school_registration_email_pending;

INSERT OR IGNORE INTO schema_migrations(version,description)
VALUES('0035_allow_shared_school_registration_emails','Allow shared contact email addresses across school registration requests');
