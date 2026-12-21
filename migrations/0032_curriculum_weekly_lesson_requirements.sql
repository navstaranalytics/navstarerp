-- Weekly teaching requirements belong to each curriculum learning area / grade.
-- Double lessons are expressed as paired periods but still count toward weekly_lessons.
ALTER TABLE learning_areas ADD COLUMN weekly_lessons INTEGER NOT NULL DEFAULT 3 CHECK (weekly_lessons BETWEEN 1 AND 14);
ALTER TABLE learning_areas ADD COLUMN double_lessons_per_week INTEGER NOT NULL DEFAULT 0 CHECK (double_lessons_per_week BETWEEN 0 AND 7);
