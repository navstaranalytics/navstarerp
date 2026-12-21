import { getAuthenticatedSession } from "./auth.js";
const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
const id=()=>crypto.randomUUID();
const APPROVER_ROLES=new Set(["school_admin","school_owner","principal","deputy_principal","director_of_studies","deputy_director_of_studies","super_admin"]);
function canApprove(actor){const roles=actor.role_keys||[actor.role_key];return !!actor.is_super_admin||roles.some(role=>APPROVER_ROLES.has(String(role||"").toLowerCase()))}
export async function onRequestPost({request,env}){
 if(!env.DB)return json({ok:false,error:"Database unavailable."},503);
 const actor=await getAuthenticatedSession(request,env);
 if(!actor)return json({ok:false,error:"Sign in to continue."},401);
 if(!canApprove(actor)||(!actor.is_super_admin&&!actor.permissions.includes("academics.manage")))return json({ok:false,error:"Only a School Admin, Principal, Deputy Principal, Director of Studies, Deputy Director of Studies or Super Admin can approve collected results."},403);
 let body;try{body=await request.json()}catch{return json({ok:false,error:"Invalid approval request."},400)}
 const schoolId=actor.is_super_admin?String(body.school_id||""):actor.school_id;
 const ids=[...new Set((Array.isArray(body.report_card_ids)?body.report_card_ids:[]).map(x=>String(x||"").trim()).filter(Boolean))];
 if(!schoolId||(!actor.is_super_admin&&body.school_id&&body.school_id!==schoolId)||!ids.length||ids.length>500)return json({ok:false,error:"Select between 1 and 500 report cards from this school."},400);
 try{
  const rows=await env.DB.prepare("SELECT id,learner_id,report_data_json,status FROM report_cards WHERE school_id=? AND id IN ("+ids.map(()=>"?").join(",")+")").bind(schoolId,...ids).all();
  const records=rows.results||[];
  if(records.length!==ids.length)return json({ok:false,error:"One or more report cards were not found in this school."},404);
  for(const row of records){
   if(String(row.status||"draft")!=="draft")return json({ok:false,error:"Only draft report cards can be approved. Already approved or published reports were left unchanged."},409);
   let report;try{report=JSON.parse(row.report_data_json||"{}")}catch{return json({ok:false,error:"A report card contains invalid data."},409)}
   if(!report.learner?.id||!Array.isArray(report.learningAreas)||report.learningAreas.length===0)return json({ok:false,error:"Every report must contain learner details and registered learning areas before approval."},409);
   const learner=await env.DB.prepare("SELECT id FROM learners WHERE id=? AND school_id=? AND status='active'").bind(row.learner_id,schoolId).first();
   if(!learner)return json({ok:false,error:"A selected report belongs to a learner who is no longer active in this school."},409);
  }
  await env.DB.batch(records.map(row=>env.DB.prepare("UPDATE report_cards SET status='approved',updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=? AND school_id=? AND status='draft'").bind(row.id,schoolId)));
  const verify=await env.DB.prepare("SELECT id,status FROM report_cards WHERE school_id=? AND id IN ("+ids.map(()=>"?").join(",")+") AND status='approved'").bind(schoolId,...ids).all();
  if((verify.results||[]).length!==ids.length)throw new Error("Approval read-back verification failed.");
  for(const row of records){try{await env.DB.prepare("INSERT INTO audit_logs(id,actor_user_id,school_id,action,resource_type,resource_id,outcome,details_json) VALUES(?,?,?,?,?,?,'success',?)").bind(id(),actor.id,schoolId,"report_card.approved","report_card",row.id,"{}").run()}catch(error){console.warn("Report approval audit entry failed",String(error?.message||error))}}
  return json({ok:true,approved:ids.length,records:verify.results||[],message:ids.length+" report card(s) approved. They are now ready for publication."});
 }catch(error){console.error("NAVSTAR report-card approval",error);return json({ok:false,error:"Results could not be approved and verified. Refresh the report list before retrying."},500)}
}
