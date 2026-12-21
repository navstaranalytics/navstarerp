-- Give school leaders and Directors of Studies explicit timetable management access.
INSERT OR IGNORE INTO permissions(id,permission_key,description)
VALUES('perm_timetable_manage','timetable.manage','Create and generate school timetables, define simultaneous subject blocks and manage timetable records');
INSERT OR IGNORE INTO role_permissions(role_id,permission_id)
SELECT r.id,p.id FROM roles r CROSS JOIN permissions p
WHERE r.role_key IN ('school_admin','principal','director_of_studies','deputy_director_of_studies')
AND p.permission_key IN ('timetable.view','timetable.manage');
INSERT OR IGNORE INTO schema_migrations(version,description)
VALUES('0034_timetable_management_access','Grant timetable management to school administrators and Directors of Studies');
