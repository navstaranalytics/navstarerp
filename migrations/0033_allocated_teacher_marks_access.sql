-- Allow allocated classroom and senior teachers to enter marks.
-- Existing teacher allocation checks in the API restrict their write scope to
-- the exact academic year, term, class, stream and learning area.
INSERT OR IGNORE INTO role_permissions(role_id,permission_id)
SELECT r.id,p.id
FROM roles r JOIN permissions p ON p.permission_key='assessments.manage'
WHERE r.school_id IS NULL
  AND r.role_key IN ('teacher','class_teacher','senior_teacher');
