import { getAuthenticatedSession } from "./auth.js";
const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
const leaders=new Set(["admin","school_admin","school_administrator","school_owner","principal","headteacher","deputy_headteacher","deputy_principal","director_of_studies","deputy_director_of_studies","super_admin"]);
export async function onRequestPost({request,env}){
 if(!env.DB)return json({ok:false,error:"Database unavailable."},503);
 const user=await getAuthenticatedSession(request,env);if(!user)return json({ok:false,error:"Sign in to continue."},401);
 const roles=(user.role_keys||[user.role_key]).map(x=>String(x||"").toLowerCase());
 if(!user.is_super_admin&&!roles.some(x=>leaders.has(x)))return json({ok:false,error:"Only school leadership can delete a saved learner mark."},403);
 let body;try{body=await request.json()}catch{return json({ok:false,error:"Invalid delete request."},400)}
 const schoolId=user.is_super_admin?String(body.school_id||""):user.school_id,id=String(body.result_id||"");
 if(!schoolId||(!user.is_super_admin&&body.school_id&&body.school_id!==schoolId)||!id)return json({ok:false,error:"A valid saved mark is required."},400);
 try{const result=await env.DB.prepare("DELETE FROM assessment_results WHERE id=? AND school_id=?").bind(id,schoolId).run();if(!result.meta?.changes)return json({ok:false,error:"The saved mark was not found in this school."},404);try{await env.DB.prepare("INSERT INTO audit_logs(id,actor_user_id,school_id,action,resource_type,resource_id,outcome,details_json) VALUES(?,?,?,?,?,?,'success',?)").bind(crypto.randomUUID(),user.id,schoolId,"assessment.mark.deleted","assessment_result",id,JSON.stringify({result_id:id})).run()}catch{}return json({ok:true,message:"Saved learner mark deleted successfully."})}catch(error){console.error("Delete assessment mark",error);return json({ok:false,error:"The saved learner mark could not be deleted."},500)}
}