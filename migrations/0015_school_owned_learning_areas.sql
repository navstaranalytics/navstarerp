-- School-owned learning areas: retire the preloaded Navstar catalogue from active school setup.
-- Keep the rows because historical marks, rubrics, allocations and reports may reference them.
UPDATE learning_areas
SET is_active=0,
    is_mandatory=0
WHERE source_template='navstar-standard-catalogue';

-- School-created learning areas remain active and are not changed.
