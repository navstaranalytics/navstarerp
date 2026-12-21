-- Restore the preloaded learning areas. Keep the original compulsory/elective settings
-- from the standard catalogue; no learning-area rows or historical records are deleted.
UPDATE learning_areas
SET is_mandatory = CASE
 
 ELSE COALESCE(is_mandatory,0)
END,
is_active = CASE
 
 ELSE COALESCE(is_active,1)
END
WHERE source_template='navstar-standard-catalogue';
