-- Rich school registration details, duplicate email protection and free pilot entry plan.
ALTER TABLE school_registration_requests ADD COLUMN email_normalized TEXT;
ALTER TABLE school_registration_requests ADD COLUMN sub_county TEXT;
ALTER TABLE school_registration_requests ADD COLUMN town TEXT;
ALTER TABLE school_registration_requests ADD COLUMN physical_address TEXT;
ALTER TABLE school_registration_requests ADD COLUMN institution_type TEXT;
ALTER TABLE school_registration_requests ADD COLUMN ownership TEXT;
ALTER TABLE school_registration_requests ADD COLUMN school_type TEXT;
ALTER TABLE school_registration_requests ADD COLUMN selected_levels_json TEXT NOT NULL DEFAULT '[]';

UPDATE school_registration_requests
SET email_normalized=lower(trim(email))
WHERE email_normalized IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS ux_school_registration_email_pending
 ON school_registration_requests(email_normalized)
 WHERE email_normalized IS NOT NULL AND status<>'rejected';

INSERT INTO subscription_plans(
 id,plan_code,name,description,billing_model,rate_kes,max_learners,
 onboarding_fee_kes,capabilities_json,school_levels_json,payment_methods_json,is_active
) VALUES(
 'plan_piloting','PILOTING','Piloting',
 'Free introductory pilot. Start using Navstar at no subscription or onboarding cost. The Super Admin can upgrade the school as its needs grow.',
 'flat_school_year',0,NULL,0,
 '["school_profile","learners","staff","attendance","assessments","analytics","timetable","learning_areas","parent_portal"]',
 '["PP1","PP2","Grade 1","Grade 2","Grade 3","Grade 4","Grade 5","Grade 6","Grade 7","Grade 8","Grade 9","Grade 10","Grade 11","Grade 12","Form 1","Form 2","Form 3","Form 4"]',
 '["manual"]',1
)
ON CONFLICT(plan_code) DO UPDATE SET
 name=excluded.name,
 description=excluded.description,
 billing_model=excluded.billing_model,
 rate_kes=0,
 onboarding_fee_kes=0,
 is_active=1,
 updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now');

INSERT OR IGNORE INTO schema_migrations(version,description)
VALUES('0030_school_registration_details_and_pilot','School registration detail fields, email uniqueness and free Piloting plan');
