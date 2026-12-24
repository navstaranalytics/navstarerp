import { getAuthenticatedSession } from "./auth.js";
const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
const id=()=>crypto.randomUUID();
const timeToMinutes=s=>{const [h,m]=String(s||"").split(":").map(Number);return h*60+m};
const toTime=n=>String(Math.floor(n/60)).padStart(2,"0")+":"+String(n%60).padStart(2,"0");
function scheduleProfileFor(a){return "school-wide";}
function buildSlots(schedule){const days=schedule.days,start=timeToMinutes(schedule.start_time),end=timeToMinutes(schedule.end_time),duration=schedule.period_minutes,breaks=schedule.breaks,breakAfter=new Map(breaks.map(x=>[x.after_period,x.duration_minutes])),slots=[];let cursor=start,period=0;while(period<20&&cursor+duration<=end){period++;const lessonStart=cursor,lessonEnd=cursor+duration;slots.push({weekday:0,period,start_time:toTime(lessonStart),end_time:toTime(lessonEnd),start:lessonStart,end:lessonEnd});cursor=lessonEnd+(breakAfter.get(period)||0);}if(period<2)throw new Error("The selected stage schedule does not provide at least two lessons.");if(breaks.some(x=>x.after_period>period))throw new Error("A break is scheduled after a lesson period that is not available in one of the stage schedules.");return days.flatMap(day=>slots.map(slot=>({...slot,weekday:day})));}

