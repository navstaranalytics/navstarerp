import { getAuthenticatedSession } from "./auth.js";
const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
const limited=user=>{const roles=(user.role_keys||[user.role_key]).map(r=>String(r||"").toLowerCase());return !user.is_super_admin&&!roles.some(r=>["school_admin","school_administrator","school_owner","principal","headteacher","deputy_principal","director_of_studies","deputy_director_of_studies","super_admin"].includes(r))&&roles.some(r=>["teacher","class_teacher","subject_teacher","senior_teacher","hod","head_of_department"].includes(r))};
export async function onRequestGet({request,env}){
 if(!env.DB)return json({ok:false,error:"Database unavailable."},503);
 const user=await getAuthenticatedSession(request,env);if(!user)return json({ok:false,error:"Sign in to continue."},401);
 if(!user.is_super_admin&&!user.permissions?.includes("assessments.manage")&&!user.permissions?.includes("assessments.view"))return json({ok:false,error:"You do not have permission to access marking allocations."},403);
 const schoolId=user.is_super_admin?new URL(request.url).searchParams.get("schoolId"):user.school_id;
 if(!schoolId||(!user.is_super_admin&&schoolId!==user.school_id))return json({ok:false,error:"School context is required."},400);
 try{
  const teacher=limited(user);
  const staff=teacher?await env.DB.prepare("SELECT id FROM staff_profiles WHERE school_id=? AND user_id=? AND employment_status='active'").bind(schoolId,user.id).first():null;
  if(teacher&&!staff)return json({ok:false,error:"Your active teacher profile was not found."},403);
  const query="SELECT ta.academic_year_id,ta.term_id,ta.grade_level_id,ta.stream_id,ta.learning_area_id,ta.pathway FROM teacher_allocations ta "+(teacher?"WHERE ta.school_id=? AND ta.staff_id=?":"WHERE ta.school_id=?")+" ORDER BY ta.grade_level_id,ta.stream_id,ta.learning_area_id";
  const result=teacher?await env.DB.prepare(query).bind(schoolId,staff.id).all():await env.DB.prepare(query).bind(schoolId).all();
  return json({ok:true,allocations:result.results||[]});
 }catch(error){console.error("Teacher marking scope",error);return json({ok:false,error:"Marking allocations could not be loaded."},500)}
}