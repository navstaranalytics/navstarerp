-- Restore the preloaded learning areas. Keep original compulsory/elective settings.
UPDATE learning_areas
SET is_mandatory = CASE
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='PP1' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='PP2' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='PP1' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='PP2' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='PP1' AND upper(code)='MAT' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='PP2' AND upper(code)='MAT' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='PP1' AND upper(code)='ENV' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='PP2' AND upper(code)='ENV' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='PP1' AND upper(code)='CRE' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='PP2' AND upper(code)='CRE' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='PP1' AND upper(code)='ART' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='PP2' AND upper(code)='ART' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G1' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G2' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G3' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G1' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G2' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G3' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G1' AND upper(code)='MAT' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G2' AND upper(code)='MAT' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G3' AND upper(code)='MAT' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G1' AND upper(code)='ENV' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G2' AND upper(code)='ENV' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G3' AND upper(code)='ENV' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G1' AND upper(code)='CRE' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G2' AND upper(code)='CRE' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G3' AND upper(code)='CRE' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G1' AND upper(code)='IND' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G2' AND upper(code)='IND' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G3' AND upper(code)='IND' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G1' AND upper(code)='ART' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G2' AND upper(code)='ART' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G3' AND upper(code)='ART' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G4' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G5' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G6' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G4' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G5' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G6' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G4' AND upper(code)='MAT' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G5' AND upper(code)='MAT' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G6' AND upper(code)='MAT' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G4' AND upper(code)='SCT' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G5' AND upper(code)='SCT' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G6' AND upper(code)='SCT' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G4' AND upper(code)='SST' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G5' AND upper(code)='SST' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G6' AND upper(code)='SST' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G4' AND upper(code)='AGR' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G5' AND upper(code)='AGR' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G6' AND upper(code)='AGR' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G4' AND upper(code)='CRE' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G5' AND upper(code)='CRE' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G6' AND upper(code)='CRE' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G4' AND upper(code)='ART' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G5' AND upper(code)='ART' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G6' AND upper(code)='ART' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G4' AND upper(code)='IND' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G5' AND upper(code)='IND' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G6' AND upper(code)='IND' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G7' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G8' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G9' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G7' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G8' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G9' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G7' AND upper(code)='MAT' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G8' AND upper(code)='MAT' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G9' AND upper(code)='MAT' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G7' AND upper(code)='INS' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G8' AND upper(code)='INS' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G9' AND upper(code)='INS' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G7' AND upper(code)='SST' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G8' AND upper(code)='SST' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G9' AND upper(code)='SST' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G7' AND upper(code)='PTE' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G8' AND upper(code)='PTE' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G9' AND upper(code)='PTE' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G7' AND upper(code)='AGR' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G8' AND upper(code)='AGR' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G9' AND upper(code)='AGR' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G7' AND upper(code)='CAS' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G8' AND upper(code)='CAS' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G9' AND upper(code)='CAS' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G7' AND upper(code)='CRE' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G8' AND upper(code)='CRE' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G9' AND upper(code)='CRE' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G7' AND upper(code)='LST' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G8' AND upper(code)='LST' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G9' AND upper(code)='LST' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G10' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G11' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G12' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G10' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G11' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G12' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G10' AND upper(code)='MAT' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G11' AND upper(code)='MAT' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G12' AND upper(code)='MAT' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G10' AND upper(code)='BIO' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G11' AND upper(code)='BIO' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G12' AND upper(code)='BIO' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G10' AND upper(code)='CHE' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G11' AND upper(code)='CHE' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G12' AND upper(code)='CHE' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G10' AND upper(code)='PHY' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G11' AND upper(code)='PHY' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G12' AND upper(code)='PHY' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G10' AND upper(code)='ICT' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G11' AND upper(code)='ICT' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G12' AND upper(code)='ICT' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G10' AND upper(code)='GEO' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G11' AND upper(code)='GEO' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G12' AND upper(code)='GEO' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G10' AND upper(code)='HIS' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G11' AND upper(code)='HIS' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G12' AND upper(code)='HIS' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G10' AND upper(code)='BUS' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G11' AND upper(code)='BUS' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G12' AND upper(code)='BUS' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G10' AND upper(code)='CRE' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G11' AND upper(code)='CRE' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G12' AND upper(code)='CRE' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G10' AND upper(code)='ART' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G11' AND upper(code)='ART' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G12' AND upper(code)='ART' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G10' AND upper(code)='MUS' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G11' AND upper(code)='MUS' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G12' AND upper(code)='MUS' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G10' AND upper(code)='SPT' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G11' AND upper(code)='SPT' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G12' AND upper(code)='SPT' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD1' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD2' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD3' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD4' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD5' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD6' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD7' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD8' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD1' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD2' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD3' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD4' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD5' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD6' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD7' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD8' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD1' AND upper(code)='MAT' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD2' AND upper(code)='MAT' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD3' AND upper(code)='MAT' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD4' AND upper(code)='MAT' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD5' AND upper(code)='MAT' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD6' AND upper(code)='MAT' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD7' AND upper(code)='MAT' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD8' AND upper(code)='MAT' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD1' AND upper(code)='SCI' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD2' AND upper(code)='SCI' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD3' AND upper(code)='SCI' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD4' AND upper(code)='SCI' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD5' AND upper(code)='SCI' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD6' AND upper(code)='SCI' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD7' AND upper(code)='SCI' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD8' AND upper(code)='SCI' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD1' AND upper(code)='SST' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD2' AND upper(code)='SST' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD3' AND upper(code)='SST' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD4' AND upper(code)='SST' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD5' AND upper(code)='SST' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD6' AND upper(code)='SST' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD7' AND upper(code)='SST' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD8' AND upper(code)='SST' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD1' AND upper(code)='CRE' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD2' AND upper(code)='CRE' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD3' AND upper(code)='CRE' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD4' AND upper(code)='CRE' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD5' AND upper(code)='CRE' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD6' AND upper(code)='CRE' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD7' AND upper(code)='CRE' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD8' AND upper(code)='CRE' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD1' AND upper(code)='AGR' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD2' AND upper(code)='AGR' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD3' AND upper(code)='AGR' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD4' AND upper(code)='AGR' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD5' AND upper(code)='AGR' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD6' AND upper(code)='AGR' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD7' AND upper(code)='AGR' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD8' AND upper(code)='AGR' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD1' AND upper(code)='ART' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD2' AND upper(code)='ART' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD3' AND upper(code)='ART' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD4' AND upper(code)='ART' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD5' AND upper(code)='ART' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD6' AND upper(code)='ART' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD7' AND upper(code)='ART' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD8' AND upper(code)='ART' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM1' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM2' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM3' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM4' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM1' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM2' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM3' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM4' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM1' AND upper(code)='MAT' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM2' AND upper(code)='MAT' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM3' AND upper(code)='MAT' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM4' AND upper(code)='MAT' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM1' AND upper(code)='BIO' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM2' AND upper(code)='BIO' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM3' AND upper(code)='BIO' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM4' AND upper(code)='BIO' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM1' AND upper(code)='CHE' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM2' AND upper(code)='CHE' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM3' AND upper(code)='CHE' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM4' AND upper(code)='CHE' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM1' AND upper(code)='PHY' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM2' AND upper(code)='PHY' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM3' AND upper(code)='PHY' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM4' AND upper(code)='PHY' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM1' AND upper(code)='GEO' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM2' AND upper(code)='GEO' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM3' AND upper(code)='GEO' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM4' AND upper(code)='GEO' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM1' AND upper(code)='HIS' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM2' AND upper(code)='HIS' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM3' AND upper(code)='HIS' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM4' AND upper(code)='HIS' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM1' AND upper(code)='CRE' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM2' AND upper(code)='CRE' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM3' AND upper(code)='CRE' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM4' AND upper(code)='CRE' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM1' AND upper(code)='IRE' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM2' AND upper(code)='IRE' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM3' AND upper(code)='IRE' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM4' AND upper(code)='IRE' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM1' AND upper(code)='BUS' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM2' AND upper(code)='BUS' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM3' AND upper(code)='BUS' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM4' AND upper(code)='BUS' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM1' AND upper(code)='AGR' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM2' AND upper(code)='AGR' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM3' AND upper(code)='AGR' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM4' AND upper(code)='AGR' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM1' AND upper(code)='ICT' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM2' AND upper(code)='ICT' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM3' AND upper(code)='ICT' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM4' AND upper(code)='ICT' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM1' AND upper(code)='HSC' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM2' AND upper(code)='HSC' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM3' AND upper(code)='HSC' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM4' AND upper(code)='HSC' THEN 0
 ELSE COALESCE(is_mandatory,0)
