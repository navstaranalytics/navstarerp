import { getAuthenticatedSession } from "./auth.js";
const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
const ROLES=new Set(["school_admin","school_owner","principal","deputy_principal","director_of_studies","deputy_director_of_studies","super_admin"]);
function authorised(user){const roles=user.role_keys||[user.role_key];return !!user.is_super_admin||(roles.some(role=>ROLES.has(String(role||"").toLowerCase()))&&user.permissions?.includes("academics.manage"))}
export async function onRequestGet({request,env}){
 if(!env.DB)return json({ok:false,error:"Database unavailable."},503);
 const user=await getAuthenticatedSession(request,env);if(!user)return json({ok:false,error:"Sign in to continue."},401);
 if(!authorised(user))return json({ok:false,error:"Only an authorised school administrator or academic leader can review submitted marks."},403);
 const schoolId=user.is_super_admin?new URL(request.url).searchParams.get("schoolId"):user.school_id;
 if(!schoolId||(!user.is_super_admin&&schoolId!==user.school_id))return json({ok:false,error:"School context is required."},400);
 try{
  const rows=await env.DB.prepare("SELECT ar.id,ar.assessment_id,ar.learner_id,ar.score,ar.grade,ar.feedback,ar.status,ar.created_at,a.title AS assessment_title,a.assessment_type,a.max_score,a.academic_year_id,a.term_id,g.stage_name AS class_name,la.name AS learning_area,COALESCE(l.admission_number,'') AS admission_number,trim(COALESCE(l.first_name,'')||' '||COALESCE(l.middle_name,'')||' '||COALESCE(l.last_name,'')) AS learner_name FROM assessment_results ar JOIN assessments a ON a.id=ar.assessment_id AND a.school_id=ar.school_id JOIN learners l ON l.id=ar.learner_id AND l.school_id=ar.school_id LEFT JOIN grade_levels g ON g.id=a.grade_level_id AND g.school_id=a.school_id LEFT JOIN learning_areas la ON la.id=a.learning_area_id AND la.school_id=a.school_id WHERE ar.school_id=? AND lower(COALESCE(ar.status,'submitted')) IN ('submitted','pending') ORDER BY a.academic_year_id DESC,a.term_id,a.title,learner_name LIMIT 2000").bind(schoolId).all();
  return json({ok:true,records:rows.results||[]});
 }catch(error){console.error("Submitted assessment marks read",error);return json({ok:false,error:"Submitted marks could not be loaded."},500)}
}
export async function onRequestPost({request,env}){
 if(!env.DB)return json({ok:false,error:"Database unavailable."},503);
 const user=await getAuthenticatedSession(request,env);if(!user)return json({ok:false,error:"Sign in to continue."},401);
 if(!authorised(user))return json({ok:false,error:"Only an authorised school administrator or academic leader can approve submitted marks."},403);
 let body;try{body=await request.json()}catch{return json({ok:false,error:"Invalid approval request."},400)}
 const schoolId=user.is_super_admin?String(body.school_id||""):user.school_id;
 const ids=[...new Set((Array.isArray(body.result_ids)?body.result_ids:[]).map(x=>String(x||"").trim()).filter(Boolean))];
 if(!schoolId||(!user.is_super_admin&&body.school_id&&body.school_id!==schoolId)||!ids.length||ids.length>1000)return json({ok:false,error:"Select between 1 and 1,000 submitted marks."},400);
 try{
  // Keep every D1 statement comfortably below SQLite's bound-parameter limit.
  const chunks=[];for(let offset=0;offset<ids.length;offset+=75)chunks.push(ids.slice(offset,offset+75));
  const existing=[];
  for(const chunk of chunks){
   const rows=await env.DB.prepare("SELECT id,status FROM assessment_results WHERE school_id=? AND id IN ("+chunk.map(()=>"?").join(",")+")").bind(schoolId,...chunk).all();
   existing.push(...(rows.results||[]));
  }
  if(existing.length!==ids.length)return json({ok:false,error:"Some selected marks were not found in this school. Refresh the approval list and try again."},404);
  if(existing.some(r=>!["submitted","pending"].includes(String(r.status||"submitted").toLowerCase())))return json({ok:false,error:"One or more selected marks are no longer awaiting approval. Refresh the list and select pending marks only."},409);
  for(const chunk of chunks){
   await env.DB.batch(chunk.map(id=>env.DB.prepare("UPDATE assessment_results SET status='approved' WHERE id=? AND school_id=? AND lower(COALESCE(status,'submitted')) IN ('submitted','pending')").bind(id,schoolId)));
  }
  const verified=[];
  for(const chunk of chunks){
   const rows=await env.DB.prepare("SELECT id,status FROM assessment_results WHERE school_id=? AND id IN ("+chunk.map(()=>"?").join(",")+") AND lower(status)='approved'").bind(schoolId,...chunk).all();
   verified.push(...(rows.results||[]));
  }
  if(verified.length!==ids.length)throw new Error("Approval verification failed: expected "+ids.length+" records, verified "+verified.length+".");
  for(const id of ids){try{await env.DB.prepare("INSERT INTO audit_logs(id,actor_user_id,school_id,action,resource_type,resource_id,outcome,details_json) VALUES(?,?,?,?,?,?,'success',?)").bind(crypto.randomUUID(),user.id,schoolId,"assessment.mark.approved","assessment_result",id,"{}").run()}catch(e){console.warn("Mark approval audit failed",String(e?.message||e))}}
  return json({ok:true,approved:ids.length,records:verified,message:ids.length+" submitted mark(s) approved and verified."});
 }catch(error){console.error("Submitted assessment marks approval",error);return json({ok:false,error:"Marks could not be approved and verified."},500)}
}
