-- Preserve the legacy single-pathway column constraint while supporting shared CBE areas.
-- pathway remains populated for single-pathway rows; pathways_json stores all selected pathways.
ALTER TABLE learning_areas ADD COLUMN pathways_json TEXT;
UPDATE learning_areas
SET pathways_json = CASE
  WHEN pathway IS NULL OR trim(pathway) = '' THEN NULL
  WHEN json_valid(pathway) AND json_type(pathway) = 'array' THEN pathway
  ELSE json_array(pathway)
END
WHERE pathways_json IS NULL;
