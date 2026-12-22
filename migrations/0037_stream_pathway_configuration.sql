-- Stream-level CBE Senior School pathway configuration.
-- Mixed streams keep pathway selection at individual learner level.
ALTER TABLE streams ADD COLUMN pathway_mode TEXT NOT NULL DEFAULT 'mixed'
  CHECK (pathway_mode IN ('mixed','pathway'));
ALTER TABLE streams ADD COLUMN pathway TEXT;
UPDATE streams SET pathway_mode='mixed', pathway=NULL
WHERE pathway_mode IS NULL OR pathway_mode NOT IN ('mixed','pathway');
CREATE INDEX IF NOT EXISTS ix_streams_school_grade_pathway
  ON streams(school_id,grade_level_id,pathway_mode,pathway);
