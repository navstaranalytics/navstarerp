-- Establish one canonical learning-area identity per school, curriculum and phase.
-- Keep legacy grade-specific rows as compatibility/offering records because existing
-- assessments, teacher allocations, learner selections and timetable entries reference them.

CREATE TABLE IF NOT EXISTS learning_area_catalogue (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL,
  curriculum TEXT NOT NULL,
  phase_key TEXT NOT NULL,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  pathways_json TEXT,
  pathways_key TEXT NOT NULL DEFAULT '',
  is_active INTEGER NOT NULL DEFAULT 1,
  is_mandatory INTEGER NOT NULL DEFAULT 0,
  subject_type TEXT NOT NULL DEFAULT 'optional',
  weekly_lessons INTEGER NOT NULL DEFAULT 3,
  double_lessons_per_week INTEGER NOT NULL DEFAULT 0,
  source_template TEXT,
  school_customized INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

ALTER TABLE learning_areas ADD COLUMN catalogue_id TEXT;

WITH classified AS (
  SELECT
    la.*,
    CASE
      WHEN lower(la.curriculum) LIKE '%cbe%' OR lower(la.curriculum) LIKE '%cbc%'
        OR lower(la.curriculum) LIKE '%competency%' THEN
        CASE
          WHEN upper(la.stage_code) IN ('PP1','PP2') THEN 'CBE_PRE_PRIMARY'
          WHEN upper(la.stage_code) IN ('G1','G2','G3','G4','G5','G6') THEN 'CBE_PRIMARY'
          WHEN upper(la.stage_code) IN ('G7','G8','G9') THEN 'CBE_JUNIOR'
          WHEN upper(la.stage_code) IN ('G10','G11','G12') THEN 'CBE_SENIOR'
          ELSE 'GRADE:' || upper(la.stage_code)
        END
      WHEN lower(la.curriculum) LIKE '%8-4-4%' OR lower(la.curriculum) LIKE '%844%' THEN
        CASE
          WHEN upper(la.stage_code) GLOB 'STD[1-8]' OR upper(la.stage_code) GLOB 'STD [1-8]'
            THEN '844_PRIMARY'
          WHEN upper(la.stage_code) GLOB 'FORM[1-4]' OR upper(la.stage_code) GLOB 'FORM [1-4]'
            OR upper(la.stage_code) GLOB 'F[1-4]'
            THEN '844_SECONDARY'
          ELSE 'GRADE:' || upper(la.stage_code)
        END
      ELSE 'GRADE:' || upper(la.stage_code)
    END AS phase_key,
    upper(COALESCE(NULLIF(trim(la.code),''),NULLIF(trim(la.catalogue_code),''),trim(la.name))) AS canonical_code,
    CASE WHEN json_valid(COALESCE(NULLIF(la.pathways_json,''),'')) THEN NULLIF(la.pathways_json,'') WHEN json_valid(COALESCE(NULLIF(la.pathway,''),'')) THEN NULLIF(la.pathway,'') WHEN la.pathway IS NULL OR trim(la.pathway)='' THEN NULL ELSE json_array(la.pathway) END AS canonical_pathways
  FROM learning_areas la
),
canonical AS (
  SELECT
    school_id, curriculum, phase_key, canonical_code,
    COALESCE((SELECT group_concat(pathway_value,'|') FROM (SELECT lower(trim(value)) AS pathway_value FROM json_each(COALESCE(canonical_pathways,'[]')) ORDER BY lower(trim(value)))),'') AS pathways_key,
    MIN(id) AS canonical_id,
    MIN(name) AS name,
    MAX(COALESCE(canonical_pathways,'')) AS pathways_json,
    MAX(is_active) AS is_active,
    MAX(is_mandatory) AS is_mandatory,
    MAX(COALESCE(subject_type,'optional')) AS subject_type,
    MAX(COALESCE(source_template,'')) AS source_template,
    MAX(COALESCE(school_customized,0)) AS school_customized,
    MAX(COALESCE(weekly_lessons,3)) AS weekly_lessons,
    MAX(COALESCE(double_lessons_per_week,0)) AS double_lessons_per_week
  FROM classified
  GROUP BY school_id,curriculum,phase_key,canonical_code,COALESCE((SELECT group_concat(pathway_value,'|') FROM (SELECT lower(trim(value)) AS pathway_value FROM json_each(COALESCE(canonical_pathways,'[]')) ORDER BY lower(trim(value)))),'')
)
INSERT OR IGNORE INTO learning_area_catalogue
  (id,school_id,curriculum,phase_key,code,name,pathways_json,pathways_key,is_active,is_mandatory,
   subject_type,source_template,school_customized,weekly_lessons,double_lessons_per_week)
SELECT canonical_id,school_id,curriculum,phase_key,canonical_code,
       name,NULLIF(pathways_json,''),pathways_key,is_active,is_mandatory,
       subject_type,NULLIF(source_template,''),school_customized,weekly_lessons,double_lessons_per_week
FROM canonical;

CREATE UNIQUE INDEX IF NOT EXISTS ux_learning_area_catalogue_identity
  ON learning_area_catalogue(school_id,curriculum,phase_key,code,pathways_key);

WITH classified AS (
  SELECT
    la.id, la.school_id, la.curriculum,
    CASE
      WHEN lower(la.curriculum) LIKE '%cbe%' OR lower(la.curriculum) LIKE '%cbc%'
        OR lower(la.curriculum) LIKE '%competency%' THEN
        CASE
          WHEN upper(la.stage_code) IN ('PP1','PP2') THEN 'CBE_PRE_PRIMARY'
          WHEN upper(la.stage_code) IN ('G1','G2','G3','G4','G5','G6') THEN 'CBE_PRIMARY'
          WHEN upper(la.stage_code) IN ('G7','G8','G9') THEN 'CBE_JUNIOR'
          WHEN upper(la.stage_code) IN ('G10','G11','G12') THEN 'CBE_SENIOR'
          ELSE 'GRADE:' || upper(la.stage_code)
        END
      WHEN lower(la.curriculum) LIKE '%8-4-4%' OR lower(la.curriculum) LIKE '%844%' THEN
        CASE
          WHEN upper(la.stage_code) GLOB 'STD[1-8]' OR upper(la.stage_code) GLOB 'STD [1-8]'
            THEN '844_PRIMARY'
          WHEN upper(la.stage_code) GLOB 'FORM[1-4]' OR upper(la.stage_code) GLOB 'FORM [1-4]'
            OR upper(la.stage_code) GLOB 'F[1-4]'
            THEN '844_SECONDARY'
          ELSE 'GRADE:' || upper(la.stage_code)
        END
      ELSE 'GRADE:' || upper(la.stage_code)
    END AS phase_key,
    upper(COALESCE(NULLIF(trim(la.code),''),NULLIF(trim(la.catalogue_code),''),trim(la.name))) AS canonical_code,
    CASE WHEN json_valid(COALESCE(NULLIF(la.pathways_json,''),'')) THEN NULLIF(la.pathways_json,'') WHEN la.pathway IS NULL OR trim(la.pathway)='' THEN NULL ELSE json_array(la.pathway) END AS canonical_pathways,
    COALESCE((SELECT group_concat(pathway_value,'|') FROM (SELECT lower(trim(value)) AS pathway_value FROM json_each(COALESCE(CASE WHEN json_valid(NULLIF(la.pathways_json,'')) THEN NULLIF(la.pathways_json,'') WHEN json_valid(NULLIF(la.pathway,'')) THEN NULLIF(la.pathway,'') WHEN la.pathway IS NULL OR trim(la.pathway)='' THEN NULL ELSE json_array(la.pathway) END,'[]')) ORDER BY lower(trim(value)))),'') AS pathways_key
  FROM learning_areas la
)
UPDATE learning_areas
SET catalogue_id = (
  SELECT lac.id
  FROM learning_area_catalogue lac
  WHERE lac.school_id=classified.school_id
    AND lac.curriculum=classified.curriculum
    AND lac.phase_key=classified.phase_key
    AND lac.code=classified.canonical_code
    AND lac.pathways_key=classified.pathways_key
  LIMIT 1
)
FROM classified
WHERE learning_areas.id=classified.id;

CREATE INDEX IF NOT EXISTS idx_learning_area_catalogue_scope
  ON learning_area_catalogue(school_id,curriculum,phase_key,is_active,code);
CREATE INDEX IF NOT EXISTS idx_learning_areas_catalogue
  ON learning_areas(school_id,catalogue_id,stage_code,is_active);
