ALTER TABLE streams ADD COLUMN pathways_json TEXT;
UPDATE streams
SET pathways_json = CASE
  WHEN pathway IS NULL OR trim(pathway) = '' THEN NULL
  ELSE json_array(pathway)
END
WHERE pathways_json IS NULL;