async function ensure(db){
 await db.prepare("CREATE TABLE IF NOT EXISTS timetable_generation_preferences (school_id TEXT NOT NULL, profile_key TEXT NOT NULL, config_json TEXT NOT NULL, updated_by TEXT, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(school_id,profile_key))").run();
 await db.prepare("CREATE TABLE IF NOT EXISTS timetable_generation_runs(id TEXT PRIMARY KEY,school_id TEXT NOT NULL REFERENCES schools(id) ON DELETE CASCADE,academic_year_id TEXT NOT NULL,term_id TEXT,config_json TEXT NOT NULL,created_by TEXT,created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')))").run();
 const runCols=await db.prepare("PRAGMA table_info(timetable_generation_runs)").all();
 if(!(runCols.results||[]).some(x=>x.name==="entries_json"))await db.prepare("ALTER TABLE timetable_generation_runs ADD COLUMN entries_json TEXT NOT NULL DEFAULT '[]'").run();
 const cols=await db.prepare("PRAGMA table_info(timetable_entries)").all();
 if(!(cols.results||[]).some(x=>x.name==="generated_run_id"))await db.prepare("ALTER TABLE timetable_entries ADD COLUMN generated_run_id TEXT").run();
 if(!(cols.results||[]).some(x=>x.name==="lesson_session_id"))await db.prepare("ALTER TABLE timetable_entries ADD COLUMN lesson_session_id TEXT").run();
 if(!(cols.results||[]).some(x=>x.name==="lesson_length"))await db.prepare("ALTER TABLE timetable_entries ADD COLUMN lesson_length INTEGER NOT NULL DEFAULT 1").run();
 if(!(cols.results||[]).some(x=>x.name==="lesson_part"))await db.prepare("ALTER TABLE timetable_entries ADD COLUMN lesson_part INTEGER NOT NULL DEFAULT 1").run();
}
export async function onRequestPost({request,env}){
 if(!env.DB)return json({ok:false,error:"Database unavailable."},503);
 const actor=await getAuthenticatedSession(request,env);if(!actor)return json({ok:false,error:"Sign in to continue."},401);
 if(!actor.is_super_admin&&!actor.permissions.includes("academics.manage")&&!actor.permissions.includes("timetable.manage"))return json({ok:false,error:"Your role cannot generate the timetable."},403);
 let b;try{b=await request.json()}catch{return json({ok:false,error:"Invalid timetable generation settings."},400)}
 const schoolId=actor.is_super_admin?String(b.schoolId||""):actor.school_id;
 const yearId=String(b.academic_year_id||""),termId=String(b.term_id||"")||null;
 const startTime=String(b.start_time||"08:00"),endTime=String(b.end_time||"15:30"),days=(Array.isArray(b.days)?b.days:[1,2,3,4,5]).map(Number).filter(x=>x>=1&&x<=7);
 const duration=Math.max(25,Math.min(120,Math.floor(Number(b.period_minutes)||40)));
 const rawBreaks=Array.isArray(b.breaks)?b.breaks:(Number(b.break_after)>0?[{after_period:Number(b.break_after),duration_minutes:Number(b.break_minutes)||0,label:"Break"}]:[]);
 const breaks=rawBreaks.map(x=>({after_period:Math.floor(Number(x.after_period)),duration_minutes:Math.floor(Number(x.duration_minutes)),label:String(x.label||"Break").trim().slice(0,40)})).filter(x=>x.duration_minutes>0);
 const blockLessons=false;
 if(breaks.length>8||breaks.some(x=>!Number.isInteger(x.after_period)||x.after_period<1||!Number.isInteger(x.duration_minutes)||x.duration_minutes<1||x.duration_minutes>90)||new Set(breaks.map(x=>x.after_period)).size!==breaks.length)return json({ok:false,error:"Configure up to eight schedule intervals, each after a valid lesson period and lasting 1 to 90 minutes."},400);
 breaks.sort((a,b)=>a.after_period-b.after_period);
 
 if(!schoolId||!yearId||!days.length||new Set(days).size!==days.length||!/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(endTime)||timeToMinutes(endTime)<=timeToMinutes(startTime))return json({ok:false,error:"Select an academic year, teaching days, and a valid school start and end time."},400);
 let pendingRunId=null;
 try{
  await ensure(env.DB);
  const year=await env.DB.prepare("SELECT id FROM academic_years WHERE id=? AND school_id=?").bind(yearId,schoolId).first();
  if(!year)return json({ok:false,error:"The selected academic year does not belong to this school."},404);
  if(termId&&!await env.DB.prepare("SELECT id FROM terms WHERE id=? AND academic_year_id=? AND school_id=?").bind(termId,yearId,schoolId).first())return json({ok:false,error:"The selected term does not belong to the academic year."},400);
  // Build the timetable from active curriculum records; teacher allocation is optional.
  const gradeRows=await env.DB.prepare("SELECT id,stage_name AS grade_name,curriculum,stage_code,school_level FROM grade_levels WHERE school_id=? AND is_active=1 ORDER BY stage_order,stage_name").bind(schoolId).all();
  let grades=gradeRows.results||[];
  const generationScope=String(b.generation_scope||"school"),targetGradeId=String(b.target_grade_level_id||"");
  const combinedClassTimetable=b.combined_class_timetable===true||b.combined_class_timetable===1||b.combined_class_timetable==="1";
  if(!["school","class"].includes(generationScope))return json({ok:false,error:"Choose whole-school or specific-class timetable generation."},400);
  if(generationScope==="class"){if(!targetGradeId)return json({ok:false,error:"Select the class whose timetable should be generated."},400);grades=grades.filter(x=>x.id===targetGradeId);if(!grades.length)return json({ok:false,error:"The selected class is not active in this school."},404);}
  if(!grades.length)return json({ok:false,error:"No active classes are configured for this school."},409);
  const areaRows=await env.DB.prepare("SELECT id,name,code,subject_type,department_id,is_mandatory,weekly_lessons,double_lessons_per_week,curriculum,stage_code,pathway,pathways_json FROM learning_areas WHERE school_id=? AND is_active=1 ORDER BY name").bind(schoolId).all();
  const allAreas=areaRows.results||[],gradeIds=grades.map(x=>x.id);
  const streamRows=await env.DB.prepare("SELECT id,grade_level_id,name,pathway_mode,pathway,pathways_json FROM streams WHERE school_id=? AND status='active' AND grade_level_id IN ("+gradeIds.map(()=>"?").join(",")+") ORDER BY grade_level_id,name").bind(schoolId,...gradeIds).all();
  const streamsByGrade=new Map();for(const st of streamRows.results||[]){if(!streamsByGrade.has(st.grade_level_id))streamsByGrade.set(st.grade_level_id,[]);streamsByGrade.get(st.grade_level_id).push(st)}
  // Class groups are centrally configured; schools register streams under each active grade.
  // Build timetable targets from real grade/stream records, not the legacy classes table.
  const classRows=grades.flatMap(grade=>(streamsByGrade.get(grade.id)||[]).map(stream=>({grade_level_id:grade.id,stream_id:stream.id})));
  if(!classRows.length)return json({ok:false,error:"No active streams were found under the selected classes. Add and activate at least one stream under each class before generating timetables.",gradesWithoutStreams:grades.filter(grade=>!(streamsByGrade.get(grade.id)||[]).length).map(g=>g.grade_name)},409);
  const teacherRows=await env.DB.prepare("SELECT ta.id,ta.staff_id,ta.grade_level_id,ta.stream_id,ta.learning_area_id,ta.pathway,ta.term_id,ta.created_at,sp.user_id,sp.staff_number,u.full_name AS teacher_name,sp.employment_status FROM teacher_allocations ta JOIN staff_profiles sp ON sp.id=ta.staff_id AND sp.school_id=ta.school_id LEFT JOIN users u ON u.id=sp.user_id WHERE ta.school_id=? AND ta.academic_year_id=? AND (ta.term_id IS NULL OR ta.term_id IS ?) AND sp.employment_status='active'").bind(schoolId,yearId,termId).all();
  const normalizeAllocationPath=v=>String(v||"").toLowerCase().replace(/&/g,"and").replace(/[^a-z0-9]+/g," ").trim();
  const allocationRows=teacherRows.results||[],seenAllocationKeys=new Map(),duplicateIds=[];
  for(const row of allocationRows){const key=JSON.stringify([row.staff_id,row.grade_level_id,row.stream_id||"",row.learning_area_id,row.term_id||"",normalizeAllocationPath(row.pathway)]),prior=seenAllocationKeys.get(key);if(!prior){seenAllocationKeys.set(key,row);continue}const keep=(String(row.created_at||"")+String(row.id)).localeCompare(String(prior.created_at||"")+String(prior.id))<0?row:prior,drop=keep===row?prior:row;seenAllocationKeys.set(key,keep);duplicateIds.push(drop.id)}
  if(duplicateIds.length){for(let i=0;i<duplicateIds.length;i+=80)await env.DB.batch(duplicateIds.slice(i,i+80).map(duplicateId=>env.DB.prepare("DELETE FROM teacher_allocations WHERE id=? AND school_id=?").bind(duplicateId,schoolId)));}
  const teacherAssignments=[...seenAllocationKeys.values()];
  const teacherAssignmentsByArea=new Map();
  for(const assignment of teacherAssignments){const key=String(assignment.grade_level_id)+"|"+String(assignment.learning_area_id);if(!teacherAssignmentsByArea.has(key))teacherAssignmentsByArea.set(key,[]);teacherAssignmentsByArea.get(key).push(assignment)}
  const streamsById=new Map((streamRows.results||[]).map(stream=>[String(stream.id),stream]));
  const normalPath=v=>String(v||"").toLowerCase().replace(/&/g,"and").replace(/[^a-z0-9]+/g," ").trim();
  const areaPaths=area=>{let v=area.pathways_json||area.pathway;if(typeof v==="string"&&v.trim().startsWith("[")){try{v=JSON.parse(v)}catch{}}return (Array.isArray(v)?v:(v?[v]:[])).map(normalPath).filter(Boolean)};
  const streamSupportsArea=(stream,area)=>{const paths=areaPaths(area);if(!paths.length)return true;const mode=String(stream?.pathway_mode||"mixed").toLowerCase();let assigned=stream?.pathways_json||stream?.pathway;if(typeof assigned==="string"&&assigned.trim().startsWith("[")){try{assigned=JSON.parse(assigned)}catch{}}const streamPaths=(Array.isArray(assigned)?assigned:(assigned?[assigned]:[])).map(normalPath).filter(Boolean);return mode==="pathway"&&streamPaths.some(path=>paths.includes(path))};
  const resolveTeacher=(grade,area,streamId)=>{
   const paths=areaPaths(area);
   let matches=(teacherAssignmentsByArea.get(String(grade.id)+"|"+String(area.id))||[]).filter(t=>(!t.stream_id||t.stream_id===streamId)&&(!paths.length?!t.pathway:paths.includes(normalPath(t.pathway))));
   if(termId){const termSpecific=matches.filter(t=>t.term_id===termId);if(termSpecific.length)matches=termSpecific;else matches=matches.filter(t=>!t.term_id)}else matches=matches.filter(t=>!t.term_id);
   const exactStream=matches.filter(t=>t.stream_id===streamId);if(exactStream.length)matches=exactStream;else matches=matches.filter(t=>!t.stream_id);
   const unique=[...new Map(matches.map(t=>[String(t.staff_id),t])).values()];
   if(unique.length>1)return {conflict:unique.map(t=>t.teacher_name||t.staff_number||t.staff_id)};
   return {teacher:unique[0]||null};
  };
  let allocations=[],allocationConflicts=[];
  for(const grade of grades){
   const matchingAreas=allAreas.filter(area=>String(area.curriculum||"").trim().toLowerCase()===String(grade.curriculum||"").trim().toLowerCase()&&String(area.stage_code||"").trim().toLowerCase()===String(grade.stage_code||"").trim().toLowerCase());
   const gradeClasses=classRows.filter(c=>c.grade_level_id===grade.id);
   const targets=combinedClassTimetable?[null]:gradeClasses.map(c=>streamsById.get(String(c.stream_id))).filter(Boolean);
   for(const area of matchingAreas)for(const stream of targets){
    if(stream&&!streamSupportsArea(stream,area))continue;
    if(!stream&&areaPaths(area).length)continue;
    const resolved=resolveTeacher(grade,area,stream?.id||null);
    if(resolved.conflict)allocationConflicts.push({class:grade.grade_name,stream:stream?.name||"All streams",learningArea:area.name,teachers:resolved.conflict});
    const chosen=resolved.teacher||null;
    allocations.push({...grade,grade_level_id:grade.id,stream_id:stream?.id||null,stream_name:stream?.name||"All streams",learning_area_id:area.id,area_name:area.name,subject_type:area.subject_type,department_id:area.department_id||null,is_mandatory:area.is_mandatory,weekly_lessons:area.weekly_lessons,double_lessons_per_week:area.double_lessons_per_week,staff_id:chosen?.staff_id||null,user_id:chosen?.user_id||null,staff_number:chosen?.staff_number||null,teacher_name:chosen?.teacher_name||null,employment_status:chosen?"active":null,pathway:chosen?.pathway||null});
   }
  }
  if(allocationConflicts.length)return json({ok:false,error:"Repeated identical allocation rows were automatically consolidated. Some class, stream, learning area and pathway combinations still have more than one different teacher assigned. Keep the correct teacher and remove the other assignment(s), then generate again.",duplicatesRemoved:duplicateIds.length,allocationConflicts:allocationConflicts.slice(0,30)},409);
  if(!allocations.length)return json({ok:false,error:"No active learning areas match the school's registered classes and curriculum stages. Check the Learning Areas setup."},409);

  const rawOptionBlocks=b.relax_simultaneous_lessons===true?[]:(Array.isArray(b.parallel_subject_groups)?b.parallel_subject_groups:[]);
  const parallelGroups=rawOptionBlocks.map(g=>({left:[...new Set((Array.isArray(g?.left)?g.left:[]).map(String).filter(Boolean))],right:[...new Set((Array.isArray(g?.right)?g.right:[]).map(String).filter(Boolean))]})).filter(g=>g.left.length&&g.right.length);
  const optionAreaIds=[...new Set(parallelGroups.flatMap(g=>[...g.left,...g.right]))];
  if(optionAreaIds.length){
   const areaRows=await env.DB.prepare("SELECT id,name,subject_type,is_mandatory,is_active,curriculum,stage_code FROM learning_areas WHERE school_id=? AND id IN ("+optionAreaIds.map(()=>"?").join(",")+")").bind(schoolId,...optionAreaIds).all();
   const areasById=new Map((areaRows.results||[]).map(x=>[String(x.id),x]));
   const unknownAreas=optionAreaIds.filter(id=>!areasById.has(id)||Number(areasById.get(id).is_active)===0);
   if(unknownAreas.length)return json({ok:false,error:"One or more selected learning areas are no longer active in this school. Refresh the learning-area list and select them again."},400);
   for(const group of parallelGroups){
    for(const leftId of group.left)for(const rightId of group.right){
     const left=areasById.get(leftId),right=areasById.get(rightId);
     if(!left||!right||String(left.curriculum||"").trim().toLowerCase()!==String(right.curriculum||"").trim().toLowerCase()||String(left.stage_code||"").trim().toUpperCase()!==String(right.stage_code||"").trim().toUpperCase()){
      return json({ok:false,error:"Each simultaneous block must contain learning areas from the same curriculum and curriculum stage."},400);
     }
    }
   }
  }
  const parallelPairs=new Set(parallelGroups.flatMap(g=>g.left.flatMap(x=>g.right.map(y=>[x,y].sort().join("|")))));
  const savedPreferenceRow=await env.DB.prepare("SELECT config_json FROM timetable_generation_preferences WHERE school_id=? AND profile_key=?").bind(schoolId,"school-wide").first();let savedTimetablePreferences={};try{savedTimetablePreferences=JSON.parse(savedPreferenceRow?.config_json||"{}")}catch{}/* Persisted Simultaneous Lessons are authoritative at generation time, so the latest saved tab settings are always applied even if the planner page was open before they changed. */const configuredSynchronizedAreas=b.relax_simultaneous_lessons===true?[]:(Array.isArray(savedTimetablePreferences.synchronized_learning_areas)?savedTimetablePreferences.synchronized_learning_areas:(Array.isArray(b.synchronized_learning_areas)?b.synchronized_learning_areas:[]));const synchronizedLearningAreas=configuredSynchronizedAreas.map(group=>({grade_level_id:String(group?.grade_level_id||""),learning_area_ids:[...new Set((Array.isArray(group?.learning_area_ids)?group.learning_area_ids:[]).map(String).filter(Boolean))],stream_ids:[...new Set((Array.isArray(group?.stream_ids)?group.stream_ids:[]).map(String).filter(Boolean))],merge_learning_area_ids:[...new Set((Array.isArray(group?.merge_learning_area_ids)?group.merge_learning_area_ids:[]).map(String).filter(Boolean))]})).filter(group=>group.grade_level_id&&group.learning_area_ids.length&&grades.some(grade=>String(grade.id)===group.grade_level_id));
  const synchronizedAreaKeys=new Set(synchronizedLearningAreas.flatMap(group=>group.learning_area_ids.map(areaId=>group.grade_level_id+"|"+areaId)));
  const dailyDistributionRules=(Array.isArray(savedTimetablePreferences.daily_distribution_rules)?savedTimetablePreferences.daily_distribution_rules:[]).map(rule=>({grade_level_id:String(rule.grade_level_id||""),stream_ids:[...new Set((Array.isArray(rule.stream_ids)?rule.stream_ids:[]).map(String))],learning_area_id:String(rule.learning_area_id||""),target_sessions_per_day:Math.max(1,Math.min(4,Number(rule.target_sessions_per_day)||1)),max_sessions_per_day:Math.max(1,Math.min(5,Number(rule.max_sessions_per_day)||2))}));
  const preferredSubjectSequences=(Array.isArray(savedTimetablePreferences.preferred_subject_sequences)?savedTimetablePreferences.preferred_subject_sequences:[]).map(rule=>({grade_level_id:String(rule.grade_level_id||""),stream_ids:[...new Set((Array.isArray(rule.stream_ids)?rule.stream_ids:[]).map(String))],from_learning_area_id:String(rule.from_learning_area_id||""),to_learning_area_id:String(rule.to_learning_area_id||"")})).filter(rule=>rule.grade_level_id&&rule.from_learning_area_id&&rule.to_learning_area_id);
  for(const group of synchronizedLearningAreas){const validStreams=new Set((streamsByGrade.get(group.grade_level_id)||[]).map(stream=>String(stream.id)));if(group.stream_ids.some(streamId=>!validStreams.has(streamId)))return json({ok:false,error:"A simultaneous lesson setting refers to a stream that is no longer active in this class. Refresh the settings and try again."},400);}
  for(const group of synchronizedLearningAreas){
   const grade=grades.find(item=>String(item.id)===group.grade_level_id);
   if(!grade)return json({ok:false,error:"A simultaneous lesson setting refers to a class outside this timetable generation. Refresh the settings and try again."},400);
   const validIds=new Set(allAreas.filter(area=>String(area.curriculum||"").trim().toLowerCase()===String(grade.curriculum||"").trim().toLowerCase()&&String(area.stage_code||"").trim().toLowerCase()===String(grade.stage_code||"").trim().toLowerCase()).map(area=>String(area.id)));
   if(group.learning_area_ids.some(areaId=>!validIds.has(areaId)))return json({ok:false,error:"A simultaneous lesson setting contains an area that is not offered in the selected class. Refresh the class settings and try again."},400);
  }
  if(!combinedClassTimetable){
   const gradeIds=[...new Set(allocations.filter(x=>!x.stream_id).map(x=>x.grade_level_id))];
   if(gradeIds.length){
    const streams=(await env.DB.prepare("SELECT id,grade_level_id FROM streams WHERE school_id=? AND grade_level_id IN ("+gradeIds.map(()=>"?").join(",")+")").bind(schoolId,...gradeIds).all()).results||[];
    const byGrade=new Map();for(const st of streams){if(!byGrade.has(st.grade_level_id))byGrade.set(st.grade_level_id,[]);byGrade.get(st.grade_level_id).push(st.id)}
    allocations=allocations.flatMap(x=>x.stream_id?[x]:(byGrade.get(x.grade_level_id)||[]).map(streamId=>({...x,stream_id:streamId,stream_name:streams.find(st=>st.id===streamId)?.name||"Stream"})).concat(byGrade.has(x.grade_level_id)?[]:[x]));
   }
  }
  const preferenceRows=await env.DB.prepare("SELECT profile_key,config_json FROM timetable_generation_preferences WHERE school_id=? ORDER BY updated_at DESC").bind(schoolId).all();
  const savedProfiles=new Map();for(const row of preferenceRows.results||[]){try{savedProfiles.set(row.profile_key,JSON.parse(row.config_json||"{}"))}catch{}}
  const activeProfile="school-wide";
  const missingProfiles=[];
  // A stage without its own saved profile inherits the schedule currently submitted in this generation form.
  // This keeps generation usable while allowing schools to save distinct schedules stage by stage later.
  const requestedPeriods=Math.max(2,Math.min(20,Math.floor(Number(b.lessons_per_day)||12)));const defaultSchedule={start_time:startTime,end_time:endTime,period_minutes:duration,lessons_per_day:requestedPeriods,days,breaks,combined_class_timetable:combinedClassTimetable};
  const stageSchedules={};
  const scheduleFor=a=>{const profile="school-wide",saved=savedProfiles.get("school-wide")||[...savedProfiles.values()][0]||defaultSchedule,schedule={start_time:String(saved.start_time||defaultSchedule.start_time),end_time:String(saved.end_time||defaultSchedule.end_time),period_minutes:Math.max(25,Math.min(120,Math.floor(Number(saved.period_minutes)||defaultSchedule.period_minutes))),lessons_per_day:Number(saved.lessons_per_day)>0?Math.max(2,Math.min(20,Math.floor(Number(saved.lessons_per_day)))):null,days:(Array.isArray(saved.days)?saved.days:defaultSchedule.days).map(Number).filter(x=>x>=1&&x<=7),breaks:(Array.isArray(saved.breaks)?saved.breaks:defaultSchedule.breaks).map(x=>({after_period:Math.floor(Number(x.after_period)),duration_minutes:Math.floor(Number(x.duration_minutes)),label:String(x.label||"Break")})).filter(x=>x.duration_minutes>0)};if(!schedule.lessons_per_day){const oldBreakMinutes=schedule.breaks.reduce((sum,x)=>sum+x.duration_minutes,0),oldAvailable=timeToMinutes(schedule.end_time)-timeToMinutes(schedule.start_time)-oldBreakMinutes;schedule.lessons_per_day=Math.floor(oldAvailable/schedule.period_minutes)}const breakMinutes=schedule.breaks.reduce((sum,x)=>sum+x.duration_minutes,0),expectedEnd=timeToMinutes(schedule.start_time)+schedule.lessons_per_day*schedule.period_minutes+breakMinutes;if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(schedule.start_time)||!schedule.days.length||schedule.lessons_per_day<2||schedule.lessons_per_day>20||expectedEnd>1439||schedule.breaks.length>8||schedule.breaks.some(x=>!Number.isInteger(x.after_period)||x.after_period<1||x.after_period>schedule.lessons_per_day||!Number.isInteger(x.duration_minutes)||x.duration_minutes>90)||new Set(schedule.breaks.map(x=>x.after_period)).size!==schedule.breaks.length)throw new Error("The saved "+profile+" schedule is invalid. Check its lesson count, interval positions and durations, then save it again.");schedule.breaks.sort((x,y)=>x.after_period-y.after_period);schedule.end_time=toTime(expectedEnd);stageSchedules[profile]=schedule;return{profile,schedule};};
  const existingRows=await env.DB.prepare("SELECT te.grade_level_id,te.stream_id,te.learning_area_id,te.staff_id,te.weekday,te.start_time,te.end_time,te.room,te.generated_run_id,la.department_id FROM timetable_entries te LEFT JOIN learning_areas la ON la.id=te.learning_area_id AND la.school_id=te.school_id WHERE te.school_id=? AND te.academic_year_id=? AND (te.term_id IS ? OR te.term_id IS NULL)").bind(schoolId,yearId,termId).all();
  const runRows=await env.DB.prepare("SELECT id,entries_json FROM timetable_generation_runs WHERE school_id=? AND academic_year_id=? AND (term_id IS ? OR term_id IS NULL)").bind(schoolId,yearId,termId).all();
  const scopedExisting=(existingRows.results||[]).filter(x=>generationScope==="school"||String(x.grade_level_id)===String(targetGradeId));
  const scopedRuns=(runRows.results||[]).map(run=>({...run,entries:(()=>{try{return JSON.parse(run.entries_json||"[]")}catch{return []}})()})).filter(run=>generationScope==="school"||run.entries.some(entry=>String(entry.grade_level_id)===String(targetGradeId)));
  if((scopedExisting.length||scopedRuns.length)&&b.confirm_replace!==true)return json({ok:false,requires_confirmation:true,existingEntries:scopedExisting.length,existingSessions:scopedRuns.length,error:"A timetable already exists for this selection. Confirm replacement to remove the existing timetable and generate a fresh one."},409);
  const planned=[],unplaced=[],slotCache=new Map(),dailyLoads=new Map(),dailySessionCounts=new Map(),classDayLoads=new Map(),doubleDayLoads=new Map(),periodLoads=new Map(),tasks=[];
  // Index occupied periods by class/day and teacher/day. Avoid scanning every
  // school's timetable entry for every candidate slot in the solver.
  const classOccupancy=new Map(),classStreamOccupancy=new Map(),teacherOccupancy=new Map();
  const pushIndex=(map,key,row)=>{if(!map.has(key))map.set(key,[]);map.get(key).push(row)};
  const popIndex=(map,key,row)=>{const rows=map.get(key);if(!rows)return;const at=rows.lastIndexOf(row);if(at>=0)rows.splice(at,1);if(!rows.length)map.delete(key)};
  const classDayKey=row=>String(row.weekday)+"|"+String(row.grade_level_id);
  const classStreamDayKey=row=>classDayKey(row)+"|"+String(row.stream_id||"");
  const teacherDayKey=row=>String(row.weekday)+"|"+String(row.staff_id);
  const reserve=row=>{pushIndex(classOccupancy,classDayKey(row),row);pushIndex(classStreamOccupancy,classStreamDayKey(row),row);if(row.staff_id)pushIndex(teacherOccupancy,teacherDayKey(row),row)};
  const unreserve=row=>{popIndex(classOccupancy,classDayKey(row),row);popIndex(classStreamOccupancy,classStreamDayKey(row),row);if(row.staff_id)popIndex(teacherOccupancy,teacherDayKey(row),row)};
  for(const row of (existingRows.results||[]).filter(x=>!(generationScope==="school"||String(x.grade_level_id)===String(targetGradeId))))reserve({...row,start:timeToMinutes(row.start_time),end:timeToMinutes(row.end_time)});
  // A saved simultaneous group can deliberately span several streams.
  // In that case the same learning area and teacher represent one combined
  // teaching block, not several conflicting teacher bookings.
  const synchronizedPair=(a,b)=>{
   if(String(a.grade_level_id)!==String(b.grade_level_id))return false;
   return synchronizedLearningAreas.some(group=>
    group.grade_level_id===String(a.grade_level_id)&&
    group.learning_area_ids.includes(String(a.learning_area_id))&&
    group.learning_area_ids.includes(String(b.learning_area_id))&&
    (!group.stream_ids.length||(group.stream_ids.includes(String(a.stream_id||""))&&group.stream_ids.includes(String(b.stream_id||""))))
   );
  };
  const canUse=(allocation,slot)=>{
   const overlaps=x=>slot.start<x.end&&slot.end>x.start&&Number(x.weekday)===slot.weekday;
   if(allocation.staff_id&&(teacherOccupancy.get(String(slot.weekday)+"|"+String(allocation.staff_id))||[]).some(x=>
    overlaps(x)&&!(String(x.staff_id)===String(allocation.staff_id)&&String(x.learning_area_id)===String(allocation.learning_area_id)&&synchronizedPair(x,allocation))
   ))return false;
   const day=String(slot.weekday),grade=String(allocation.grade_level_id),stream=String(allocation.stream_id||"");
   const occupied=stream
    ? [...(classStreamOccupancy.get(day+"|"+grade+"|"+stream)||[]),...(classStreamOccupancy.get(day+"|"+grade+"|")||[])]
    : (classOccupancy.get(day+"|"+grade)||[]);
   return !occupied.some(x=>{
    if(!overlaps(x))return false;
    const explicitParallel=String(x.stream_id||"")===stream&&parallelPairs.has([String(x.learning_area_id),String(allocation.learning_area_id)].sort().join("|"));
    return !explicitParallel&&!synchronizedPair(x,allocation);
   });
  };
  const allocationRequirements=new Map();
  for(const allocation of allocations){
   const configuredWeekly=Number(allocation.weekly_lessons);
   if(!Number.isInteger(configuredWeekly)||configuredWeekly<1||configuredWeekly>14)return json({ok:false,error:"A learning area has no valid weekly lesson requirement. Set its actual weekly lesson count in Learning Areas before generating; the timetable will not assume three lessons."},409);
   const weekly=configuredWeekly;
   const doubles=b.relax_double_lessons===true?0:Math.max(0,Math.min(7,Math.floor(Number(allocation.double_lessons_per_week)||0)));
   if(doubles*2>weekly)return json({ok:false,error:"A curriculum learning area has more double lessons than its weekly lesson requirement. Correct the learning-area settings before generating the timetable."},409);
   const profile=scheduleProfileFor(allocation);
   if(!slotCache.has(profile)){try{const selected=scheduleFor(allocation);slotCache.set(profile,buildSlots(selected.schedule));}catch(error){return json({ok:false,error:error.message||"A stage schedule is invalid."},400)}}
   const key=allocation.grade_level_id+":"+(allocation.stream_id||"")+":"+allocation.learning_area_id;
   dailyLoads.set(key,new Map());dailySessionCounts.set(key,new Map());
   allocationRequirements.set(allocation,{weekly,doubles,key});
  }
  // Build every stream's lessons into scheduling bundles first. Then solve
  // the whole timetable together: a simultaneous block in one stream must
  // reserve the same slot in every selected stream, while lessons in other
  // streams remain free to use their own slots. A single global search avoids
  // an early stream/group consuming the only viable slot for a later group.
  // Build bundles with indexed buckets. The previous nested scan compared
  // every task with every later task in a group (quadratic for large schools),
  // which could exhaust the Worker before the bounded solver even started.
  const syncGroupByArea=new Map();
  for(let index=0;index<synchronizedLearningAreas.length;index++){
   const group=synchronizedLearningAreas[index];
   for(const areaId of group.learning_area_ids)syncGroupByArea.set(group.grade_level_id+"|"+areaId,index);
  }
  const syncIndexFor=allocation=>{
   const index=syncGroupByArea.get(String(allocation.grade_level_id)+"|"+String(allocation.learning_area_id));
   if(index===undefined)return -1;
   const group=synchronizedLearningAreas[index],streamId=String(allocation.stream_id||"");
   return !group.stream_ids.length||group.stream_ids.includes(streamId)?index:-1;
  };
  // Synchronized learning areas share one common weekly session template.
  // Use the highest weekly requirement and highest double-block requirement
  // across the group, then apply that same pattern to every member. This
  // prevents a 4-lesson area and a 2-lesson area from drifting into separate
  // timetable slots merely because their configured double patterns differ.
  const synchronizedRequirements=new Map();
  for(const allocation of allocations){
   const syncIndex=syncIndexFor(allocation);
   if(syncIndex<0)continue;
   const groupKey=String(allocation.grade_level_id)+"|"+String(syncIndex);
   const requirement=allocationRequirements.get(allocation);
   const prior=synchronizedRequirements.get(groupKey)||{weekly:0,doubles:0,allocations:[]};
   prior.weekly=Math.max(prior.weekly,requirement.weekly);
   prior.doubles=Math.max(prior.doubles,requirement.doubles);
   prior.allocations.push(allocation);
   synchronizedRequirements.set(groupKey,prior);
  }
  const addTasks=(allocation,weekly,doubles,key)=>{
   for(let n=0;n<doubles;n++)tasks.push({allocation,key,weekly,sessionIndex:n,length:2,sessionId:id()});
   for(let n=0;n<weekly-doubles*2;n++)tasks.push({allocation,key,weekly,sessionIndex:doubles+n,length:1,sessionId:id()});
  };
  const scheduledSynchronized=new Set();
  for(const allocation of allocations){
   const syncIndex=syncIndexFor(allocation),requirement=allocationRequirements.get(allocation);
   if(syncIndex<0){addTasks(allocation,requirement.weekly,requirement.doubles,requirement.key);continue;}
   const groupKey=String(allocation.grade_level_id)+"|"+String(syncIndex);
   if(scheduledSynchronized.has(groupKey))continue;
   scheduledSynchronized.add(groupKey);
   const shared=synchronizedRequirements.get(groupKey);
   for(const member of shared.allocations)addTasks(member,shared.weekly,shared.doubles,allocationRequirements.get(member).key);
  }
  const parallelPartners=new Map();
  for(const pair of parallelPairs){
   const [left,right]=pair.split("|");
   if(!parallelPartners.has(left))parallelPartners.set(left,new Set());
   if(!parallelPartners.has(right))parallelPartners.set(right,new Set());
   parallelPartners.get(left).add(right);parallelPartners.get(right).add(left);
  }
  const taskGroups=new Map();
  for(const task of tasks){
   const grade=String(task.allocation.grade_level_id),stream=String(task.allocation.stream_id||""),syncIndex=syncIndexFor(task.allocation);
   const groupKey=grade+":"+(syncIndex>=0?"synchronous:"+syncIndex:stream);
   if(!taskGroups.has(groupKey))taskGroups.set(groupKey,[]);
   taskGroups.get(groupKey).push({task,syncIndex});
  }
  const bundles=[];
  for(const groupTasks of taskGroups.values()){
   const syncBuckets=new Map(),ordinaryBuckets=new Map();
   for(const item of groupTasks){
    const task=item.task,areaId=String(task.allocation.learning_area_id),sessionKey=String(task.sessionIndex)+":"+String(task.length);
    if(item.syncIndex>=0){
     const key=String(item.syncIndex)+"|"+sessionKey;
     if(!syncBuckets.has(key))syncBuckets.set(key,[]);
     syncBuckets.get(key).push(task);
    }else{
     const key=sessionKey+"|"+areaId;
     if(!ordinaryBuckets.has(key))ordinaryBuckets.set(key,[]);
     ordinaryBuckets.get(key).push(task);
    }
   }
   const consumed=new Set();
   for(const item of groupTasks){
    const task=item.task;
    if(consumed.has(task))continue;
    const areaId=String(task.allocation.learning_area_id),sessionKey=String(task.sessionIndex)+":"+String(task.length);
    let members=[task];
    if(item.syncIndex>=0){
     const bucket=syncBuckets.get(String(item.syncIndex)+"|"+sessionKey)||[];
     members=bucket;
    }else{
     const partners=parallelPartners.get(areaId);
     if(partners){
      for(const partnerId of partners){
       const bucket=ordinaryBuckets.get(sessionKey+"|"+partnerId);
       const other=bucket?.find(candidate=>!consumed.has(candidate));
       if(other){members.push(other);break;}
      }
     }
    }
    for(const member of members)consumed.add(member);
    bundles.push({members,length:task.length,synchronized:members.length>1&&item.syncIndex>=0});
   }
  }
  const groupPlanned=[];
  // Put the hardest sessions first so the bounded solver does not waste its
  // search budget on easy single lessons while double/synchronised sessions
  // lose their only compatible slots.
  const bundlePriority=bundle=>(bundle.length===2?1000:0)+(bundle.synchronized?500:0)+(bundle.members.some(x=>x.allocation.staff_id)?100:0)+bundle.members.length*10;
  bundles.sort((a,b)=>bundlePriority(b)-bundlePriority(a));
  const searchStartedAt=Date.now();
  let searchNodes=0,searchTimedOut=false;
  // The solver now examines only a bounded candidate window at each node.
  // Allow enough nodes for normal whole-school timetables while keeping a
  // hard ceiling so pathological configurations cannot exhaust the Worker.
  // The former 240–520 node / 3.5 second ceiling was too small for a
  // whole-school timetable: it could stop while valid placements remained,
  // especially when synchronized subjects produced many shared bundles.
  // Scale the backtracking budget to the actual number of shared lesson
  // blocks, while retaining a hard wall-clock ceiling for Worker safety.
  const searchLimit=Math.max(360,Math.min(1000,bundles.length*6));
  let searchDeadline=0;
  // Precompute invariant bundle/member data once. Rebuilding Sets, Maps,
  // matching distribution rules and scanning slot lists at every search node
  // was consuming the Worker CPU budget before backtracking could progress.
  for(const bundle of bundles){
   bundle.distinctTeachers=bundle.members.every((member,index)=>!member.allocation.staff_id||bundle.members.slice(0,index).every(other=>String(other.allocation.staff_id||"")!==String(member.allocation.staff_id)||String(other.allocation.learning_area_id)===String(member.allocation.learning_area_id)&&String(other.allocation.stream_id||"")!==String(member.allocation.stream_id||"")));
   bundle.memberMeta=bundle.members.map(member=>{
    const allocation=member.allocation,gradeId=String(allocation.grade_level_id),streamId=String(allocation.stream_id||""),areaId=String(allocation.learning_area_id),departmentId=String(allocation.department_id||"");
    const rule=dailyDistributionRules.find(item=>item.grade_level_id===gradeId&&item.learning_area_id===areaId&&(!item.stream_ids.length||item.stream_ids.includes(streamId)));
    const days=slotCache.get(scheduleProfileFor(allocation))||[];
    const teachingDays=[...new Set(days.map(x=>x.weekday))].sort((x,y)=>x-y);
    const sessionCount=member.weekly-(b.relax_double_lessons===true?0:Math.max(0,Math.min(7,Math.floor(Number(allocation.double_lessons_per_week)||0))));
    const weeklySessions=Math.max(1,sessionCount);
    const defaultMax=Math.max(1,Math.ceil(sessionCount/Math.max(1,teachingDays.length)));
    const maxSessionsPerDay=rule?Math.max(rule.target_sessions_per_day,rule.max_sessions_per_day):Math.max(1,defaultMax);
    return {gradeId,streamId,areaId,departmentId,rule,teachingDays,dayPosition:new Map(teachingDays.map((value,index)=>[value,index])),weeklySessions,maxSessionsPerDay,sequences:preferredSubjectSequences.filter(pair=>pair.grade_level_id===gradeId&&(!pair.stream_ids.length||pair.stream_ids.includes(streamId)))};
   });
   const slots=slotCache.get(scheduleProfileFor(bundle.members[0].allocation))||[];
   const slotByKey=new Map(slots.map(slot=>[String(slot.weekday)+"|"+String(slot.period),slot]));
   bundle.nextSlotByKey=new Map(slots.map(slot=>{const next=slotByKey.get(String(slot.weekday)+"|"+String(slot.period+1))||null;return[String(slot.weekday)+"|"+String(slot.period),next&&next.weekday===slot.weekday&&next.start===slot.end?next:null]}));
  }
  const candidateSlots=bundle=>{
   const dailySlots=slotCache.get(scheduleProfileFor(bundle.members[0].allocation))||[];
   const candidates=[];
   for(const slot of dailySlots){
    let candidate=[slot];
    if(bundle.length===2){
     const next=bundle.nextSlotByKey.get(String(slot.weekday)+"|"+String(slot.period));
     if(!next)continue;
     candidate=[slot,next];
    }
    const day=slot.weekday;
    let dailyCapacity=true;
    for(let i=0;i<bundle.members.length;i++){
     const member=bundle.members[i],meta=bundle.memberMeta[i];
     if(((dailySessionCounts.get(member.key)||new Map()).get(day)||0)>=meta.maxSessionsPerDay){dailyCapacity=false;break;}
    }
    if(bundle.distinctTeachers&&dailyCapacity&&candidate.every(x=>bundle.members.every(member=>canUse(member.allocation,x))))candidates.push(candidate);
   }
   const spreadScore=slots=>bundle.members.reduce((total,member,index)=>{
    const meta=bundle.memberMeta[index],loads=dailyLoads.get(member.key)||new Map(),sessions=dailySessionCounts.get(member.key)||new Map(),day=slots[0].weekday,dayLoad=loads.get(day)||0,sessionLoad=sessions.get(day)||0;
    const previous=loads.get(day-1)||0,next=loads.get(day+1)||0;
    const classKey=meta.gradeId+":"+(member.allocation.stream_id||"");
    const classLoad=classDayLoads.get(classKey)||new Map(),classToday=classLoad.get(day)||0,classAdjacent=(classLoad.get(day-1)||0)+(classLoad.get(day+1)||0);
    const doubleDays=doubleDayLoads.get(classKey)||new Set(),alreadyDouble=doubleDays.has(day)?1:0;
    const periodBalance=slots.reduce((sum,item)=>sum+(periodLoads.get(item.period)||0),0);
    const target=meta.rule?meta.rule.target_sessions_per_day:1;
    const overTarget=Math.max(0,sessionLoad+1-target);
    const scheduledDays=[];
    for(const [value,count] of sessions){if(count>0){const position=meta.dayPosition.get(Number(value));if(position!==undefined)scheduledDays.push(position);}}
    const candidatePosition=meta.dayPosition.get(Number(day));
    const nearestGap=scheduledDays.length?Math.min(...scheduledDays.map(value=>Math.abs(value-candidatePosition))):meta.teachingDays.length;
    const idealGap=meta.teachingDays.length/meta.weeklySessions;
    const spacingPenalty=scheduledDays.length?Math.max(0,idealGap-nearestGap)*3000:0;
    const adjacentRepeat=scheduledDays.some(value=>Math.abs(value-candidatePosition)===1)?1:0;
    const sameClass=classStreamOccupancy.get(String(day)+"|"+meta.gradeId+"|"+meta.streamId)||[];
    const departmentAdjacent=!!meta.departmentId&&sameClass.some(row=>String(row.department_id||"")===meta.departmentId&&(Number(row.period)===Number(slots[0].period)-1||Number(row.period)===Number(slots[slots.length-1].period)+1));
    const departmentPenalty=departmentAdjacent?1000000:0;
    const sequenceBonus=meta.sequences.reduce((bonus,pair)=>{
     const previousArea=sameClass.some(row=>Number(row.period)===Number(slots[0].period)-1&&String(row.learning_area_id)===pair.from_learning_area_id);
     const nextArea=sameClass.some(row=>Number(row.period)===Number(slots[0].period)+slots.length&&String(row.learning_area_id)===pair.to_learning_area_id);
     return bonus+((meta.areaId===pair.to_learning_area_id&&previousArea)||(meta.areaId===pair.from_learning_area_id&&nextArea)?-900:0);
    },0);
    return total+departmentPenalty+sequenceBonus+spacingPenalty+adjacentRepeat*7000+overTarget*2400+sessionLoad*5000+dayLoad*100+(previous+next)*12+classToday*45+classAdjacent*18+alreadyDouble*10000+periodBalance;
   },0);
   candidates.sort((a,b)=>spreadScore(a)-spreadScore(b));
   return candidates;
  };
  const placeAll=remaining=>{
   if(!remaining.length)return true;
   if(++searchNodes>searchLimit||Date.now()>searchDeadline){searchTimedOut=true;return false;}
   let selectedIndex=-1,selectedOptions=null;
   // Re-evaluate a small window for a constrained-first choice. This keeps
   // each search node bounded even when a school has hundreds of sessions.
   const scanCount=Math.min(6,remaining.length);
   for(let i=0;i<scanCount;i++){
    const options=candidateSlots(remaining[i]);
    if(!options.length)continue;
    if(!selectedOptions||options.length<selectedOptions.length||(options.length===selectedOptions.length&&remaining[i].length>remaining[selectedIndex].length)){
     selectedIndex=i;selectedOptions=options;
     if(options.length===1)break;
    }
   }
   // If the sample window is blocked, find the first feasible remaining
   // bundle rather than incorrectly declaring the entire timetable impossible.
   if(selectedIndex<0){
    for(let i=scanCount;i<Math.min(remaining.length,scanCount+12);i++){
     const options=candidateSlots(remaining[i]);
     if(options.length){selectedIndex=i;selectedOptions=options;break;}
     if(Date.now()>searchDeadline){searchTimedOut=true;return false;}
    }
   }
   if(selectedIndex<0)return false;
   const bundle=remaining[selectedIndex],nextRemaining=remaining.slice(0,selectedIndex).concat(remaining.slice(selectedIndex+1));
   for(const slots of selectedOptions){
    const added=[],loadSnapshots=[],classLoadSnapshots=[],doubleSnapshots=[],periodSnapshots=[];
    for(const member of bundle.members){
     const dailyLoad=dailyLoads.get(member.key),dailySessions=dailySessionCounts.get(member.key),day=slots[0].weekday;
     loadSnapshots.push({dailyLoad,day,previous:dailyLoad.get(day)||0,dailySessions,previousSessions:dailySessions.get(day)||0});
     dailyLoad.set(day,(dailyLoad.get(day)||0)+bundle.length);
     dailySessions.set(day,(dailySessions.get(day)||0)+1);
     const classKey=String(member.allocation.grade_level_id)+":"+(member.allocation.stream_id||"");
     let classLoad=classDayLoads.get(classKey);if(!classLoad){classLoad=new Map();classDayLoads.set(classKey,classLoad);}
     classLoadSnapshots.push({classLoad,day,previous:classLoad.get(day)||0});
     classLoad.set(day,(classLoad.get(day)||0)+bundle.length);
     if(bundle.length===2){
      const doubleKey=String(member.allocation.grade_level_id)+":"+(member.allocation.stream_id||"");
      let doubleDays=doubleDayLoads.get(doubleKey);
      if(!doubleDays){doubleDays=new Set();doubleDayLoads.set(doubleKey,doubleDays);}
      doubleSnapshots.push({doubleDays,day,had:doubleDays.has(day)});
      doubleDays.add(day);
     }
     for(let slotIndex=0;slotIndex<slots.length;slotIndex++){
      const slot=slots[slotIndex],item={...member.allocation,...slot,lesson_session_id:member.sessionId,lesson_length:bundle.length,lesson_part:slotIndex+1};
      reserve(item);
      groupPlanned.push(item);added.push(item);
     }
    }
    for(const slot of slots){
     const previous=periodLoads.get(slot.period)||0;
     periodSnapshots.push({period:slot.period,previous});
     periodLoads.set(slot.period,previous+1);
    }
    if(placeAll(nextRemaining))return true;
    for(const snapshot of loadSnapshots){snapshot.dailyLoad.set(snapshot.day,snapshot.previous);snapshot.previousSessions?snapshot.dailySessions.set(snapshot.day,snapshot.previousSessions):snapshot.dailySessions.delete(snapshot.day);}
    for(const snapshot of classLoadSnapshots.slice().reverse())snapshot.classLoad.set(snapshot.day,snapshot.previous);
    for(const snapshot of doubleSnapshots)if(!snapshot.had)snapshot.doubleDays.delete(snapshot.day);
    for(const snapshot of periodSnapshots)snapshot.previous?periodLoads.set(snapshot.period,snapshot.previous):periodLoads.delete(snapshot.period);
    groupPlanned.splice(groupPlanned.length-added.length,added.length);
    for(const item of added)unreserve(item);
    if(searchNodes>searchLimit)break;
   }
   return false;
  };
  // Start the bounded search clock only after all bundle metadata and indexes are prepared.
  // Precomputation is setup work, not time spent exploring timetable placements.
  searchDeadline=Date.now()+2600;
  if(placeAll(bundles))planned.push(...groupPlanned);
  else{
   for(const task of tasks){
    unplaced.push({grade:task.allocation.grade_name,stream:task.allocation.stream_name||"All streams",learningArea:task.allocation.area_name,session:task.sessionIndex+1,lessonPeriods:task.length,requiredWeeklyLessons:task.weekly});
   }
  }
  if(unplaced.length){
   const capacityByClass=new Map();
   for(const allocation of allocations){
    const key=String(allocation.grade_level_id)+":"+String(allocation.stream_id||"");
    if(!capacityByClass.has(key)){
     const profile=scheduleProfileFor(allocation),slots=slotCache.get(profile)||[];
     capacityByClass.set(key,{class:allocation.grade_name,stream:allocation.stream_name||"All streams",availablePeriodsPerWeek:slots.length,teachingDays:new Set(slots.map(slot=>slot.weekday)).size,periodsPerDay:slots.length?slots.length/new Set(slots.map(slot=>slot.weekday)).size:0,expectedLessonPeriods:0,placedLessonPeriods:0,doubleSessionsRequired:0,unplacedLessonPeriods:0});
    }
   }
   const requiredByClass=new Map();
   for(const allocation of allocations){
    const classKey=String(allocation.grade_level_id)+":"+String(allocation.stream_id||"");
    const syncIndex=synchronizedLearningAreas.findIndex(group=>group.grade_level_id===String(allocation.grade_level_id)&&group.learning_area_ids.includes(String(allocation.learning_area_id))&&(!group.stream_ids.length||group.stream_ids.includes(String(allocation.stream_id||""))));
    const requirementKey=syncIndex>=0?"sync:"+syncIndex:"area:"+String(allocation.learning_area_id);
    if(!requiredByClass.has(classKey))requiredByClass.set(classKey,new Map());
    const byRequirement=requiredByClass.get(classKey),prior=byRequirement.get(requirementKey)||{weekly:0,doubles:0};
    prior.weekly=Math.max(prior.weekly,Number(allocation.weekly_lessons)||0);
    prior.doubles=Math.max(prior.doubles,Number(allocation.double_lessons_per_week)||0);
    byRequirement.set(requirementKey,prior);
   }
   for(const [classKey,requirements] of requiredByClass){
    const row=capacityByClass.get(classKey);if(!row)continue;
    for(const requirement of requirements.values()){row.expectedLessonPeriods+=requirement.weekly;row.doubleSessionsRequired+=requirement.doubles;}
   }
   const placedSlots=new Map();
   for(const item of planned){
    const classKey=String(item.grade_level_id)+":"+(item.stream_id||"");
    if(!placedSlots.has(classKey))placedSlots.set(classKey,new Set());
    placedSlots.get(classKey).add(String(item.weekday)+":"+String(item.period));
   }
   for(const [classKey,slots] of placedSlots){const row=capacityByClass.get(classKey);if(row)row.placedLessonPeriods=slots.size;}
   const unplacedByClass=new Map(),unplacedDetailGroups=new Map();
   for(const item of unplaced){
    const allocation=allocations.find(x=>x.grade_name===item.grade&&String(x.stream_name||"All streams")===String(item.stream||"All streams")&&x.area_name===item.learningArea);
    if(!allocation)continue;
    const classKey=String(allocation.grade_level_id)+":"+(allocation.stream_id||"");
    const syncIndex=synchronizedLearningAreas.findIndex(group=>group.grade_level_id===String(allocation.grade_level_id)&&group.learning_area_ids.includes(String(allocation.learning_area_id))&&(!group.stream_ids.length||group.stream_ids.includes(String(allocation.stream_id||""))));
    const requirementKey=syncIndex>=0?"sync:"+syncIndex:"area:"+String(allocation.learning_area_id);
    if(!unplacedByClass.has(classKey))unplacedByClass.set(classKey,new Map());
    const sessionKey=requirementKey+":"+String(item.session),bySession=unplacedByClass.get(classKey);
    bySession.set(sessionKey,Math.max(bySession.get(sessionKey)||0,Number(item.lessonPeriods)||1));
    const detailKey=classKey+":"+sessionKey;
    let detail=unplacedDetailGroups.get(detailKey);
    if(!detail){detail={grade:item.grade,stream:item.stream,learningAreas:new Set(),session:item.session,lessonPeriods:Number(item.lessonPeriods)||1,requiredWeeklyLessons:Number(item.requiredWeeklyLessons)||0};unplacedDetailGroups.set(detailKey,detail);}
    detail.learningAreas.add(item.learningArea);
    detail.lessonPeriods=Math.max(detail.lessonPeriods,Number(item.lessonPeriods)||1);
    detail.requiredWeeklyLessons=Math.max(detail.requiredWeeklyLessons,Number(item.requiredWeeklyLessons)||0);
   }
   for(const [classKey,sessions] of unplacedByClass){const row=capacityByClass.get(classKey);if(row)row.unplacedLessonPeriods=[...sessions.values()].reduce((sum,n)=>sum+n,0);}
   const uniqueUnplacedBlocks=[...unplacedByClass.values()].reduce((sum,sessions)=>sum+sessions.size,0);
   const groupedUnplacedDetails=[...unplacedDetailGroups.values()].map(item=>({grade:item.grade,stream:item.stream,learningArea:[...item.learningAreas].join(" / "),session:item.session,lessonPeriods:item.lessonPeriods,requiredWeeklyLessons:item.requiredWeeklyLessons}));
   return json({ok:false,generated:0,unplaced:uniqueUnplacedBlocks,unplacedAssignments:unplaced.length,solverDiagnostics:{bundleCount:bundles.length,taskCount:tasks.length,searchNodes,searchLimit,elapsedMs:Date.now()-searchStartedAt,searchTimedOut},capacityDiagnostics:[...capacityByClass.values()].map(row=>({...row,remainingPeriods:row.availablePeriodsPerWeek-row.expectedLessonPeriods})),details:groupedUnplacedDetails.slice(0,30),capacityNote:"Learning areas configured in the same simultaneous block share timetable periods. The weekly capacity total counts the highest weekly requirement in each shared block, not the sum of its learning areas. A double lesson is one consecutive block occupying two periods.",error:searchTimedOut?"Timetable planning reached its safe search-time limit before every lesson could be placed. No timetable entries were saved. Review the class-by-class capacity report and unplaced learning areas, then generate one class at a time or simplify conflicting simultaneous/double-lesson settings.":"Navstar could not place every required lesson within the available class and teacher periods. No timetable entries were saved. Review the class-by-class capacity report and unplaced learning areas below, then reduce conflicts or generate one class at a time."},409);
  }
  const mergedLearningAreas=(Array.isArray(savedTimetablePreferences.merged_learning_areas)?savedTimetablePreferences.merged_learning_areas:[]).map(group=>({grade_level_id:String(group?.grade_level_id||""),learning_area_ids:[...new Set((Array.isArray(group?.learning_area_ids)?group.learning_area_ids:[]).map(String).filter(Boolean))],stream_ids:[...new Set((Array.isArray(group?.stream_ids)?group.stream_ids:[]).map(String).filter(Boolean))]})).filter(group=>group.grade_level_id&&group.learning_area_ids.length);const runId=id();pendingRunId=runId;const config={generation_scope:generationScope,target_grade_level_id:targetGradeId||null,combined_class_timetable:combinedClassTimetable,parallel_subject_groups:parallelGroups,synchronized_learning_areas:synchronizedLearningAreas,merged_learning_areas:mergedLearningAreas,weekly_requirements:"from_learning_areas",stage_schedules:stageSchedules};
  const staffCodeById=new Map([...new Set(allocations.map(x=>String(x.staff_id||"").trim()).filter(Boolean))].map((staffId,index)=>[staffId,"T"+String(index+1).padStart(2,"0")]));
  const snapshot=planned.map(x=>({grade_level_id:x.grade_level_id,grade_name:x.grade_name,stream_id:x.stream_id||null,stream_name:x.stream_name||"All streams",schedule_profile:scheduleProfileFor(x),period:x.period,learning_area_id:x.learning_area_id,learning_area:x.area_name,staff_id:x.staff_id,teacher:x.teacher_name||x.user_id||x.staff_id||"Unassigned",teacher_code:x.staff_number||(x.staff_id?staffCodeById.get(String(x.staff_id))||"":""),lesson_session_id:x.lesson_session_id,lesson_length:x.lesson_length||1,lesson_part:x.lesson_part||1,weekday:x.weekday,start_time:x.start_time,end_time:x.end_time,room:x.room||""}));
  // Stage the new run and its entries in bounded batches. Keep the currently published timetable
  // untouched until every new row has been written successfully.
  const insertStatements=[env.DB.prepare("INSERT INTO timetable_generation_runs(id,school_id,academic_year_id,term_id,config_json,created_by,entries_json) VALUES(?,?,?,?,?,?,?)").bind(runId,schoolId,yearId,termId,JSON.stringify(config),actor.id,JSON.stringify(snapshot))];
  for(let offset=0;offset<planned.length;offset+=5){
   const chunk=planned.slice(offset,offset+5),values=[];
   for(const x of chunk)values.push(id(),schoolId,yearId,termId,x.grade_level_id,x.stream_id,x.learning_area_id,x.staff_id,x.weekday,x.start_time,x.end_time,runId,x.lesson_session_id,x.lesson_length||1,x.lesson_part||1);
   const sql="INSERT INTO timetable_entries(id,school_id,academic_year_id,term_id,grade_level_id,stream_id,learning_area_id,staff_id,weekday,start_time,end_time,room,generated_run_id,lesson_session_id,lesson_length,lesson_part) VALUES "+Array(chunk.length).fill("(?,?,?,?,?,?,?,?,?,?,?,NULL,?,?,?,?)").join(",");
   insertStatements.push(env.DB.prepare(sql).bind(...values));
  }
  for(let offset=0;offset<insertStatements.length;offset+=40)await env.DB.batch(insertStatements.slice(offset,offset+40));
  // Publish atomically only after all new timetable rows are safely staged.
  const cleanupStatements=[];
  if(generationScope==="school"){
   cleanupStatements.push(env.DB.prepare("DELETE FROM timetable_entries WHERE school_id=? AND academic_year_id=? AND (term_id IS ? OR term_id IS NULL) AND generated_run_id IS NOT ?").bind(schoolId,yearId,termId,runId));
   cleanupStatements.push(env.DB.prepare("DELETE FROM timetable_generation_runs WHERE school_id=? AND academic_year_id=? AND (term_id IS ? OR term_id IS NULL) AND id<>?").bind(schoolId,yearId,termId,runId));
  }else{
   cleanupStatements.push(env.DB.prepare("DELETE FROM timetable_entries WHERE school_id=? AND academic_year_id=? AND grade_level_id=? AND (term_id IS ? OR term_id IS NULL) AND generated_run_id IS NOT ?").bind(schoolId,yearId,targetGradeId,termId,runId));
   for(const run of scopedRuns){const remaining=run.entries.filter(entry=>String(entry.grade_level_id)!==String(targetGradeId));if(remaining.length)cleanupStatements.push(env.DB.prepare("UPDATE timetable_generation_runs SET entries_json=? WHERE id=? AND school_id=?").bind(JSON.stringify(remaining),run.id,schoolId));else cleanupStatements.push(env.DB.prepare("DELETE FROM timetable_generation_runs WHERE id=? AND school_id=?").bind(run.id,schoolId));}
  }
  if(cleanupStatements.length)await env.DB.batch(cleanupStatements);
  const occupiedPeriods=new Set(planned.map(x=>String(x.grade_level_id)+":"+(x.stream_id||"")+":"+String(x.weekday)+":"+String(x.period))).size;
  return json({ok:true,runId,generated:occupiedPeriods,lessonAssignments:planned.length,periodsPerDay:Math.max(...Object.values(stageSchedules).map(x=>buildSlots(x).length/x.days.length)),stageSchedules:Object.keys(stageSchedules),schoolDayEnds:"stage-specific",classes:new Set(planned.map(x=>x.grade_level_id+":"+(x.stream_id||""))).size,streams:new Set(planned.map(x=>x.stream_id).filter(Boolean)).size,teachers:new Set(planned.map(x=>x.staff_id).filter(Boolean)).size,message:occupiedPeriods+" occupied class timetable periods generated from the school curriculum. Simultaneous learning areas sharing a period are counted once. The selected timetable has been replaced; allocated-teacher and class collision checks passed."},201);
 }catch(e){if(pendingRunId){try{await env.DB.batch([env.DB.prepare("DELETE FROM timetable_entries WHERE generated_run_id=? AND school_id=?").bind(pendingRunId,schoolId),env.DB.prepare("DELETE FROM timetable_generation_runs WHERE id=? AND school_id=?").bind(pendingRunId,schoolId)])}catch(cleanupError){console.error("Timetable staging cleanup",cleanupError)}}console.error("Automatic timetable generation",e);return json({ok:false,error:"Automatic timetable generation failed: "+String(e?.message||"Unexpected server error").slice(0,500)+". The previous published timetable was preserved; no partial new timetable was published."},500)}
}
