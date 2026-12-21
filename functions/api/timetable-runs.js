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
