import { getAuthenticatedSession } from "./auth.js";
const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
export async function onRequestGet({request,env}){
 if(!env.DB)return json({ok:false,error:"Database unavailable."},503);
 const actor=await getAuthenticatedSession(request,env);if(!actor)return json({ok:false,error:"Sign in to continue."},401);
 if(!actor.is_super_admin&&!actor.permissions.includes("timetable.view"))return json({ok:false,error:"You cannot view saved timetables."},403);
 const url=new URL(request.url),schoolId=actor.is_super_admin?String(url.searchParams.get("schoolId")||""):actor.school_id;
 if(!schoolId)return json({ok:false,error:"Select a school."},400);
 try{
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS timetable_generation_runs(id TEXT PRIMARY KEY,school_id TEXT NOT NULL REFERENCES schools(id) ON DELETE CASCADE,academic_year_id TEXT NOT NULL,term_id TEXT,config_json TEXT NOT NULL,created_by TEXT,created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')))").run();
  const cols=await env.DB.prepare("PRAGMA table_info(timetable_generation_runs)").all();
  if(!(cols.results||[]).some(x=>x.name==="entries_json"))await env.DB.prepare("ALTER TABLE timetable_generation_runs ADD COLUMN entries_json TEXT NOT NULL DEFAULT '[]'").run();
  const runId=url.searchParams.get("id");
  const rows=runId?await env.DB.prepare("SELECT id,academic_year_id,term_id,config_json,created_at,entries_json FROM timetable_generation_runs WHERE school_id=? AND id=?").bind(schoolId,runId).all():await env.DB.prepare("SELECT id,academic_year_id,term_id,config_json,created_at,entries_json FROM timetable_generation_runs WHERE school_id=? ORDER BY created_at DESC LIMIT 100").bind(schoolId).all();
  return json({ok:true,records:(rows.results||[]).map(x=>({...x,config:(()=>{try{return JSON.parse(x.config_json||"{}")}catch{return {}}})(),entries:(()=>{try{return JSON.parse(x.entries_json||"[]")}catch{return []}})()}))});
 }catch(e){console.error("Saved timetable history",e);return json({ok:false,error:"Saved timetables could not be loaded."},500)}
}

export async function onRequestDelete({request,env}){
 if(!env.DB)return json({ok:false,error:"Database unavailable."},503);
 const actor=await getAuthenticatedSession(request,env);if(!actor)return json({ok:false,error:"Sign in to continue."},401);
 if(!actor.is_super_admin&&!actor.permissions.includes("academics.manage")&&!actor.permissions.includes("timetable.manage"))return json({ok:false,error:"Your role cannot delete timetable sessions."},403);
 const url=new URL(request.url),schoolId=actor.is_super_admin?String(url.searchParams.get("schoolId")||""):actor.school_id,runId=String(url.searchParams.get("id")||"");
 if(!schoolId||!runId)return json({ok:false,error:"Select a saved timetable session."},400);
 try{
  const run=await env.DB.prepare("SELECT id,academic_year_id,term_id,entries_json FROM timetable_generation_runs WHERE id=? AND school_id=?").bind(runId,schoolId).first();
  if(!run)return json({ok:false,error:"The saved timetable session was not found."},404);
  // Older deployments may not yet have the run link column. Add it before
  // deleting so a session can always remove its own entries by run ID.
  const entryCols=await env.DB.prepare("PRAGMA table_info(timetable_entries)").all();
  if(!(entryCols.results||[]).some(x=>x.name==="generated_run_id"))await env.DB.prepare("ALTER TABLE timetable_entries ADD COLUMN generated_run_id TEXT").run();
  let snapshot=[];try{snapshot=JSON.parse(run.entries_json||"[]")}catch{}
  const legacy=snapshot.filter(entry=>entry&&entry.grade_level_id&&entry.learning_area_id&&entry.start_time&&entry.end_time);
  const before=await env.DB.prepare("SELECT COUNT(*) AS total FROM timetable_entries WHERE school_id=? AND generated_run_id=?").bind(schoolId,runId).first();
  const statements=[
   // This is the authoritative deletion: it is independent of the snapshot's
   // grade list, stream list, or number of saved lessons.
   env.DB.prepare("DELETE FROM timetable_entries WHERE school_id=? AND generated_run_id=?").bind(schoolId,runId)
  ];
  // Backward compatibility for entries saved before generated_run_id was
  // added. Match the exact lesson identity from this run's stored snapshot.
  for(const entry of legacy){
   statements.push(env.DB.prepare("DELETE FROM timetable_entries WHERE school_id=? AND academic_year_id=? AND term_id IS ? AND grade_level_id=? AND stream_id IS ? AND learning_area_id=? AND staff_id IS ? AND weekday=? AND start_time=? AND end_time=? AND generated_run_id IS NULL").bind(schoolId,run.academic_year_id,run.term_id??null,entry.grade_level_id,entry.stream_id??null,entry.learning_area_id,entry.staff_id??null,entry.weekday,entry.start_time,entry.end_time));
  }
  statements.push(env.DB.prepare("DELETE FROM timetable_generation_runs WHERE id=? AND school_id=?").bind(runId,schoolId));
  await env.DB.batch(statements);
  return json({ok:true,deletedEntries:Number(before?.total||0),message:"Saved timetable session and its generated lessons deleted."});
 }catch(e){console.error("Delete timetable session",e);return json({ok:false,error:"The timetable session could not be deleted."},500)}
}
