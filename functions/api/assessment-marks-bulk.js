import { getAuthenticatedSession } from "./auth.js";
const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
const teacherLimited=user=>{const roles=(user.role_keys||[user.role_key]).map(r=>String(r||"").toLowerCase());const leadership=["admin","school_admin","school_administrator","school_owner","principal","headteacher","deputy_headteacher","deputy_principal","director_of_studies","deputy_director_of_studies","super_admin"];return !user.is_super_admin&&!roles.some(r=>leadership.includes(r))};
async function eligible(db,schoolId,assessment,learnerId,streamId){
 const row=await db.prepare("SELECT le.id,l.pathway FROM learner_enrollments le JOIN learners l ON l.id=le.learner_id AND l.school_id=le.school_id WHERE le.school_id=? AND le.learner_id=? AND le.academic_year_id=? AND le.grade_level_id=? AND (? IS NULL OR le.stream_id=?) AND le.status='active' AND (? IS NULL OR l.pathway=?) LIMIT 1").bind(schoolId,learnerId,assessment.academic_year_id,assessment.grade_level_id,streamId||null,streamId||null,assessment.pathway||null,assessment.pathway||null).first();
 if(!row)return "Learner is not actively enrolled in the selected class and stream.";
 const area=await db.prepare("SELECT is_mandatory,subject_type FROM learning_areas WHERE id=? AND school_id=?").bind(assessment.learning_area_id,schoolId).first();
 const selection=await db.prepare("SELECT status FROM learner_learning_areas WHERE school_id=? AND enrollment_id=? AND learner_id=? AND learning_area_id=? LIMIT 1").bind(schoolId,row.id,learnerId,assessment.learning_area_id).first();
 if(!selection||!["active","completed"].includes(String(selection.status||"").toLowerCase())){
  if(Number(area?.is_mandatory)!==1&&String(area?.subject_type||"").toLowerCase()!=="mandatory")return "Learner is not registered for this learning area.";
 }
 return null;
}
export async function onRequestPost({request,env}){
 if(!env.DB)return json({ok:false,error:"Database unavailable."},503);
 const user=await getAuthenticatedSession(request,env);if(!user)return json({ok:false,error:"Sign in to continue."},401);
 if(!user.is_super_admin&&!user.permissions?.includes("assessments.manage"))return json({ok:false,error:"You do not have permission to enter assessment marks."},403);
 let body;try{body=await request.json()}catch{return json({ok:false,error:"Invalid marks upload."},400)}
 const schoolId=user.is_super_admin?String(body.school_id||""):user.school_id,assessmentId=String(body.assessment_id||""),streamId=String(body.stream_id||""),marks=Array.isArray(body.marks)?body.marks:[],requestedMax=body.max_score===undefined?null:Number(body.max_score);
 if(!schoolId||(!user.is_super_admin&&body.school_id&&body.school_id!==schoolId)||!assessmentId||!marks.length||marks.length>1500)return json({ok:false,error:"Select one examination and upload between 1 and 1,500 learner marks."},400);
 try{
  const assessment=await env.DB.prepare("SELECT a.*,g.stage_name,st.name AS stream_name,la.name AS learning_area_name FROM assessments a JOIN grade_levels g ON g.id=a.grade_level_id AND g.school_id=a.school_id LEFT JOIN streams st ON st.id=a.stream_id AND st.school_id=a.school_id JOIN learning_areas la ON la.id=a.learning_area_id AND la.school_id=a.school_id WHERE a.id=? AND a.school_id=?").bind(assessmentId,schoolId).first();
  if(!assessment)return json({ok:false,error:"The selected examination does not belong to this school."},404);
  if(requestedMax!==null&&(!Number.isInteger(requestedMax)||requestedMax<1||requestedMax>10000))return json({ok:false,error:"Marks out of must be a whole number between 1 and 10,000."},400);
  const effectiveMax=requestedMax??Number(assessment.max_score||100);assessment.max_score=effectiveMax;
  if(String(assessment.status||"").toLowerCase()!=="published")return json({ok:false,error:"This examination is not active for marks entry. Ask the Director of Studies or administrator to release it first."},403);
  const effectiveStream=streamId||assessment.stream_id||"";
  if(assessment.stream_id&&effectiveStream&&assessment.stream_id!==effectiveStream)return json({ok:false,error:"The selected stream does not match this examination register."},403);
  const deadline=String(assessment.mark_submission_deadline||"").slice(0,10),today=new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Nairobi",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
  const roles=user.role_keys||[user.role_key],canOverrideDeadline=!!user.is_super_admin||roles.some(r=>["admin","school_admin","school_administrator","school_owner","principal","headteacher","deputy_headteacher","director_of_studies","deputy_principal","deputy_director_of_studies"].includes(String(r||"").toLowerCase()));
  if(deadline&&today>deadline&&!canOverrideDeadline)return json({ok:false,error:"Marks submission deadline has passed. Submission declined. Request the School Administrator or Director of Studies to extend the deadline."},403);
  if(teacherLimited(user)){
   if(!effectiveStream)return json({ok:false,error:"Select one of your allocated streams before entering marks."},403);
   const staff=await env.DB.prepare("SELECT id FROM staff_profiles WHERE user_id=? AND school_id=? AND employment_status='active'").bind(user.id,schoolId).first();
   if(!staff)return json({ok:false,error:"Your active teacher profile was not found."},403);
   const subjectCombination=await env.DB.prepare("SELECT 1 FROM staff_learning_areas sla JOIN learning_areas la ON la.school_id=sla.school_id AND la.curriculum=sla.curriculum AND lower(COALESCE(NULLIF(la.catalogue_code,''),NULLIF(la.code,''),la.name))=lower(sla.learning_area_code) AND lower(la.name)=lower(sla.learning_area_name) WHERE sla.school_id=? AND sla.staff_id=? AND sla.status='active' AND la.id=? AND (COALESCE(sla.stage_code,'')='' OR sla.stage_code=la.stage_code) LIMIT 1").bind(schoolId,staff.id,assessment.learning_area_id).first();
   if(!subjectCombination)return json({ok:false,error:"This learning area is not included in your approved teacher profile. Ask the School Administrator to update your teaching combination."},403);
   const allocation=await env.DB.prepare("SELECT 1 FROM teacher_allocations WHERE school_id=? AND staff_id=? AND academic_year_id=? AND (term_id IS NULL OR term_id IS ?) AND grade_level_id=? AND (stream_id IS NULL OR stream_id=?) AND learning_area_id=? AND (pathway IS NULL OR pathway IS ?) LIMIT 1").bind(schoolId,staff.id,assessment.academic_year_id,assessment.term_id||null,assessment.grade_level_id,effectiveStream,assessment.learning_area_id,assessment.pathway||null).first();
   if(!allocation)return json({ok:false,error:"This examination is outside your allocated learning area and stream."},403);
  }
  const seen=new Set(),statements=[],problems=[],validMarks=[];
  const learnerIds=[...new Set(marks.map(m=>String(m?.learner_id||"").trim()).filter(Boolean))],enrollmentByLearner=new Map();
  for(let offset=0;offset<learnerIds.length;offset+=75){
   const chunk=learnerIds.slice(offset,offset+75);
   const result=await env.DB.prepare("SELECT le.id AS enrollment_id,le.learner_id,l.pathway FROM learner_enrollments le JOIN learners l ON l.id=le.learner_id AND l.school_id=le.school_id WHERE le.school_id=? AND le.learner_id IN ("+chunk.map(()=>"?").join(",")+") AND le.academic_year_id=? AND le.grade_level_id=? AND (?='' OR le.stream_id=?) AND le.status='active' AND (?='' OR l.pathway=?)").bind(schoolId,...chunk,assessment.academic_year_id,assessment.grade_level_id,effectiveStream,effectiveStream,assessment.pathway||"",assessment.pathway||"").all();
   for(const row of result.results||[])enrollmentByLearner.set(String(row.learner_id),row);
  }
  const enrollmentIds=[...new Set([...enrollmentByLearner.values()].map(row=>String(row.enrollment_id)))],selectionByLearner=new Map();
  for(let offset=0;offset<enrollmentIds.length;offset+=75){
   const chunk=enrollmentIds.slice(offset,offset+75);
   const selectionRows=await env.DB.prepare("SELECT enrollment_id,learner_id,status FROM learner_learning_areas WHERE school_id=? AND learning_area_id=? AND enrollment_id IN ("+chunk.map(()=>"?").join(",")+")").bind(schoolId,assessment.learning_area_id,...chunk).all();
   for(const row of selectionRows.results||[])if(["active","completed"].includes(String(row.status||"").toLowerCase()))selectionByLearner.set(String(row.learner_id),row);
  }
  const areaEligibility=await env.DB.prepare("SELECT is_mandatory,subject_type FROM learning_areas WHERE id=? AND school_id=?").bind(assessment.learning_area_id,schoolId).first();
  for(let index=0;index<marks.length;index++){
   const mark=marks[index],rowNumber=index+2,learnerId=String(mark.learner_id||"").trim();
   const reject=error=>problems.push({row:rowNumber,learner_id:learnerId||null,error});
   if(!learnerId){reject("Learner ID is missing.");continue}
   if(seen.has(learnerId)){reject("Duplicate learner row in this upload; only the first valid row is considered.");continue}
   const score=mark.score===null||mark.score===undefined||String(mark.score).trim()===""?null:Number(mark.score),flag=String(mark.grade||mark.mark_flag||"").trim().toUpperCase(),feedback=String(mark.feedback||"").trim().slice(0,1000);
   if(score!==null&&(!Number.isFinite(score)||score<0||score>effectiveMax||!Number.isInteger(score))){reject("Mark must be a whole number from 0 to "+effectiveMax+".");continue}
   if(score===null&&!("X Y".split(" ").includes(flag))){reject("Enter a numeric mark or X (Absent) / Y (Yet to be assessed).");continue}
   const enrollment=enrollmentByLearner.get(learnerId);
   if(!enrollment){reject("Learner is not actively enrolled in the selected class and stream.");continue}
   if(!selectionByLearner.has(learnerId)&&Number(areaEligibility?.is_mandatory)!==1&&String(areaEligibility?.subject_type||"").toLowerCase()!=="mandatory"){reject("Learner is not registered for this learning area.");continue}
   seen.add(learnerId);
   validMarks.push({learner_id:learnerId,score,grade:score===null?flag:null,feedback});
   statements.push(env.DB.prepare("INSERT INTO assessment_results(id,school_id,assessment_id,learner_id,score,grade,feedback,status,entered_by,updated_at) VALUES(?,?,?,?,?,?,?,'submitted',?,strftime('%Y-%m-%dT%H:%M:%fZ','now')) ON CONFLICT(assessment_id,learner_id) DO UPDATE SET score=excluded.score,grade=excluded.grade,feedback=excluded.feedback,status='submitted',entered_by=excluded.entered_by,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')").bind(crypto.randomUUID(),schoolId,assessmentId,learnerId,score,score===null?flag:null,feedback,user.id));
  }
  if(!validMarks.length)return json({ok:false,saved:0,failed:problems.length,problems,error:"No marks were safe to save. Correct the rejected rows and upload again."},422);
  statements.unshift(env.DB.prepare("UPDATE assessments SET max_score=? WHERE id=? AND school_id=?").bind(effectiveMax,assessmentId,schoolId));
  for(let offset=0;offset<statements.length;offset+=500)await env.DB.batch(statements.slice(offset,offset+500));
  let verified=0;
  for(let offset=0;offset<validMarks.length;offset+=75){
   const chunk=validMarks.slice(offset,offset+75),saved=await env.DB.prepare("SELECT COUNT(*) AS total FROM assessment_results WHERE school_id=? AND assessment_id=? AND learner_id IN ("+chunk.map(()=>"?").join(",")+")").bind(schoolId,assessmentId,...chunk.map(x=>x.learner_id)).first();
   verified+=Number(saved?.total||0);
  }
  if(verified!==validMarks.length)throw new Error("Not all accepted marks were verified after saving.");
  try{await env.DB.prepare("INSERT INTO audit_logs(id,actor_user_id,school_id,action,resource_type,resource_id,outcome,details_json) VALUES(?,?,?,?,?,?,'success',?)").bind(crypto.randomUUID(),user.id,schoolId,"assessment.marks.bulk_saved","assessment",assessmentId,JSON.stringify({count:validMarks.length,rejected:problems.length,grade_level_id:assessment.grade_level_id,stream_id:assessment.stream_id,learning_area_id:assessment.learning_area_id})).run()}catch(error){console.warn("Bulk mark audit failed",String(error?.message||error))}
  return json({ok:true,saved:validMarks.length,failed:problems.length,problems,message:validMarks.length+" learner mark(s) saved and verified for "+assessment.stage_name+" · "+assessment.stream_name+" · "+assessment.learning_area_name+"."+(problems.length?" "+problems.length+" row(s) were held back for correction.":"")});
 }catch(error){console.error("NAVSTAR bulk assessment marks",error);return json({ok:false,error:String(error?.message||"Marks could not be uploaded and verified.")},500)}
}
