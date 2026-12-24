import sqlite3
from pathlib import Path

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE learning_areas (
  id TEXT PRIMARY KEY, school_id TEXT NOT NULL, curriculum TEXT NOT NULL,
  code TEXT, catalogue_code TEXT, name TEXT NOT NULL, stage_code TEXT NOT NULL,
  pathway TEXT, pathways_json TEXT, is_active INTEGER DEFAULT 1,
  is_mandatory INTEGER DEFAULT 0, subject_type TEXT DEFAULT 'learning_area',
  source_template TEXT, school_customized INTEGER DEFAULT 0,
  weekly_lessons INTEGER DEFAULT 3, double_lessons_per_week INTEGER DEFAULT 0
);
INSERT INTO learning_areas
(id,school_id,curriculum,code,catalogue_code,name,stage_code,is_active,is_mandatory,weekly_lessons)
VALUES
('pp1','school-a','Kenyan CBE','LIT','LIT','Language Activities','PP1',1,1,4),
('pp2','school-a','Kenyan CBE','LIT','LIT','Language Activities','PP2',1,1,4),
('g1','school-a','Kenyan CBE','MAT','MAT','Mathematics','G1',1,1,5),
('g6','school-a','Kenyan CBE','MAT','MAT','Mathematics','G6',1,1,5),
('g7','school-a','Kenyan CBE','ENG','ENG','English','G7',1,1,5),
('g9','school-a','Kenyan CBE','ENG','ENG','English','G9',1,1,5),
('g10','school-a','Kenyan CBE','BIO','BIO','Biology','G10',1,0,4),
('g11','school-a','Kenyan CBE','BIO','BIO','Biology','G11',1,0,4),
('g12','school-a','Kenyan CBE','BIO','BIO','Biology','G12',1,0,4);
INSERT INTO learning_areas
(id,school_id,curriculum,code,catalogue_code,name,stage_code,pathway,pathways_json,is_active,is_mandatory)
VALUES
('path10','school-a','Kenyan CBE','SCI','SCI','Integrated Science','G10','STEM','["STEM","Social Sciences"]',1,0),
('path11','school-a','Kenyan CBE','SCI','SCI','Integrated Science','G11','Social Sciences','["Social Sciences","STEM"]',1,0),
('path12','school-a','Kenyan CBE','SCI','SCI','Integrated Science','G12','["Social Sciences","STEM"]',NULL,1,0),
('std1','school-a','Kenyan 8-4-4','ENG','ENG','English','STD 1',NULL,NULL,1,1),
('std8','school-a','Kenyan 8-4-4','ENG','ENG','English','STD 8',NULL,NULL,1,1),
('form1','school-a','Kenyan 8-4-4','MAT','MAT','Mathematics','FORM 1',NULL,NULL,1,1),
('form4','school-a','Kenyan 8-4-4','MAT','MAT','Mathematics','FORM 4',NULL,NULL,1,1);
""")
db.executescript(Path("migrations/0042_central_learning_area_catalogue.sql").read_text(encoding="utf-8"))

def catalogue_id(record_id):
    return db.execute("SELECT catalogue_id FROM learning_areas WHERE id=?", (record_id,)).fetchone()[0]

assert catalogue_id("pp1") == catalogue_id("pp2"), "PP1 and PP2 must share one Pre-Primary identity"
assert catalogue_id("g1") == catalogue_id("g6"), "Grades 1-6 must share one Primary identity"
assert catalogue_id("g7") == catalogue_id("g9"), "Grades 7-9 must share one Junior identity"
assert catalogue_id("g10") == catalogue_id("g11") == catalogue_id("g12"), "Grades 10-12 must share one Senior identity"
assert catalogue_id("path10") == catalogue_id("path11") == catalogue_id("path12"), "Pathway identity must ignore JSON ordering and legacy JSON-in-pathway storage"
assert catalogue_id("std1") == catalogue_id("std8"), "8-4-4 Standards 1-8 must share one Primary identity"
assert catalogue_id("form1") == catalogue_id("form4"), "8-4-4 Forms 1-4 must share one Secondary identity"
assert catalogue_id("g1") != catalogue_id("std1"), "CBE and 8-4-4 identities must remain separate"
assert catalogue_id("g10") != catalogue_id("path10"), "Different pathway sets must remain separate"
assert db.execute("SELECT COUNT(*) FROM learning_area_catalogue").fetchone()[0] == 7
assert db.execute("SELECT COUNT(*) FROM learning_areas WHERE catalogue_id IS NULL").fetchone()[0] == 0
print("Central learning-area migration checks passed: phases, pathways, curriculum separation and legacy links.")
