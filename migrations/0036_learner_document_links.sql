ALTER TABLE school_documents ADD COLUMN learner_id TEXT REFERENCES learners(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_school_documents_learner_created
ON school_documents(school_id, learner_id, status, created_at DESC);
