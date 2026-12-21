import {getAuthenticatedSession} from "./auth.js";
const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
export async function onRequestPost({request,env}){
 if(!env.DB)return json({ok:false,error:"Database connection is unavailable."},503);
 const user=await getAuthenticatedSession(request,env);
 if(!user)return json({ok:false,error:"An active sign-in is required."},401);
 const roles=Array.isArray(user.role_keys)?user.role_keys:[];
 const permissions=Array.isArray(user.permissions)?user.permissions:[];
 if(!user.is_super_admin&&!roles.includes("school_admin")&&!permissions.includes("learners.manage"))return json({ok:false,error:"Your role cannot transfer learners between streams."},403);
 let body;try{body=await request.json()}catch{return json({ok:false,error:"Invalid learner stream-transfer request."},400)}
 const schoolId=user.is_super_admin?String(body.school_id||""):user.school_id;
 const enrollmentId=String(body.enrollment_id||"");
 const targetStreamId=String(body.target_stream_id||"");
 const reason=String(body.reason||"Stream change requested by school administrator").trim().slice(0,240);
 if(!schoolId||!enrollmentId||!targetStreamId)return json({ok:false,error:"Choose a learner and destination stream."},400);
 if(!user.is_super_admin&&body.school_id&&body.school_id!==schoolId)return json({ok:false,error:"You cannot transfer learners in another school."},403);
 try{
  const current=await env.DB.prepare("SELECT le.id,le.learner_id,le.academic_year_id,le.grade_level_id,le.stream_id,le.status,l.first_name,l.middle_name,l.last_name,l.admission_number FROM learner_enrollments le JOIN learners l ON l.id=le.learner_id AND l.school_id=le.school_id WHERE le.id=? AND le.school_id=?").bind(enrollmentId,schoolId).first();
  if(!current||current.status!=="active")return json({ok:false,error:"The learner does not have an active enrolment in this school."},404);
  if(!current.stream_id)return json({ok:false,error:"This learner is not currently assigned to a stream."},409);
  if(current.stream_id===targetStreamId)return json({ok:false,error:"Choose a different destination stream."},400);
  const [source,target]=await Promise.all([
   env.DB.prepare("SELECT id,name,status,grade_level_id,capacity FROM streams WHERE id=? AND school_id=?").bind(current.stream_id,schoolId).first(),
   env.DB.prepare("SELECT id,name,status,grade_level_id FROM streams WHERE id=? AND school_id=?").bind(targetStreamId,schoolId).first()
  ]);
  if(!source)return json({ok:false,error:"The learner's current stream could not be found."},404);
  if(!target||target.status!=="active")return json({ok:false,error:"Choose an active destination stream."},400);
  if(target.grade_level_id!==current.grade_level_id)return json({ok:false,error:"Learners can only be transferred to another stream in the same class. Use the class progression workflow to change grade."},400);
  const targetCount=Number((await env.DB.prepare("SELECT COUNT(*) AS total FROM learner_enrollments WHERE school_id=? AND stream_id=? AND status='active' AND academic_year_id=? AND id<>?").bind(schoolId,target.id,current.academic_year_id,current.id).first())?.total||0);
  if(Number(target.capacity||0)>0&&targetCount>=Number(target.capacity))return json({ok:false,error:"The destination stream has reached its configured learner capacity."},409);
  const duplicate=await env.DB.prepare("SELECT id FROM learner_enrollments WHERE school_id=? AND learner_id=? AND academic_year_id=? AND status='active' AND id<>? LIMIT 1").bind(schoolId,current.learner_id,current.academic_year_id,current.id).first();
  if(duplicate)return json({ok:false,error:"Another active enrolment exists for this learner and academic year. Review the learner's enrolment before transferring."},409);
  const transferId=crypto.randomUUID();
  const detail=JSON.stringify({type:"stream_transfer",from_stream_id:source.id,from_stream:source.name,to_stream_id:target.id,to_stream:target.name,academic_year_id:current.academic_year_id,reason});
  await env.DB.batch([
   env.DB.prepare("UPDATE learner_enrollments SET stream_id=? WHERE id=? AND school_id=? AND status='active' AND stream_id=?").bind(target.id,current.id,schoolId,source.id),
   env.DB.prepare("INSERT INTO learner_transfers(id,school_id,learner_id,from_enrollment_id,to_enrollment_id,reason,transferred_by) VALUES(?,?,?,?,?,?,?)").bind(transferId,schoolId,current.learner_id,current.id,current.id,detail,user.id),
   env.DB.prepare("INSERT INTO audit_logs(id,actor_user_id,school_id,action,resource_type,resource_id,outcome,details_json) VALUES(?,?,?,?,? ,?,'success',?)").bind(crypto.randomUUID(),user.id,schoolId,"learner.stream_transferred","learner_enrollments",current.id,detail)
  ]);
  const verified=await env.DB.prepare("SELECT stream_id FROM learner_enrollments WHERE id=? AND school_id=? AND status='active'").bind(current.id,schoolId).first();
  if(verified?.stream_id!==target.id)throw new Error("The destination stream was not saved.");
  return json({ok:true,transfer_id:transferId,record:{enrollment_id:current.id,learner_id:current.learner_id,from_stream:source.name,to_stream:target.name},message:(current.first_name+" "+(current.last_name||"")).trim()+" transferred from "+source.name+" to "+target.name+". Marks, attendance and previous academic records remain intact."},201);
 }catch(error){
  console.error("NAVSTAR learner stream transfer",error);
  return json({ok:false,error:"The learner could not be transferred. Refresh the class register and try again."},500);
 }
}
