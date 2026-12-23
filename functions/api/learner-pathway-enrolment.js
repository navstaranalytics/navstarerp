import {getAuthenticatedSession} from "./auth.js";

const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
const normalize=value=>String(value||"").toLowerCase().replace(/&/g,"and").replace(/[^a-z0-9]+/g," ").trim();
const parsePathways=value=>{
 if(!value)return [];
 let parsed=value;
 if(typeof value==="string"){try{parsed=JSON.parse(value)}catch{parsed=value}}
 const list=Array.isArray(parsed)?parsed:[parsed];
 return list.map(normalize).filter(Boolean);
};
const allowedFor=(area,pathway)=>{
 const paths=parsePathways(area.pathway);
 return !paths.length||paths.includes("all")||paths.includes("all pathways")||paths.includes(normalize(pathway));
};
const seniorCbe=grade=>{
 const curriculum=String(grade?.curriculum||"").toLowerCase();
 return (curriculum.includes("cbe")||curriculum.includes("cbc")||curriculum.includes("competency"))&&
  (/senior|secondary/i.test(String(grade?.school_level||""))||/^G1[0-2]$/i.test(String(grade?.stage_code||"")));
};
const getContext=async(request,env,write=false)=>{
 if(!env.DB)return {error:json({ok:false,error:"The school database is unavailable."},503)};
 const user=await getAuthenticatedSession(request,env);
 if(!user?.school_id)return {error:json({ok:false,error:"School sign-in is required."},401)};
 const permissions=user.permissions||[];
 const permitted=user.is_super_admin||permissions.includes("*")||
  (write?(permissions.includes("learners.manage")||permissions.includes("academics.manage")||permissions.includes("learner.learning.areas.manage")):
   (permissions.includes("learners.view")||permissions.includes("learners.manage")||permissions.includes("academics.manage")));
 if(!permitted)return {error:json({ok:false,error:"You do not have permission to manage this learner's Senior School pathway."},403)};
 return {user,schoolId:user.school_id};
};
async function loadContext(env,schoolId,learnerId){
 const learner=await env.DB.prepare("SELECT id,admission_number,first_name,middle_name,last_name,pathway FROM learners WHERE id=? AND school_id=?").bind(learnerId,schoolId).first();
 if(!learner)return {error:"The learner was not found in this school."};
 const enrollment=await env.DB.prepare("SELECT le.id,le.academic_year_id,le.grade_level_id,le.stream_id,le.status,le.enrolled_at,g.curriculum,g.stage_code,g.stage_name,g.school_level,s.pathway_mode,s.pathway,s.pathways_json FROM learner_enrollments le JOIN grade_levels g ON g.id=le.grade_level_id AND g.school_id=le.school_id LEFT JOIN streams s ON s.id=le.stream_id AND s.school_id=le.school_id WHERE le.school_id=? AND le.learner_id=? AND le.status='active' ORDER BY le.enrolled_at DESC LIMIT 1").bind(schoolId,learnerId).first();
 if(!enrollment)return {learner,eligible:false,message:"This learner has no active class enrolment. Enrol the learner in CBE Senior School first."};
 if(!seniorCbe(enrollment))return {learner,enrollment,eligible:false,message:"Pathway selection applies to CBE Senior School (Grades 10–12) only."};
 const areas=await env.DB.prepare("SELECT id,code,name,pathway,is_mandatory,subject_type FROM learning_areas WHERE school_id=? AND curriculum=? AND stage_code=? AND is_active=1 ORDER BY is_mandatory DESC,name").bind(schoolId,enrollment.curriculum,enrollment.stage_code).all();
 const assignments=await env.DB.prepare("SELECT learning_area_id FROM learner_learning_areas WHERE school_id=? AND enrollment_id=? AND learner_id=? AND status IN ('active','completed')").bind(schoolId,enrollment.id,learnerId).all();
 let raw=enrollment.pathways_json||enrollment.pathway||[];if(typeof raw==="string"&&raw.trim().startsWith("[")){try{raw=JSON.parse(raw)}catch{}}const allowed=Array.isArray(raw)?raw:(raw?[raw]:[]);return {learner,enrollment,eligible:true,availablePathways:enrollment.pathway_mode==="pathway"?allowed:["STEM","Social Sciences","Arts & Sports Science"],learningAreas:areas.results||[],selectedIds:(assignments.results||[]).map(x=>x.learning_area_id)};
}
export async function onRequestGet({request,env}){
 const auth=await getContext(request,env,false);if(auth.error)return auth.error;
 const learnerId=new URL(request.url).searchParams.get("learnerId")||"";
 if(!learnerId)return json({ok:false,error:"A learner ID is required."},400);
 try{
  const c=await loadContext(env,auth.schoolId,learnerId);if(c.error)return json({ok:false,error:c.error},404);
  if(!c.eligible)return json({ok:true,eligible:false,message:c.message,learner:c.learner,enrollment:c.enrollment||null,learning_areas:[],selected_learning_area_ids:[],available_pathways:[]});
  return json({ok:true,eligible:true,learner:c.learner,enrollment:c.enrollment,pathway:c.learner.pathway||"",learning_areas:c.learningAreas.map(a=>({...a,pathways:parsePathways(a.pathway)})),selected_learning_area_ids:c.selectedIds,available_pathways:c.availablePathways});
 }catch(error){console.error("Senior pathway lookup failed",error);return json({ok:false,error:"Senior School pathway details could not be loaded."},500)}
}
export async function onRequestPost({request,env}){
 const auth=await getContext(request,env,true);if(auth.error)return auth.error;
 let body;try{body=await request.json()}catch{return json({ok:false,error:"Invalid pathway update request."},400)}
 const learnerId=String(body.learner_id||"").trim(),pathway=String(body.pathway||"").trim(),submitted=Array.isArray(body.learning_area_ids)?body.learning_area_ids.map(String):[];
 if(!learnerId)return json({ok:false,error:"Select a learner."},400);
 if(!["STEM","Social Sciences","Arts & Sports Science"].includes(pathway))return json({ok:false,error:"Choose STEM, Social Sciences or Arts & Sports Science."},400);
 try{
  const c=await loadContext(env,auth.schoolId,learnerId);if(c.error)return json({ok:false,error:c.error},404);
  if(!c.eligible)return json({ok:false,error:c.message},400);
  if(c.availablePathways.length&&!c.availablePathways.includes(pathway))return json({ok:false,error:"Choose a pathway assigned to this stream."},400);
  const available=new Map(c.learningAreas.map(a=>[String(a.id),a]));
  const selected=new Set(submitted);
  for(const id of selected)if(!available.has(id))return json({ok:false,error:"One or more selected learning areas are not offered to this learner's class."},400);
  for(const area of c.learningAreas){
   if(Number(area.is_mandatory)===1&&allowedFor(area,pathway))selected.add(String(area.id));
   if(selected.has(String(area.id))&&!allowedFor(area,pathway))return json({ok:false,error:"The learning area '"+area.name+"' is not assigned to the selected pathway."},400);
  }
  const statements=[
   env.DB.prepare("UPDATE learners SET pathway=? WHERE id=? AND school_id=?").bind(pathway,learnerId,auth.schoolId),
   env.DB.prepare("UPDATE learner_learning_areas SET status='inactive' WHERE school_id=? AND enrollment_id=? AND learner_id=? AND status='active'").bind(auth.schoolId,c.enrollment.id,learnerId)
  ];
  for(const id of selected){
   const area=available.get(id);
   statements.push(env.DB.prepare("INSERT INTO learner_learning_areas(id,school_id,enrollment_id,learner_id,learning_area_id,selection_type,selected_by,status) VALUES(?,?,?,?,?,?,?,'active') ON CONFLICT(enrollment_id,learning_area_id) DO UPDATE SET selection_type=excluded.selection_type,selected_by=excluded.selected_by,status=CASE WHEN learner_learning_areas.status='completed' THEN 'completed' ELSE 'active' END").bind(crypto.randomUUID(),auth.schoolId,c.enrollment.id,learnerId,id,Number(area.is_mandatory)===1?"mandatory":"elective",auth.user.id));
  }
  await env.DB.batch(statements);
  const check=await env.DB.prepare("SELECT l.pathway,lla.learning_area_id FROM learners l LEFT JOIN learner_learning_areas lla ON lla.learner_id=l.id AND lla.enrollment_id=? AND lla.status IN ('active','completed') WHERE l.id=? AND l.school_id=?").bind(c.enrollment.id,learnerId,auth.schoolId).all();
  const confirmed=new Set((check.results||[]).map(x=>x.learning_area_id).filter(Boolean));
  if(!check.results?.length||check.results[0].pathway!==pathway||[...selected].some(id=>!confirmed.has(id)))return json({ok:false,error:"The pathway update could not be confirmed. Refresh the learner record before retrying."},409);
  return json({ok:true,message:"Senior School pathway and learning areas updated successfully.",pathway,learning_area_count:confirmed.size,enrollment_id:c.enrollment.id});
 }catch(error){console.error("Senior pathway update failed",error);return json({ok:false,error:"The pathway and learning-area update failed. No success confirmation was returned."},500)}
}