END,
is_active = CASE
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='PP1' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='PP2' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='PP1' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='PP2' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='PP1' AND upper(code)='MAT' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='PP2' AND upper(code)='MAT' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='PP1' AND upper(code)='ENV' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='PP2' AND upper(code)='ENV' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='PP1' AND upper(code)='CRE' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='PP2' AND upper(code)='CRE' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='PP1' AND upper(code)='ART' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='PP2' AND upper(code)='ART' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G1' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G2' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G3' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G1' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G2' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G3' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G1' AND upper(code)='MAT' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G2' AND upper(code)='MAT' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G3' AND upper(code)='MAT' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G1' AND upper(code)='ENV' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G2' AND upper(code)='ENV' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G3' AND upper(code)='ENV' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G1' AND upper(code)='CRE' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G2' AND upper(code)='CRE' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G3' AND upper(code)='CRE' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G1' AND upper(code)='IND' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G2' AND upper(code)='IND' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G3' AND upper(code)='IND' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G1' AND upper(code)='ART' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G2' AND upper(code)='ART' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G3' AND upper(code)='ART' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G4' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G5' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G6' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G4' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G5' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G6' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G4' AND upper(code)='MAT' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G5' AND upper(code)='MAT' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G6' AND upper(code)='MAT' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G4' AND upper(code)='SCT' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G5' AND upper(code)='SCT' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G6' AND upper(code)='SCT' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G4' AND upper(code)='SST' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G5' AND upper(code)='SST' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G6' AND upper(code)='SST' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G4' AND upper(code)='AGR' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G5' AND upper(code)='AGR' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G6' AND upper(code)='AGR' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G4' AND upper(code)='CRE' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G5' AND upper(code)='CRE' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G6' AND upper(code)='CRE' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G4' AND upper(code)='ART' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G5' AND upper(code)='ART' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G6' AND upper(code)='ART' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G4' AND upper(code)='IND' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G5' AND upper(code)='IND' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G6' AND upper(code)='IND' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G7' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G8' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G9' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G7' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G8' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G9' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G7' AND upper(code)='MAT' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G8' AND upper(code)='MAT' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G9' AND upper(code)='MAT' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G7' AND upper(code)='INS' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G8' AND upper(code)='INS' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G9' AND upper(code)='INS' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G7' AND upper(code)='SST' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G8' AND upper(code)='SST' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G9' AND upper(code)='SST' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G7' AND upper(code)='PTE' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G8' AND upper(code)='PTE' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G9' AND upper(code)='PTE' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G7' AND upper(code)='AGR' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G8' AND upper(code)='AGR' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G9' AND upper(code)='AGR' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G7' AND upper(code)='CAS' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G8' AND upper(code)='CAS' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G9' AND upper(code)='CAS' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G7' AND upper(code)='CRE' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G8' AND upper(code)='CRE' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G9' AND upper(code)='CRE' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G7' AND upper(code)='LST' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G8' AND upper(code)='LST' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G9' AND upper(code)='LST' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G10' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G11' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G12' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G10' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G11' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G12' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G10' AND upper(code)='MAT' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G11' AND upper(code)='MAT' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G12' AND upper(code)='MAT' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G10' AND upper(code)='BIO' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G11' AND upper(code)='BIO' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G12' AND upper(code)='BIO' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G10' AND upper(code)='CHE' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G11' AND upper(code)='CHE' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G12' AND upper(code)='CHE' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G10' AND upper(code)='PHY' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G11' AND upper(code)='PHY' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G12' AND upper(code)='PHY' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G10' AND upper(code)='ICT' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G11' AND upper(code)='ICT' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G12' AND upper(code)='ICT' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G10' AND upper(code)='GEO' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G11' AND upper(code)='GEO' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G12' AND upper(code)='GEO' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G10' AND upper(code)='HIS' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G11' AND upper(code)='HIS' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G12' AND upper(code)='HIS' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G10' AND upper(code)='BUS' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G11' AND upper(code)='BUS' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G12' AND upper(code)='BUS' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G10' AND upper(code)='CRE' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G11' AND upper(code)='CRE' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G12' AND upper(code)='CRE' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G10' AND upper(code)='ART' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G11' AND upper(code)='ART' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G12' AND upper(code)='ART' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G10' AND upper(code)='MUS' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G11' AND upper(code)='MUS' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G12' AND upper(code)='MUS' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G10' AND upper(code)='SPT' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G11' AND upper(code)='SPT' THEN 0
 WHEN (lower(curriculum) LIKE '%cbe%' OR lower(curriculum) LIKE '%cbc%' OR lower(curriculum) LIKE '%competency%') AND upper(stage_code)='G12' AND upper(code)='SPT' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD1' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD2' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD3' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD4' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD5' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD6' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD7' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD8' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD1' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD2' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD3' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD4' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD5' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD6' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD7' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD8' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD1' AND upper(code)='MAT' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD2' AND upper(code)='MAT' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD3' AND upper(code)='MAT' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD4' AND upper(code)='MAT' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD5' AND upper(code)='MAT' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD6' AND upper(code)='MAT' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD7' AND upper(code)='MAT' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD8' AND upper(code)='MAT' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD1' AND upper(code)='SCI' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD2' AND upper(code)='SCI' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD3' AND upper(code)='SCI' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD4' AND upper(code)='SCI' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD5' AND upper(code)='SCI' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD6' AND upper(code)='SCI' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD7' AND upper(code)='SCI' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD8' AND upper(code)='SCI' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD1' AND upper(code)='SST' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD2' AND upper(code)='SST' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD3' AND upper(code)='SST' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD4' AND upper(code)='SST' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD5' AND upper(code)='SST' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD6' AND upper(code)='SST' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD7' AND upper(code)='SST' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD8' AND upper(code)='SST' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD1' AND upper(code)='CRE' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD2' AND upper(code)='CRE' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD3' AND upper(code)='CRE' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD4' AND upper(code)='CRE' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD5' AND upper(code)='CRE' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD6' AND upper(code)='CRE' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD7' AND upper(code)='CRE' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD8' AND upper(code)='CRE' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD1' AND upper(code)='AGR' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD2' AND upper(code)='AGR' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD3' AND upper(code)='AGR' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD4' AND upper(code)='AGR' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD5' AND upper(code)='AGR' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD6' AND upper(code)='AGR' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD7' AND upper(code)='AGR' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD8' AND upper(code)='AGR' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD1' AND upper(code)='ART' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD2' AND upper(code)='ART' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD3' AND upper(code)='ART' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD4' AND upper(code)='ART' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD5' AND upper(code)='ART' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD6' AND upper(code)='ART' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD7' AND upper(code)='ART' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='STD8' AND upper(code)='ART' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM1' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM2' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM3' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM4' AND upper(code)='ENG' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM1' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM2' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM3' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM4' AND upper(code)='KIS' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM1' AND upper(code)='MAT' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM2' AND upper(code)='MAT' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM3' AND upper(code)='MAT' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM4' AND upper(code)='MAT' THEN 1
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM1' AND upper(code)='BIO' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM2' AND upper(code)='BIO' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM3' AND upper(code)='BIO' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM4' AND upper(code)='BIO' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM1' AND upper(code)='CHE' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM2' AND upper(code)='CHE' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM3' AND upper(code)='CHE' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM4' AND upper(code)='CHE' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM1' AND upper(code)='PHY' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM2' AND upper(code)='PHY' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM3' AND upper(code)='PHY' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM4' AND upper(code)='PHY' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM1' AND upper(code)='GEO' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM2' AND upper(code)='GEO' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM3' AND upper(code)='GEO' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM4' AND upper(code)='GEO' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM1' AND upper(code)='HIS' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM2' AND upper(code)='HIS' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM3' AND upper(code)='HIS' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM4' AND upper(code)='HIS' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM1' AND upper(code)='CRE' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM2' AND upper(code)='CRE' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM3' AND upper(code)='CRE' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM4' AND upper(code)='CRE' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM1' AND upper(code)='IRE' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM2' AND upper(code)='IRE' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM3' AND upper(code)='IRE' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM4' AND upper(code)='IRE' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM1' AND upper(code)='BUS' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM2' AND upper(code)='BUS' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM3' AND upper(code)='BUS' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM4' AND upper(code)='BUS' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM1' AND upper(code)='AGR' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM2' AND upper(code)='AGR' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM3' AND upper(code)='AGR' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM4' AND upper(code)='AGR' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM1' AND upper(code)='ICT' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM2' AND upper(code)='ICT' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM3' AND upper(code)='ICT' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM4' AND upper(code)='ICT' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM1' AND upper(code)='HSC' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM2' AND upper(code)='HSC' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM3' AND upper(code)='HSC' THEN 0
 WHEN (lower(curriculum) LIKE '%8-4-4%' OR lower(curriculum) LIKE '%844%') AND upper(stage_code)='FORM4' AND upper(code)='HSC' THEN 0
 ELSE COALESCE(is_active,1)
END
WHERE source_template='navstar-standard-catalogue';
