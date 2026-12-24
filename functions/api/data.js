import { getAuthenticatedSession } from "./auth.js";
import { syncSchoolLearningAreas, syncSchoolCurricula } from "./schools.js";

const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
const id=()=>crypto.randomUUID();
// Coalesce tenant catalogue reconciliation and avoid repeating its read/write
// batches on every dashboard request. A short TTL still picks up Super Admin
// catalogue changes promptly; cache keys include the exact school curriculum.
const catalogueSyncCache=new Map();
async function cachedCatalogueSync(key,work){
 const now=Date.now(),hit=catalogueSyncCache.get(key);
 if(hit&&hit.expires>now)return hit.promise;
 const promise=Promise.resolve().then(work).catch(error=>{catalogueSyncCache.delete(key);throw error;});
 catalogueSyncCache.set(key,{promise,expires:now+30000});
 if(catalogueSyncCache.size>300){const first=catalogueSyncCache.keys().next().value;if(first)catalogueSyncCache.delete(first)}
 return promise;
}
const clean=v=>typeof v==="string"?v.trim():v;
const resources={
  plans:{table:"subscription_plans",scope:false,fields:["plan_code","name","description","billing_model","rate_kes","max_learners","storage_gb","ai_credits","onboarding_fee_kes","grace_period_days","learner_count_basis","capabilities_json","school_levels_json","payment_methods_json","is_active"],required:["plan_code","name","billing_model"]},
  subscriptions:{table:"school_subscriptions",scope:true,fields:["plan_id","billing_model_override","rate_override_kes","learner_count","learner_count_basis","discount_percent","contract_start_date","next_due_date","preferred_payment_method","payment_terms","payment_plan","billing_cycle","last_payment_confirmed_at","paid_modules_json","module_amounts_json","status","estimated_amount_kes"],required:["school_id"],refs:{plan_id:"subscription_plans"}},
  invoices:{table:"invoices",scope:true,fields:["subscription_id","invoice_number","currency","subtotal","discount","tax","total","amount_paid","status","issue_date","due_date"],required:["school_id","invoice_number"],refs:{subscription_id:"school_subscriptions"}},
  payments:{table:"payments",scope:true,fields:["invoice_id","amount","currency","method","provider_reference","status","received_at","recorded_by"],required:["school_id","amount","method"],refs:{invoice_id:"invoices"}},
  years:{table:"academic_years",scope:true,fields:["name","start_date","end_date","status"],required:["school_id","name","start_date","end_date"]},
  terms:{table:"terms",scope:true,fields:["academic_year_id","name","start_date","end_date","status"],required:["school_id","academic_year_id","name","start_date","end_date"],refs:{academic_year_id:"academic_years"}},
  grades:{table:"grade_levels",scope:true,fields:["curriculum","stage_code","stage_name","stage_order","school_level","is_active"],required:["school_id","stage_code","stage_name"]},
  streams:{table:"streams",scope:true,fields:["grade_level_id","name","capacity","classroom","status","pathway_mode","pathway","pathways_json"],required:["school_id","grade_level_id","name"],refs:{grade_level_id:"grade_levels"}},
  "learning-areas":{table:"learning_areas",scope:true,fields:["curriculum","code","catalogue_id","name","stage_code","pathway","is_active","subject_type","is_mandatory","weekly_lessons","double_lessons_per_week","source_template","catalogue_code","school_customized","department_id"],required:["school_id","name"]},
  "learner-learning-areas":{table:"learner_learning_areas",scope:true,fields:["enrollment_id","learner_id","learning_area_id","selection_type","selected_by","status"],required:["school_id","enrollment_id","learner_id","learning_area_id"],refs:{enrollment_id:"learner_enrollments",learner_id:"learners",learning_area_id:"learning_areas"}},
  staff:{table:"staff_profiles",scope:true,fields:["user_id","staff_number","department","employment_type","employment_status","hire_date","profile_json","is_teacher"],required:["school_id"],refs:{user_id:"users"}},
  "staff-learning-areas":{table:"staff_learning_areas",scope:true,fields:["staff_id","curriculum","stage_code","learning_area_code","learning_area_name","status"],required:["school_id","staff_id","curriculum","learning_area_code","learning_area_name"],refs:{staff_id:"staff_profiles"}},
  departments:{table:"school_departments",scope:true,fields:["name","code","description","head_staff_id","status"],required:["school_id","name"],refs:{head_staff_id:"staff_profiles"}},
  classes:{table:"classes",scope:true,fields:["academic_year_id","grade_level_id","stream_id","class_teacher_staff_id","capacity","room","status"],required:["school_id","academic_year_id","grade_level_id","stream_id"],refs:{academic_year_id:"academic_years",grade_level_id:"grade_levels",stream_id:"streams",class_teacher_staff_id:"staff_profiles"}},
  learners:{table:"learners",scope:true,fields:["admission_number","assessment_number","upi_number","nemis_number","first_name","middle_name","last_name","gender","date_of_birth","status","pathway","profile_json"],required:["school_id","admission_number","first_name","last_name"]},
  enrollments:{table:"learner_enrollments",scope:true,fields:["learner_id","academic_year_id","grade_level_id","stream_id","status","enrolled_at"],required:["school_id","learner_id","academic_year_id","grade_level_id"],refs:{learner_id:"learners",academic_year_id:"academic_years",grade_level_id:"grade_levels",stream_id:"streams"}},
  guardians:{table:"guardians",scope:true,fields:["user_id","title","full_name","phone","email","relationship","national_id","occupation","postal_address","is_primary"],required:["school_id","full_name"],refs:{user_id:"users"}},
  "school-events":{table:"school_calendar_events",scope:true,fields:["title","description","event_type","start_at","end_at","audience","reminder_minutes","reminder_sent_at","created_by","status"],required:["school_id","title","start_at"],refs:{created_by:"users"}},
  "teacher-allocations":{table:"teacher_allocations",scope:true,fields:["staff_id","academic_year_id","term_id","grade_level_id","stream_id","learning_area_id","pathway"],required:["school_id","staff_id","academic_year_id","grade_level_id","learning_area_id"],refs:{staff_id:"staff_profiles",academic_year_id:"academic_years",term_id:"terms",grade_level_id:"grade_levels",stream_id:"streams",learning_area_id:"learning_areas"}},
  transfers:{table:"learner_transfers",scope:true,fields:["learner_id","from_enrollment_id","to_enrollment_id","reason"],required:["school_id","learner_id"],refs:{learner_id:"learners",from_enrollment_id:"learner_enrollments",to_enrollment_id:"learner_enrollments"}},
  assessments:{table:"assessments",scope:true,fields:["academic_year_id","term_id","grade_level_id","stream_id","learning_area_id","title","assessment_number","examination_session","assessment_type","max_score","weight","pathway","due_date","assessment_date","start_time","end_time","mark_submission_deadline","status"],required:["school_id","academic_year_id","grade_level_id","learning_area_id","title"],refs:{academic_year_id:"academic_years",term_id:"terms",grade_level_id:"grade_levels",stream_id:"streams",learning_area_id:"learning_areas"}},
  "assessment-results":{table:"assessment_results",scope:true,fields:["assessment_id","learner_id","score","grade","feedback","status"],required:["school_id","assessment_id","learner_id"],refs:{assessment_id:"assessments",learner_id:"learners"}},
  "competency-frameworks":{table:"competency_frameworks",scope:true,fields:["curriculum","grade_level_id","learning_area_id","name","description","levels_json","status"],required:["school_id","curriculum","name"],refs:{grade_level_id:"grade_levels",learning_area_id:"learning_areas"}},
  "rubric-criteria":{table:"rubric_criteria",scope:true,fields:["framework_id","criterion","description","weight","sort_order","is_active"],required:["school_id","framework_id","criterion"],refs:{framework_id:"competency_frameworks"}},
  "competency-assessments":{table:"competency_assessments",scope:true,fields:["academic_year_id","term_id","grade_level_id","stream_id","learning_area_id","framework_id","title","assessment_date","status"],required:["school_id","academic_year_id","grade_level_id","learning_area_id","framework_id","title"],refs:{academic_year_id:"academic_years",term_id:"terms",grade_level_id:"grade_levels",stream_id:"streams",learning_area_id:"learning_areas",framework_id:"competency_frameworks"}},
  "competency-observations":{table:"competency_observations",scope:true,fields:["competency_assessment_id","learner_id","criterion_id","achievement_level","evidence","next_steps","status","assessed_by"],required:["school_id","competency_assessment_id","learner_id","criterion_id","achievement_level"],refs:{competency_assessment_id:"competency_assessments",learner_id:"learners",criterion_id:"rubric_criteria"}},
  "grading-schemes":{table:"grading_schemes",scope:true,fields:["curriculum","stage_code","level_key","name","description","is_active"],required:["school_id","name"]},
  "grade-boundaries":{table:"grade_boundaries",scope:true,fields:["scheme_id","label","min_score","max_score","points","descriptor","rubric","remark"],required:["school_id","scheme_id","label","min_score","max_score"],refs:{scheme_id:"grading_schemes"}},
  "attendance-sessions":{table:"attendance_sessions",scope:true,fields:["academic_year_id","term_id","grade_level_id","stream_id","attendance_date","session_name","status"],required:["school_id","academic_year_id","grade_level_id","attendance_date"],refs:{academic_year_id:"academic_years",term_id:"terms",grade_level_id:"grade_levels",stream_id:"streams"}},
  "attendance-records":{table:"attendance_records",scope:true,fields:["session_id","learner_id","attendance_status","notes"],required:["school_id","session_id","learner_id","attendance_status"],refs:{session_id:"attendance_sessions",learner_id:"learners"}},
  timetable:{table:"timetable_entries",scope:true,fields:["academic_year_id","term_id","grade_level_id","stream_id","learning_area_id","staff_id","weekday","start_time","end_time","room"],required:["school_id","academic_year_id","grade_level_id","learning_area_id","weekday","start_time","end_time"],refs:{academic_year_id:"academic_years",term_id:"terms",grade_level_id:"grade_levels",stream_id:"streams",learning_area_id:"learning_areas",staff_id:"staff_profiles"}},
  "fee-structures":{table:"fee_structures",scope:true,fields:["name","grade_level_id","amount","currency","frequency","due_date","is_active","learner_category","payment_timing","allow_partial_payments"],required:["school_id","name","amount"],refs:{grade_level_id:"grade_levels"}},
  "learner-fee-accounts":{table:"learner_fee_accounts",scope:true,fields:["learner_id","fee_structure_id","academic_year_id","amount_due","amount_paid","balance","status","adjustment_total","adjustment_note","last_adjusted_by"],required:["school_id","learner_id","fee_structure_id"],refs:{learner_id:"learners",fee_structure_id:"fee_structures",academic_year_id:"academic_years"}},
  "fee-adjustments":{table:"fee_adjustments",scope:true,fields:["learner_fee_account_id","adjustment_type","amount","reason","adjusted_by"],required:["school_id","learner_fee_account_id","adjustment_type","amount","reason"],refs:{learner_fee_account_id:"learner_fee_accounts"}},
  "promotion-policies":{table:"learner_promotion_policies",scope:true,fields:["from_grade_id","to_grade_id","minimum_average","require_all_subjects_passed","is_active","updated_by"],required:["school_id","from_grade_id","to_grade_id","minimum_average"],refs:{from_grade_id:"grade_levels",to_grade_id:"grade_levels"}},
  "promotion-history":{table:"learner_promotion_history",scope:true,readOnly:true,fields:[]},
  "finance-transactions":{table:"finance_transactions",scope:true,fields:["transaction_type","category","description","amount","transaction_date","payment_method","reference"],required:["school_id","transaction_type","category","amount","transaction_date"]},
  inventory:{table:"inventory_items",scope:true,fields:["sku","name","category","unit","quantity","reorder_level","unit_cost","status"],required:["school_id","name"]},
  "inventory-movements":{table:"inventory_movements",scope:true,fields:["item_id","movement_type","quantity","reason","reference"],required:["school_id","item_id","movement_type","quantity"],refs:{item_id:"inventory_items"}},
  "library-books":{table:"library_books",scope:true,fields:["isbn","accession_number","title","author","publisher","category","copies_total","copies_available","status"],required:["school_id","title"]},
  "library-loans":{table:"library_loans",scope:true,fields:["book_id","learner_id","staff_id","issued_at","due_at","returned_at","status","fine_amount"],required:["school_id","book_id","issued_at","due_at"],refs:{book_id:"library_books",learner_id:"learners",staff_id:"staff_profiles"}},
  "transport-routes":{table:"transport_routes",scope:true,fields:["route_name","vehicle_registration","driver_name","driver_phone","capacity","pickup_points_json","status"],required:["school_id","route_name"]},
  "transport-assignments":{table:"transport_assignments",scope:true,fields:["route_id","learner_id","pickup_point","effective_from","effective_to"],required:["school_id","route_id","learner_id"],refs:{route_id:"transport_routes",learner_id:"learners"}},
  "boarding-houses":{table:"boarding_houses",scope:true,fields:["name","house_type","capacity","supervisor_staff_id","status"],required:["school_id","name"],refs:{supervisor_staff_id:"staff_profiles"}},
  "boarding-rooms":{table:"boarding_rooms",scope:true,fields:["house_id","room_number","capacity","status"],required:["school_id","house_id","room_number","capacity"],refs:{house_id:"boarding_houses"}},
  "boarding-allocations":{table:"boarding_allocations",scope:true,fields:["house_id","learner_id","room_number","bed_number","start_date","end_date","status"],required:["school_id","house_id","learner_id"],refs:{house_id:"boarding_houses",learner_id:"learners"}},
  payroll:{table:"payroll_records",scope:true,fields:["staff_id","pay_period","basic_pay","allowances","deductions","net_pay","status","paid_at"],required:["school_id","staff_id","pay_period"],refs:{staff_id:"staff_profiles"}},
  regions:{table:"platform_regions",scope:false,fields:["region_name","counties_json","is_active"],required:["region_name"]},
  "ai-usage":{table:"ai_usage_ledger",scope:false,fields:["school_id","user_id","service","credits_used","usage_details_json"],required:["service"]},
  integrations:{table:"integration_connections",scope:false,fields:["school_id","provider","display_name","status","config_json","last_sync_at"],required:["provider","display_name"]},
  "report-cards":{table:"report_cards",scope:true,fields:["learner_id","academic_year_id","term_id","report_data_json","status","published_at"],required:["school_id","learner_id","academic_year_id"],refs:{learner_id:"learners",academic_year_id:"academic_years",term_id:"terms"}},
  discipline:{table:"learner_discipline_records",scope:true,fields:["learner_id","incident_date","category","description","action_taken"],required:["school_id","learner_id","incident_date","description"],refs:{learner_id:"learners"}},
  "platform-users":{table:"users",scope:false,readOnly:true,fields:[]},
  analytics:{table:"schools",scope:false,readOnly:true,fields:[]},
  announcements:{table:"announcements",scope:false,fields:["school_id","title","body","audience","channel","status","scheduled_at","published_at"],required:["title","body"]},
  settings:{table:"platform_settings",scope:false,fields:["setting_key","setting_value"],required:["setting_key","setting_value"]},
  audit:{table:"audit_logs",scope:false,readOnly:true,fields:[]}
};
const scopedTables=new Set(["academic_years","grade_levels","learning_areas","staff_profiles","learners","guardians"]);
async function auth(request,env){
  if(!env.DB)return {error:json({ok:false,error:"Database connection is unavailable."},503)};
  const user=await getAuthenticatedSession(request,env);
  return user?{user}:{error:json({ok:false,error:"A valid active account session is required."},401)};
}
const boardingResource=name=>["boarding-houses","boarding-rooms","boarding-allocations"].includes(name);
function boardingFeatureEnabled(user){
  if(user?.is_super_admin)return true;
  const modules=Array.isArray(user?.modules)?user.modules:[];
  return ["boarding","both"].includes(String(user?.boardingType||"day").toLowerCase())||
    modules.some(module=>String(module).trim().toLowerCase()==="boarding");
}
function enforceBoardingFeature(user,name){
  return !boardingResource(name)||boardingFeatureEnabled(user)?null:
    json({ok:false,error:"Boarding is not enabled for this school. Ask Navstar Super Admin to enable Boarding or Both in the school configuration."},403);
}
const permissionFor=(name,write=false)=>{
  if(["plans","regions","platform-users","analytics","settings","audit","ai-usage","integrations"].includes(name))return "platform.manage";
  if(name==="subscriptions")return write?"platform.manage":"school.settings.manage";
  if(["invoices","payments"].includes(name))return write?"platform.manage":"finance.view";
  if(name==="grade-boundaries")return "academics.manage";
  if(name==="school-events")return write?"school.settings.manage":"timetable.view";
  if(name==="classes")return "classes.manage";
  if(["years","terms","grades","streams","learning-areas","grading-schemes"].includes(name))return write?"academics.manage":(["years","terms","grades","streams","learning-areas"].includes(name)?"assessments.view":"academics.manage");
  if(name==="learner-learning-areas")return write?"learner.learning.areas.manage":"learners.view";
  if(["staff","staff-learning-areas"].includes(name))return "staff.manage";
  if(name==="departments")return "staff.manage";
  if(["learners","enrollments","guardians","transfers"].includes(name))return write?"learners.manage":"learners.view";
  if(name==="teacher-allocations")return "allocations.manage";
  if(["competency-frameworks","rubric-criteria"].includes(name))return write?"academics.manage":"assessments.view";
  if(["assessments","assessment-results","competency-assessments","competency-observations"].includes(name))return write?"assessments.manage":"assessments.view";
  if(["attendance-sessions","attendance-records"].includes(name))return write?"attendance.manage":"attendance.view";
  if(name==="timetable")return write?"academics.manage":"timetable.view";
  if(["fee-structures","learner-fee-accounts","finance-transactions","fee-adjustments"].includes(name))return write?"finance.manage":"finance.view";
  if(name==="promotion-policies")return write?"learners.manage":"learners.view";
  if(name==="promotion-history")return "learners.view";
  if(["inventory","inventory-movements"].includes(name))return "inventory.manage";
  if(["library-books","library-loans"].includes(name))return "library.manage";
  if(["transport-routes","transport-assignments","boarding-houses","boarding-rooms","boarding-allocations"].includes(name))return "school.settings.manage";
  if(name==="payroll")return write?"hr.manage":"hr.view";
  if(name==="report-cards")return write?"academics.manage":"reports.view";
  if(name==="discipline")return "discipline.manage";
  if(name==="announcements")return "school.settings.manage";
  return null;
};
function allowed(user,permission){
  if(user.is_super_admin)return true;
  if(!user.school_id||!permission||permission==="platform.manage")return false;
  if(permission==="reports.view"&&user.permissions.includes("academics.manage"))return true;
  if(permission==="learner.learning.areas.manage")return user.permissions.includes("academics.manage")||user.permissions.includes("allocations.manage");
  return user.permissions.includes(permission);
}
async function schoolScope(request,user,cfg){
  if(!cfg.scope)return user.is_super_admin?{schoolId:null}: {error:json({ok:false,error:"This platform resource is restricted to Super Admin."},403)};
  const requested=new URL(request.url).searchParams.get("schoolId")||"";
  const schoolId=user.is_super_admin?requested:user.school_id;
  if(!schoolId)return {error:json({ok:false,error:"schoolId is required for school records."},400)};
  if(!user.is_super_admin&&requested&&requested!==user.school_id)return {error:json({ok:false,error:"You cannot access another school's workspace."},403)};
  return {schoolId};
}
function teacherLimited(user){const roles=(user.role_keys||[user.role_key]).map(r=>String(r||"").toLowerCase());const leadership=["admin","school_admin","school_administrator","school_owner","principal","headteacher","deputy_headteacher","deputy_principal","director_of_studies","deputy_director_of_studies","super_admin"];return !user.is_super_admin&&!roles.some(r=>leadership.includes(r))}

async function validateCompetencyRecord(db,name,schoolId,values,user){
 const one=async(table,recordId)=>recordId?db.prepare("SELECT * FROM "+table+" WHERE id=? AND school_id=?").bind(recordId,schoolId).first():null;
 if(name==="competency-frameworks"){
  const grade=values.grade_level_id?await one("grade_levels",values.grade_level_id):null,area=values.learning_area_id?await one("learning_areas",values.learning_area_id):null;
  if(values.grade_level_id&&!grade)return "Choose a grade belonging to this school.";
  if(values.learning_area_id&&!area)return "Choose a learning area belonging to this school.";
  if(grade&&grade.curriculum!==values.curriculum)return "The rubric curriculum must match its selected grade.";
  if(area&&area.curriculum!==values.curriculum)return "The rubric curriculum must match its selected learning area.";
  let levels=[];try{levels=JSON.parse(values.levels_json||"[]")}catch{}
  if(!Array.isArray(levels)||levels.length<2||levels.length>8||levels.some(x=>!String(x.label||"").trim()))return "Configure between 2 and 8 achievement levels, each with a label.";
 }
 if(name==="rubric-criteria"&&!await one("competency_frameworks",values.framework_id))return "The selected rubric framework does not belong to this school.";
 if(name==="competency-assessments"){
  const [year,grade,area,framework]=await Promise.all([one("academic_years",values.academic_year_id),one("grade_levels",values.grade_level_id),one("learning_areas",values.learning_area_id),one("competency_frameworks",values.framework_id)]);
  if(!year||!grade||!area||!framework)return "Select an academic year, grade, learning area and rubric from this school.";
  if(values.term_id){const term=await one("terms",values.term_id);if(!term||term.academic_year_id!==year.id)return "The selected term must belong to the selected academic year."}
  if(grade.curriculum!==framework.curriculum)return "The rubric curriculum does not match this class curriculum.";
  if(framework.grade_level_id&&framework.grade_level_id!==grade.id)return "This rubric is configured for a different grade.";
  if(framework.learning_area_id&&framework.learning_area_id!==area.id)return "This rubric is configured for a different learning area.";
  if(area.curriculum!==grade.curriculum)return "The learning area and class must use the same curriculum.";
  if(values.stream_id){const stream=await one("streams",values.stream_id);if(!stream||stream.grade_level_id!==grade.id)return "Choose a stream linked to the selected grade."}
 }
 if(name==="competency-observations"){
  const [assessment,learner,criterion]=await Promise.all([one("competency_assessments",values.competency_assessment_id),one("learners",values.learner_id),one("rubric_criteria",values.criterion_id)]);
  if(!assessment||!learner||!criterion)return "The learner, rubric criterion and competency assessment must belong to this school.";
  const framework=await one("competency-frameworks",assessment.framework_id);
  if(criterion.framework_id!==assessment.framework_id)return "This criterion belongs to a different rubric.";
  let levels=[];try{levels=JSON.parse(framework?.levels_json||"[]")}catch{}
  if(!levels.some(x=>String(x.label)===String(values.achievement_level)))return "Choose an achievement level defined in the selected rubric.";
  const enrolled=await db.prepare("SELECT 1 FROM learner_enrollments WHERE school_id=? AND learner_id=? AND academic_year_id=? AND grade_level_id=? AND (stream_id IS ? OR stream_id=?) AND status='active' LIMIT 1").bind(schoolId,learner.id,assessment.academic_year_id,assessment.grade_level_id,assessment.stream_id||null,assessment.stream_id||null).first();
  if(!enrolled)return "The learner is not actively enrolled in this assessment class and stream.";
  values.assessed_by=user.id;
 }
 return null;
}

async function ensureGradeBoundaryScope(db){
 const info=await db.prepare("PRAGMA table_info(grade_boundaries)").all();
 if(!(info.results||[]).some(x=>x.name==="school_id"))await db.prepare("ALTER TABLE grade_boundaries ADD COLUMN school_id TEXT REFERENCES schools(id) ON DELETE CASCADE").run();
 await db.prepare("UPDATE grade_boundaries SET school_id=(SELECT school_id FROM grading_schemes WHERE grading_schemes.id=grade_boundaries.scheme_id) WHERE school_id IS NULL").run();
}
async function validateAssessmentLearner(db,schoolId,assessmentId,learnerId){
 const assessment=await db.prepare("SELECT a.academic_year_id,a.term_id,a.grade_level_id,a.stream_id,a.learning_area_id,a.pathway,a.max_score,la.is_mandatory,la.subject_type FROM assessments a JOIN learning_areas la ON la.id=a.learning_area_id AND la.school_id=a.school_id WHERE a.id=? AND a.school_id=?").bind(assessmentId,schoolId).first();
 if(!assessment)return {error:"The selected examination or learning area does not belong to this school."};
 if(String(assessment.subject_type||"").toLowerCase()==="co-curricular")return {error:"This is a co-curricular learning area and does not receive examination marks."};
 const enrollment=await db.prepare("SELECT le.id,l.pathway FROM learner_enrollments le JOIN learners l ON l.id=le.learner_id AND l.school_id=le.school_id WHERE le.school_id=? AND le.learner_id=? AND le.academic_year_id=? AND le.grade_level_id=? AND (? IS NULL OR le.stream_id=?) AND le.status='active' AND (? IS NULL OR l.pathway=?) LIMIT 1").bind(schoolId,learnerId,assessment.academic_year_id,assessment.grade_level_id,assessment.stream_id||null,assessment.stream_id||null,assessment.pathway||null,assessment.pathway||null).first();
 if(!enrollment)return {error:"This learner is not actively enrolled in the selected class and stream for this examination."};
 const selection=await db.prepare("SELECT status FROM learner_learning_areas WHERE school_id=? AND enrollment_id=? AND learner_id=? AND learning_area_id=? LIMIT 1").bind(schoolId,enrollment.id,learnerId,assessment.learning_area_id).first();
 const mandatory=Number(assessment.is_mandatory)===1||String(assessment.subject_type||"").toLowerCase()==="mandatory";
 if(!selection||!["active","completed"].includes(String(selection.status||"").toLowerCase()))if(!mandatory)return {error:"This learner is not enrolled in this learning area. Do not enter marks for a subject the learner does not take."};
 return {assessment,enrollment};
}
async function validateTeacherWrite(db,user,name,values){
 if(!teacherLimited(user))return null;
 const staff=await db.prepare("SELECT id FROM staff_profiles WHERE user_id=? AND school_id=? AND employment_status='active'").bind(user.id,user.school_id).first();
 if(!staff)return "Your staff profile is not active.";
 let year=values.academic_year_id,term=values.term_id,grade=values.grade_level_id,stream=values.stream_id,area=values.learning_area_id,pathway=values.pathway;
 if(name==="competency-assessments"){year=values.academic_year_id;term=values.term_id;grade=values.grade_level_id;stream=values.stream_id;area=values.learning_area_id;}
 if(name==="assessment-results"||name==="competency-observations"){
  const isCompetency=name==="competency-observations";const a=await db.prepare("SELECT academic_year_id,term_id,grade_level_id,stream_id,learning_area_id"+(isCompetency?"":",pathway")+" FROM "+(isCompetency?"competency_assessments":"assessments")+" WHERE id=? AND school_id=?").bind(isCompetency?values.competency_assessment_id:values.assessment_id,user.school_id).first();
  if(!a)return "The assessment is not available in your school.";
  year=a.academic_year_id;term=a.term_id;grade=a.grade_level_id;stream=a.stream_id;area=a.learning_area_id;pathway=a.pathway;
  if(isCompetency){const learner=await db.prepare("SELECT pathway FROM learners WHERE id=? AND school_id=?").bind(values.learner_id,user.school_id).first();pathway=learner?.pathway??null;}
  const enrolled=await db.prepare("SELECT le.stream_id FROM learner_enrollments le JOIN learners l ON l.id=le.learner_id AND l.school_id=le.school_id WHERE le.learner_id=? AND le.school_id=? AND le.academic_year_id=? AND le.grade_level_id=? AND (? IS NULL OR le.stream_id=?) AND le.status='active' AND (? IS NULL OR l.pathway=?) LIMIT 1").bind(values.learner_id,user.school_id,year,grade,stream||null,stream||null,pathway,pathway).first();
  if(!enrolled)return "The learner is not actively enrolled in the selected class or pathway for this examination.";stream=enrolled.stream_id||null;if(name==="assessment-results"&&!stream)return "Teacher marks can only be entered for a stream-specific assessment. Select a stream from your teaching allocation.";
  if(!isCompetency){const eligible=await validateAssessmentLearner(db,user.school_id,values.assessment_id,values.learner_id);if(eligible.error)return eligible.error;}
 }
 if(name==="attendance-records"){
  const a=await db.prepare("SELECT academic_year_id,term_id,grade_level_id,stream_id FROM attendance_sessions WHERE id=? AND school_id=?").bind(values.session_id,user.school_id).first();
  if(!a)return "The attendance session is not available in your school.";
  year=a.academic_year_id;term=a.term_id;grade=a.grade_level_id;stream=a.stream_id;area=null;pathway=undefined;
  const enrolled=await db.prepare("SELECT 1 FROM learner_enrollments WHERE learner_id=? AND school_id=? AND academic_year_id=? AND grade_level_id=? AND (stream_id IS ? OR stream_id=?) AND status='active'").bind(values.learner_id,user.school_id,year,grade,stream,stream).first();
  if(!enrolled)return "The learner is not enrolled in the class for this attendance session.";
 }
 if(!year||!grade)return "Academic year and grade are required for your allocated teaching scope.";
 
 let sql="SELECT 1 FROM teacher_allocations ta WHERE ta.school_id=? AND ta.staff_id=? AND ta.academic_year_id=? AND ta.grade_level_id=? AND "+"(ta.stream_id IS NULL OR ta.stream_id IS ? OR ta.stream_id=?)"+" AND (ta.term_id IS NULL OR ta.term_id=?)";
 const args=[user.school_id,staff.id,year,grade,stream,stream,term??null];
 if(pathway!==undefined){sql+=" AND (ta.pathway IS NULL OR ta.pathway=?)";args.push(pathway??null)}
 if(area){sql+=" AND ta.learning_area_id=?";args.push(area)}
 const allocation=await db.prepare(sql+" LIMIT 1").bind(...args).first();
 return allocation?null:"This action is outside your assigned academic year, term, grade, stream, learning area or pathway.";
}
function teacherFilter(name,user){
 if(!teacherLimited(user))return "";
 const staff="EXISTS (SELECT 1 FROM staff_profiles sp JOIN teacher_allocations ta ON ta.staff_id=sp.id WHERE sp.user_id='"+user.id+"' AND ta.school_id='"+user.school_id+"' AND ";
 if(name==="years")return " AND EXISTS (SELECT 1 FROM teacher_allocations ta JOIN staff_profiles sp ON sp.id=ta.staff_id WHERE sp.user_id='"+user.id+"' AND ta.school_id='"+user.school_id+"' AND ta.academic_year_id=academic_years.id)";
 if(name==="terms")return " AND EXISTS (SELECT 1 FROM teacher_allocations ta JOIN staff_profiles sp ON sp.id=ta.staff_id WHERE sp.user_id='"+user.id+"' AND ta.school_id='"+user.school_id+"' AND ta.academic_year_id=terms.academic_year_id AND (ta.term_id IS NULL OR ta.term_id=terms.id))";
 if(name==="grades")return " AND EXISTS (SELECT 1 FROM teacher_allocations ta JOIN staff_profiles sp ON sp.id=ta.staff_id WHERE sp.user_id='"+user.id+"' AND ta.school_id='"+user.school_id+"' AND ta.grade_level_id=grade_levels.id)";
 if(name==="streams")return " AND EXISTS (SELECT 1 FROM teacher_allocations ta JOIN staff_profiles sp ON sp.id=ta.staff_id WHERE sp.user_id='"+user.id+"' AND ta.school_id='"+user.school_id+"' AND ta.stream_id=streams.id AND ta.stream_id IS NOT NULL)";
 if(name==="learning-areas")return " AND EXISTS (SELECT 1 FROM teacher_allocations ta JOIN staff_profiles sp ON sp.id=ta.staff_id WHERE sp.user_id='"+user.id+"' AND ta.school_id='"+user.school_id+"' AND ta.learning_area_id=learning_areas.id)";

 if(name==="learners")return " AND EXISTS (SELECT 1 FROM learner_enrollments le JOIN teacher_allocations ta ON ta.school_id=le.school_id AND ta.academic_year_id=le.academic_year_id AND ta.grade_level_id=le.grade_level_id AND (ta.stream_id IS NULL OR ta.stream_id=le.stream_id) JOIN staff_profiles sp ON sp.id=ta.staff_id WHERE sp.user_id='"+user.id+"' AND le.school_id=learners.school_id AND le.learner_id=learners.id AND le.status='active' AND (ta.pathway IS NULL OR ta.pathway=learners.pathway))";
 if(name==="learner-learning-areas")return " AND EXISTS (SELECT 1 FROM learner_enrollments le JOIN teacher_allocations ta ON ta.school_id=le.school_id AND ta.academic_year_id=le.academic_year_id AND ta.grade_level_id=le.grade_level_id AND ta.stream_id=le.stream_id AND ta.stream_id IS NOT NULL AND ta.learning_area_id=learner_learning_areas.learning_area_id JOIN staff_profiles sp ON sp.id=ta.staff_id WHERE sp.user_id='"+user.id+"' AND le.id=learner_learning_areas.enrollment_id AND le.school_id=learner_learning_areas.school_id AND le.status='active' AND (ta.pathway IS NULL OR ta.pathway=(SELECT l.pathway FROM learners l WHERE l.id=le.learner_id)))";
 if(name==="enrollments")return " AND "+staff+"ta.academic_year_id=learner_enrollments.academic_year_id AND ta.grade_level_id=learner_enrollments.grade_level_id AND (ta.stream_id IS NULL OR ta.stream_id=learner_enrollments.stream_id) AND (ta.term_id IS NULL OR ta.term_id IS (SELECT t.id FROM terms t WHERE t.academic_year_id=learner_enrollments.academic_year_id AND t.status='active' LIMIT 1)) )";
 if(name==="assessments")return " AND "+staff+"ta.academic_year_id=assessments.academic_year_id AND (ta.term_id IS NULL OR ta.term_id=assessments.term_id) AND ta.grade_level_id=assessments.grade_level_id AND ta.stream_id=assessments.stream_id AND assessments.stream_id IS NOT NULL AND ta.learning_area_id=assessments.learning_area_id AND (ta.pathway IS NULL OR ta.pathway=assessments.pathway) )";
 if(name==="assessment-results")return " AND EXISTS (SELECT 1 FROM assessments ax JOIN learners l ON l.id=assessment_results.learner_id AND l.school_id=assessment_results.school_id WHERE ax.id=assessment-results.assessment_id AND "+staff+"ta.academic_year_id=ax.academic_year_id AND (ta.term_id IS NULL OR ta.term_id=ax.term_id) AND ta.grade_level_id=ax.grade_level_id AND ta.stream_id=ax.stream_id AND ax.stream_id IS NOT NULL AND ta.learning_area_id=ax.learning_area_id AND (ta.pathway IS NULL OR ta.pathway=ax.pathway) AND (ax.pathway IS NULL OR l.pathway=ax.pathway)) )";
 if(name==="competency-assessments")return " AND "+staff+"ta.academic_year_id=competency_assessments.academic_year_id AND (ta.term_id IS NULL OR ta.term_id=competency_assessments.term_id) AND ta.grade_level_id=competency_assessments.grade_level_id AND (ta.stream_id IS NULL OR ta.stream_id=competency_assessments.stream_id) AND ta.learning_area_id=competency_assessments.learning_area_id )";
 if(name==="competency-observations")return " AND EXISTS (SELECT 1 FROM competency_assessments ca WHERE ca.id=competency_observations.competency_assessment_id AND "+staff+"ta.academic_year_id=ca.academic_year_id AND (ta.term_id IS NULL OR ta.term_id=ca.term_id) AND ta.grade_level_id=ca.grade_level_id AND (ta.stream_id IS NULL OR ta.stream_id=ca.stream_id) AND ta.learning_area_id=ca.learning_area_id) )";
 if(name==="attendance-sessions")return " AND "+staff+"ta.academic_year_id=attendance_sessions.academic_year_id AND (ta.term_id IS NULL OR ta.term_id=attendance_sessions.term_id) AND ta.grade_level_id=attendance_sessions.grade_level_id AND (ta.stream_id IS NULL OR ta.stream_id=attendance_sessions.stream_id) )";
 if(name==="attendance-records")return " AND EXISTS (SELECT 1 FROM attendance_sessions ats WHERE ats.id=attendance_records.session_id AND "+staff+"ta.academic_year_id=ats.academic_year_id AND (ta.term_id IS NULL OR ta.term_id=ats.term_id) AND ta.grade_level_id=ats.grade_level_id AND (ta.stream_id IS NULL OR ta.stream_id=ats.stream_id)) )";
 if(name==="timetable")return " AND "+staff+"ta.academic_year_id=timetable_entries.academic_year_id AND (ta.term_id IS NULL OR ta.term_id=timetable_entries.term_id) AND ta.grade_level_id=timetable_entries.grade_level_id AND (ta.stream_id IS NULL OR ta.stream_id=timetable_entries.stream_id) AND ta.learning_area_id=timetable_entries.learning_area_id )";
 if(name==="report-cards")return " AND EXISTS (SELECT 1 FROM learner_enrollments le JOIN learners l ON l.id=le.learner_id AND l.school_id=le.school_id JOIN teacher_allocations ta ON ta.school_id=le.school_id AND ta.academic_year_id=le.academic_year_id AND (ta.term_id IS NULL OR ta.term_id=report_cards.term_id) AND ta.grade_level_id=le.grade_level_id AND (ta.stream_id IS NULL OR ta.stream_id=le.stream_id) AND (ta.pathway IS NULL OR ta.pathway=l.pathway) JOIN staff_profiles sp ON sp.id=ta.staff_id WHERE sp.user_id='"+user.id+"' AND le.school_id=report_cards.school_id AND le.learner_id=report_cards.learner_id AND le.academic_year_id=report_cards.academic_year_id AND le.status='active')";
 return "";
}
async function existsInSchool(db,table,ref,schoolId){
  if(!ref)return true;
  const allowed=new Set(["subscription_plans","school_subscriptions","academic_years","grade_levels","streams","staff_profiles","users","terms","learning_areas","learners","learner_enrollments","assessments","attendance_sessions","attendance_records","attendance_sessions","fee_structures","invoices","grading_schemes","inventory_items","library_books","transport_routes","boarding_houses","assessments"]);
  if(!allowed.has(table))return false;
  if(table==="subscription_plans")return !!(await db.prepare("SELECT 1 FROM subscription_plans WHERE id=?").bind(ref).first());
  if(table==="users")return !!(await db.prepare("SELECT 1 FROM school_memberships WHERE user_id=? AND school_id=? AND membership_status IN ('active','invited')").bind(ref,schoolId).first());
  return !!(await db.prepare("SELECT 1 FROM "+table+" WHERE id=? AND school_id=?").bind(ref,schoolId).first());
}
function bodyFields(body,config){
  const values={};
  if(config.scope&&body.school_id!==undefined){const v=clean(body.school_id);values.school_id=v===""?null:v;}
  for(const field of config.fields)if(body[field]!==undefined){const v=clean(body[field]);values[field]=v===""?null:v;}
  return values;
}
function canonicalStageIdentity(code,name){
 const raw=String(code||"").toUpperCase().replace(/[^A-Z0-9]/g,"");
 const label=String(name||"").toUpperCase().replace(/[^A-Z0-9]/g,"");
 const value=raw||label;
 let m=value.match(/^(?:FORM|F)([1-4])$/);if(m)return "FORM"+m[1];
 m=value.match(/^(?:GRADE|G)(1[0-2]|[1-9])$/);if(m)return "G"+m[1];
 m=value.match(/^PP([12])$/);if(m)return "PP"+m[1];
 m=value.match(/^(?:STANDARD|STD)([1-8])$/);if(m)return "STD"+m[1];
 return value;
}
function isDepartmentApplicableLevel(level,stageCode){
 const levelName=String(level||"").toLowerCase(),code=String(stageCode||"").toUpperCase();
 return /junior|senior|secondary/.test(levelName)||/^G(?:[7-9]|1[0-2])$/.test(code)||/^FORM[1-4]$/.test(code);
}
function canonicalCurriculum(value){
 const c=String(value||"").toLowerCase().replace(/[^a-z0-9]/g,"");
 if(c.includes("844")||c.includes("eightfourfour"))return "844";
 if(c.includes("cbe")||c.includes("cbc")||c.includes("competency"))return "cbe";
 return c;
}
async function findDuplicateGrade(db,schoolId,values,currentId=""){
 const curriculum=canonicalCurriculum(values.curriculum),stage=canonicalStageIdentity(values.stage_code,values.stage_name);
 if(!curriculum||!stage)return null;
 const rows=await db.prepare("SELECT id,curriculum,stage_code,stage_name FROM grade_levels WHERE school_id=? AND id<>? AND COALESCE(is_archived,0)=0").bind(schoolId,currentId||"").all();
 return (rows.results||[]).find(row=>canonicalCurriculum(row.curriculum)===curriculum&&canonicalStageIdentity(row.stage_code,row.stage_name)===stage)||null;
}
function validateGradeCurriculum(values){
 const curriculum=canonicalCurriculum(values.curriculum),code=String(values.stage_code||"").toUpperCase(),name=String(values.stage_name||"");
 const isForm=/^(FORM|F)[1-4]$/.test(code)||/^Form [1-4]$/i.test(name);
 const is844Primary=/^(STD|STANDARD)[1-8]$/.test(code)||/^Standard [1-8]$/i.test(name)||/^8-4-4 Primary$/i.test(name);
 const isCbe=/^(PP[12]|G(?:[1-9]|1[0-2])|GRADE(?:[1-9]|1[0-2]))$/.test(code)||/^PP[12]$|^Grade (?:[1-9]|1[0-2])$/i.test(name);
 if(curriculum==="cbe"&&(isForm||is844Primary))return "This is an 8-4-4 class. Assign it to Kenyan 8-4-4, not Kenyan CBE.";
 if(curriculum==="844"&&isCbe)return "This is a CBE grade. Assign it to Kenyan CBE, not Kenyan 8-4-4.";
 return null;
}
function isPrimaryOrJuniorClass(grade){
 const level=String(grade?.school_level||"").toLowerCase(),code=String(grade?.stage_code||"").toUpperCase();
 return /pre-primary|primary|junior/.test(level)||/^PP[12]$/.test(code)||/^G[1-9]$/.test(code)||/^STD[1-8]$/.test(code);
}
async function syncCompulsoryLearningAreas(db,schoolId,enrollmentId=null){
 // Only catalogue-mandatory areas are assigned automatically. Optional/elective
 // areas remain selectable by pathway and school offering at every school phase.
 const sql="INSERT INTO learner_learning_areas(id,school_id,enrollment_id,learner_id,learning_area_id,selection_type,status) SELECT lower(hex(randomblob(16))),e.school_id,e.id,e.learner_id,la.id,'mandatory','active' FROM learner_enrollments e JOIN learners l ON l.id=e.learner_id AND l.school_id=e.school_id JOIN grade_levels g ON g.id=e.grade_level_id AND g.school_id=e.school_id AND g.is_active=1 JOIN learning_areas la ON la.school_id=e.school_id AND la.curriculum=g.curriculum AND la.stage_code=g.stage_code AND la.is_active=1 AND la.is_mandatory=1 WHERE e.school_id=? AND e.status='active' AND (? IS NULL OR e.id=?) ON CONFLICT(enrollment_id,learning_area_id) DO UPDATE SET selection_type='mandatory',status=CASE WHEN learner_learning_areas.status='completed' THEN 'completed' ELSE 'active' END";
 await db.prepare(sql).bind(schoolId,enrollmentId,enrollmentId).run();
}
import { gradeBelongsToSelectedLevels } from "../lib/curriculum-scope.js";
async function validateConfiguredGrade(db,name,schoolId,values,current={}){
 if(name!=="grades")return null;
 const school=await db.prepare("SELECT school_levels_json FROM schools WHERE id=?").bind(schoolId).first();
 if(!school)return "School workspace was not found.";
 let selected=[];try{selected=JSON.parse(school.school_levels_json||"[]")}catch{}
 if(!Array.isArray(selected)||!selected.length)return "No school levels have been assigned by Navstar Super Admin yet.";
 const stageName=String(values.stage_name??current.stage_name??"").trim().toLowerCase();
 const stageCode=String(values.stage_code??current.stage_code??"").trim().toLowerCase();
 const allowed=new Set(selected.map(x=>String(x).trim().toLowerCase()));
 const matches=selected.some(value=>{
  const level=String(value).trim().toLowerCase();
  if(level==="pre-primary")return /^pp[12]$/.test(stageCode)||/^pp[12]$/.test(stageName);
  if(level==="primary")return /^g[1-6]$/.test(stageCode)||/^grade [1-6]$/.test(stageName);
  if(level==="junior school")return /^g[7-9]$/.test(stageCode)||/^grade [7-9]$/.test(stageName);
  if(level==="senior school")return /^g1[0-2]$/.test(stageCode)||/^grade 1[0-2]$/.test(stageName);
  if(level==="8-4-4 primary")return /^std[1-8]$/.test(stageCode)||/^standard [1-8]$/.test(stageName);
  if(level.includes("8-4-4")||level==="secondary")return /^form[1-4]$/.test(stageCode)||/^form [1-4]$/.test(stageName);
  return allowed.has(stageName)||allowed.has(stageCode);
 });
 if(!matches)return "This grade is not enabled for the school. Ask Super Admin to activate the matching school level first.";
 return null;
}
async function validateRefs(db,config,values,schoolId){
  if(!config.refs)return null;
  for(const [field,table] of Object.entries(config.refs)){
    const ref=values[field];if(ref===undefined||ref===null||ref==="")continue;
    if(!await existsInSchool(db,table,ref,schoolId))return field+" does not belong to this school or does not exist.";
  }
  return null;
}
async function ensureLearnerIdentifierColumns(db){
 const info=await db.prepare("PRAGMA table_info(learners)").all();
 const columns=new Set((info.results||[]).map(x=>x.name));
 if(!columns.has("assessment_number"))await db.prepare("ALTER TABLE learners ADD COLUMN assessment_number TEXT").run();
 if(!columns.has("upi_number"))await db.prepare("ALTER TABLE learners ADD COLUMN upi_number TEXT").run();
}
async function generateStaffNumber(db,schoolId){const rows=await db.prepare("SELECT staff_number FROM staff_profiles WHERE school_id=?").bind(schoolId).all();const used=new Set((rows.results||[]).map(x=>String(x.staff_number||"").trim().toLowerCase()).filter(Boolean));for(let n=1;n<1000000;n++){const candidate="ST-"+String(n).padStart(4,"0");if(!used.has(candidate.toLowerCase()))return candidate;}throw new Error("A unique staff number could not be generated.");}
function isCbeSeniorGrade(grade){const curriculum=String(grade?.curriculum||"").toLowerCase(),code=(String(grade?.stage_code||"")+" "+String(grade?.stage_name||"")).toUpperCase().replace(/[^A-Z0-9]/g,"");return /cbe|cbc|competency/.test(curriculum)&&/(?:GRADE|G)?1[0-2]$/.test(code);}
async function getSeniorPathwayMode(db,schoolId){const row=await db.prepare("SELECT settings_json FROM school_settings WHERE school_id=?").bind(schoolId).first();let settings={};try{settings=JSON.parse(row?.settings_json||"{}")}catch{}return settings.senior_school_pathway_mode==="pathway_based"?"pathway_based":"mixed";}
function canonicalPathwayList(value){let raw=value;if(typeof raw==="string"&&raw.trim().startsWith("[")){try{raw=JSON.parse(raw)}catch{}}const list=Array.isArray(raw)?raw:(raw?[raw]:[]);const allowed=["STEM","Social Sciences","Arts & Sports Science"];return [...new Set(list.map(v=>allowed.find(p=>normalizePathway(p)===normalizePathway(v))).filter(Boolean))];}
async function syncSeniorStreamPathway(db,schoolId,streamId,{preferGrade10=false}={}){
 const current=await db.prepare("SELECT s.id,s.name,s.grade_level_id,s.pathway_mode,s.pathway,s.pathways_json,g.curriculum,g.stage_code,g.stage_name,g.school_level FROM streams s JOIN grade_levels g ON g.id=s.grade_level_id AND g.school_id=s.school_id WHERE s.id=? AND s.school_id=?").bind(streamId,schoolId).first();
 if(!current||!isCbeSeniorGrade(current))return null;
 let source=current;
 if(preferGrade10&&!/(?:GRADE|G)?10$/.test((String(current.stage_code||"")+" "+String(current.stage_name||"")).toUpperCase().replace(/[^A-Z0-9]/g,""))){
  const candidates=await db.prepare("SELECT s.id,s.name,s.grade_level_id,s.pathway_mode,s.pathway,s.pathways_json,g.curriculum,g.stage_code,g.stage_name,g.school_level FROM streams s JOIN grade_levels g ON g.id=s.grade_level_id AND g.school_id=s.school_id WHERE s.school_id=? AND lower(trim(s.name))=lower(trim(?)) AND lower(g.curriculum)=lower(?) ORDER BY s.id").bind(schoolId,current.name,current.curriculum).all();
  const grade10=(candidates.results||[]).find(x=>isCbeSeniorGrade(x)&&/(?:GRADE|G)?10$/.test((String(x.stage_code||"")+" "+String(x.stage_name||"")).toUpperCase().replace(/[^A-Z0-9]/g,""))&&canonicalPathwayList(x.pathways_json||x.pathway).length);
  if(grade10)source=grade10;
 }
 const paths=canonicalPathwayList(source.pathways_json||source.pathway),mode=paths.length?"pathway":"mixed",pathway=paths.length===1?paths[0]:null;
 if(mode==="pathway"&&!paths.length)return null;
 const grades=await db.prepare("SELECT id,curriculum,stage_code,stage_name,school_level FROM grade_levels WHERE school_id=? AND lower(curriculum)=lower(?)").bind(schoolId,current.curriculum).all();
 const gradeIds=(grades.results||[]).filter(isCbeSeniorGrade).map(x=>x.id);if(!gradeIds.length)return null;
 const placeholders=gradeIds.map(()=>"?").join(",");
 await db.prepare("UPDATE streams SET pathway_mode=?,pathway=?,pathways_json=? WHERE school_id=? AND lower(trim(name))=lower(trim(?)) AND grade_level_id IN ("+placeholders+")").bind(mode,pathway,paths.length?JSON.stringify(paths):null,schoolId,current.name,...gradeIds).run();
 return {mode,pathway,pathways:paths,stream_name:current.name,grades_updated:gradeIds.length};
}
function normalizePathway(value){return String(value||"").toLowerCase().replace(/&/g,"and").replace(/[^a-z0-9]+/g," ").trim();}
function learningAreaPathways(value){let raw=value;if(typeof raw==="string"&&raw.trim().startsWith("[")){try{raw=JSON.parse(raw)}catch{}}const values=Array.isArray(raw)?raw:(raw?[raw]:[]);return [...new Set(values.map(normalizePathway).filter(Boolean))];}
async function validateLearningAreaClassAndPathway(db,name,schoolId,values,current={}){
 if(!["assessments","teacher-allocations","timetable","competency-assessments","learner-learning-areas"].includes(name))return null;
 let gradeId=values.grade_level_id??current.grade_level_id,learnerPath="";
 const areaId=values.learning_area_id??current.learning_area_id;
 if(name==="learner-learning-areas"){
  const enrollmentId=values.enrollment_id??current.enrollment_id;
  if(!enrollmentId||!areaId)return "Select an active learner enrolment and an offered learning area.";
  const enrollment=await db.prepare("SELECT le.grade_level_id,le.learner_id,l.pathway FROM learner_enrollments le JOIN learners l ON l.id=le.learner_id AND l.school_id=le.school_id WHERE le.id=? AND le.school_id=? AND le.status='active'").bind(enrollmentId,schoolId).first();
  if(!enrollment)return "The learner enrolment is not active in this school.";
  if(values.learner_id&&String(values.learner_id)!==String(enrollment.learner_id))return "The learner does not match the selected enrolment.";
  values.learner_id=enrollment.learner_id;gradeId=enrollment.grade_level_id;learnerPath=enrollment.pathway||"";
 }
 if(!gradeId||!areaId)return null;
 const [grade,area]=await Promise.all([
  db.prepare("SELECT curriculum,stage_code,school_level FROM grade_levels WHERE id=? AND school_id=? AND is_active=1").bind(gradeId,schoolId).first(),
  db.prepare("SELECT curriculum,stage_code,pathway,is_mandatory FROM learning_areas WHERE id=? AND school_id=? AND is_active=1").bind(areaId,schoolId).first()
 ]);
 if(!grade||!area)return "Select an active class and an enabled learning area belonging to this school.";
 if(area.curriculum!==grade.curriculum||area.stage_code!==grade.stage_code)return "This learning area is not assigned to the selected class.";
 const areaPaths=learningAreaPathways(area.pathway),gradeCurriculum=String(grade.curriculum||"").toLowerCase(),isCbeSenior=(gradeCurriculum.includes("cbe")||gradeCurriculum.includes("cbc")||gradeCurriculum.includes("competency"))&&(/senior|secondary/i.test(String(grade.school_level||""))||/^G1[0-2]$/.test(String(grade.stage_code||""))),selectedPath=normalizePathway(values.pathway??current.pathway??(name==="learner-learning-areas"&&!isCbeSenior?"":learnerPath)),allPathways=!areaPaths.length||areaPaths.includes("all")||areaPaths.includes("all pathways"),pathMatches=areaPaths.includes(selectedPath);
 const curriculum=String(grade.curriculum||"").toLowerCase(),cbe=curriculum.includes("cbe")||curriculum.includes("cbc")||curriculum.includes("competency"),senior=/senior|secondary/i.test(String(grade.school_level||""))||/^G1[0-2]$/.test(String(grade.stage_code||"")),usesPathways=senior&&cbe;
 if(!usesPathways&&selectedPath)return "Pathways apply only to CBE Senior School classes.";
 if(!allPathways&&!usesPathways)return "This pathway learning area is only available in CBE Senior School.";
 if(!allPathways&&name!=="teacher-allocations"&&name!=="assessments"&&name!=="learner-learning-areas")return "Choose a pathway-specific learning area through its Senior School pathway workflow.";
 if(!allPathways&&((selectedPath&&!pathMatches)||(!selectedPath&&name!=="assessments")))return "The selected learning area is not assigned to the selected pathway. Choose one of its configured pathways first.";
 if(["teacher-allocations","timetable"].includes(name)){
  const staffId=values.staff_id??current.staff_id;if(name==="timetable"&&!staffId)return null;
  const streamId=values.stream_id??current.stream_id;if(streamId){const stream=await db.prepare("SELECT grade_level_id,pathway_mode,pathway,pathways_json FROM streams WHERE id=? AND school_id=? AND status='active'").bind(streamId,schoolId).first();if(!stream||stream.grade_level_id!==gradeId)return "The selected stream does not belong to the selected class.";const streamPaths=learningAreaPathways(stream.pathways_json||stream.pathway),selectedPath=normalizePathway(values.pathway??current.pathway);if(stream.pathway_mode==="pathway"&&selectedPath&&!streamPaths.includes(selectedPath))return "The selected pathway is not assigned to this stream."}
  const code=await db.prepare("SELECT COALESCE(NULLIF(catalogue_code,''),NULLIF(code,''),name) AS subject_code FROM learning_areas WHERE id=? AND school_id=?").bind(areaId,schoolId).first();
  const teacher=staffId?await db.prepare("SELECT is_teacher FROM staff_profiles WHERE id=? AND school_id=? AND employment_status='active'").bind(staffId,schoolId).first():null;
  if(!teacher||Number(teacher.is_teacher)!==1)return "Select an active teacher profile. Non-teaching staff cannot receive subject allocations.";
  const comboCount=await db.prepare("SELECT COUNT(*) AS total FROM staff_learning_areas WHERE school_id=? AND staff_id=? AND status='active'").bind(schoolId,staffId).first();
  if(Number(comboCount?.total||0)<1)return "Select at least one subject in this teacher’s teaching combination before allocation.";
  const combination=code?await db.prepare("SELECT id FROM staff_learning_areas WHERE school_id=? AND staff_id=? AND curriculum=? AND lower(learning_area_code)=lower(?) AND status='active'").bind(schoolId,staffId,grade.curriculum,code.subject_code).first():null;
  if(!combination)return "This teacher has not selected this learning area in their teaching combination. Update the teacher profile first.";
 }
 return null;
}
async function validateGradeBoundary(db,schoolId,values,excludeId=null){
 const min=Number(values.min_score),max=Number(values.max_score);
 if(!Number.isFinite(min)||!Number.isFinite(max)||min<0||max>100||max<min)return "Grade boundaries must be between 0 and 100, and the maximum must not be below the minimum.";
 const args=[schoolId,values.scheme_id,min,max];let sql="SELECT id FROM grade_boundaries WHERE school_id=? AND scheme_id=? AND min_score<=? AND max_score>=?";
 if(excludeId){sql+=" AND id<>?";args.push(excludeId)}
 if(await db.prepare(sql+" LIMIT 1").bind(...args).first())return "This score range overlaps an existing grade boundary in the selected scheme.";
 return null;
}
async function validateTimetableEntry(db,schoolId,values,excludeId=null){
  if(values.start_time&&values.end_time&&values.end_time<=values.start_time)return "Lesson end time must be later than its start time.";
  if(values.stream_id){const stream=await db.prepare("SELECT grade_level_id FROM streams WHERE id=? AND school_id=?").bind(values.stream_id,schoolId).first();if(!stream||stream.grade_level_id!==values.grade_level_id)return "The selected stream must belong to the selected grade.";}
  const args=[schoolId,values.academic_year_id,values.term_id??null,values.grade_level_id,values.stream_id??null,values.stream_id??null,values.weekday,values.end_time,values.start_time];
  let sql="SELECT id FROM timetable_entries WHERE school_id=? AND academic_year_id=? AND term_id IS ? AND grade_level_id=? AND (stream_id IS NULL OR ? IS NULL OR stream_id=?) AND weekday=? AND start_time<? AND end_time>?";
  if(excludeId){sql+=" AND id<>?";args.push(excludeId);}
  const clash=await db.prepare(sql+" LIMIT 1").bind(...args).first();
  if(clash)return "This class or stream already has a lesson overlapping that time.";
  if(values.staff_id){
    const teacherArgs=[schoolId,values.academic_year_id,values.term_id??null,values.weekday,values.end_time,values.start_time,values.staff_id];
    let teacherSql="SELECT id FROM timetable_entries WHERE school_id=? AND academic_year_id=? AND term_id IS ? AND weekday=? AND start_time<? AND end_time>? AND staff_id=?";
    if(excludeId){teacherSql+=" AND id<>?";teacherArgs.push(excludeId);}
    if(await db.prepare(teacherSql+" LIMIT 1").bind(...teacherArgs).first())return "The selected teacher already has a lesson scheduled during that time.";
  }
  if(values.room){const roomArgs=[schoolId,values.academic_year_id,values.term_id??null,values.weekday,values.end_time,values.start_time,values.room];let roomSql="SELECT id FROM timetable_entries WHERE school_id=? AND academic_year_id=? AND term_id IS ? AND weekday=? AND start_time<? AND end_time>? AND room=?";if(excludeId){roomSql+=" AND id<>?";roomArgs.push(excludeId)}if(await db.prepare(roomSql+" LIMIT 1").bind(...roomArgs).first())return "The selected room already has a lesson during that time."}
  return null;
}
async function ensureDepartments(db){
  await db.prepare("CREATE TABLE IF NOT EXISTS school_departments (id TEXT PRIMARY KEY, school_id TEXT NOT NULL REFERENCES schools(id) ON DELETE CASCADE, name TEXT NOT NULL, code TEXT, description TEXT, head_staff_id TEXT REFERENCES staff_profiles(id) ON DELETE SET NULL, status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','inactive','archived')), created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')), updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')), UNIQUE(school_id,name))").run();
}
async function audit(db,user,schoolId,action,resource,resourceId){
  try{await db.prepare("INSERT INTO audit_logs (id,actor_user_id,school_id,action,resource_type,resource_id,outcome,details_json) VALUES (?,?,?,?,?,?,'success','{}')")
    .bind(id(),user.id,schoolId||null,action,resource,resourceId||null).run()}catch{}
}
export async function onRequestGet({request,env}){
  const a=await auth(request,env);if(a.error)return a.error;
  const url=new URL(request.url),name=url.pathname.split("/").pop(),cfg=resources[name];
  if(name==="school-settings"){
    if(!a.user.school_id&&!a.user.is_super_admin)return json({ok:false,error:"A school workspace is required."},403);
    const schoolId=a.user.school_id;if(!schoolId)return json({ok:false,error:"Select a school workspace."},400);
    if(!allowed(a.user,"school.settings.manage"))return json({ok:false,error:"Your role does not have permission to view school settings."},403);
    try{const row=await env.DB.prepare("SELECT settings_json FROM school_settings WHERE school_id=?").bind(schoolId).first();let settings={};try{settings=JSON.parse(row?.settings_json||"{}")}catch{}return json({ok:true,settings:{senior_school_pathway_mode:settings.senior_school_pathway_mode==="pathway_based"?"pathway_based":"mixed"}})}catch(error){console.error("NAVSTAR school settings read",error);return json({ok:false,error:"School settings could not be loaded."},500)}
  }
  if(name==="learning-area-catalogue"){
    if(!allowed(a.user,"academics.manage"))return json({ok:false,error:"Your role does not have permission to view the central learning-area catalogue."},403);
    try{
      const saved=await env.DB.prepare("SELECT setting_value FROM platform_settings WHERE setting_key='learning_area_catalogue'").first();
      let areas=[];try{const parsed=JSON.parse(saved?.setting_value||"{}");areas=Array.isArray(parsed.areas)?parsed.areas:[]}catch{}
      if(!areas.length){const rows=await env.DB.prepare("SELECT DISTINCT curriculum,stage_code AS level,code,name,pathway,is_mandatory AS mandatory FROM learning_areas WHERE is_active=1 AND COALESCE(school_customized,0)=0 ORDER BY curriculum,stage_code,name LIMIT 5000").all();areas=(rows.results||[]).map(x=>({...x,mandatory:Number(x.mandatory)===1?1:0}));}
      return json({ok:true,records:areas});
    }catch(error){console.error("NAVSTAR central learning-area catalogue read",error);return json({ok:false,error:"Could not load the central learning-area catalogue."},500)}
  }
  if(!cfg)return json({ok:false,error:"Unknown data resource."},404);
  const boardingAccess=enforceBoardingFeature(a.user,name);if(boardingAccess)return boardingAccess;
  if(name==="departments")await ensureDepartments(env.DB);
  if(name==="learners")await ensureLearnerIdentifierColumns(env.DB);
  // Backfill every curriculum already enabled by Super Admin for existing schools.
  // This repairs older dual-curriculum tenants whose initial setup seeded only one
  // framework; synchronization is additive and preserves school-specific choices.
  if(name==="grades"&&!a.user.is_super_admin&&a.user.school_id&&a.user.permissions?.includes("academics.manage")){
    try{
      const schoolConfig=await env.DB.prepare("SELECT curricula_json,school_levels_json,curriculum FROM schools WHERE id=?").bind(a.user.school_id).first();
      let curricula=[];try{curricula=JSON.parse(schoolConfig?.curricula_json||"[]")}catch{}
      if(!Array.isArray(curricula)||!curricula.length)curricula=schoolConfig?.curriculum?[schoolConfig.curriculum]:[];
      let levels=[];try{levels=JSON.parse(schoolConfig?.school_levels_json||"[]")}catch{}
      if(curricula.length&&levels.length){
        const key="curricula|"+a.user.school_id+"|"+JSON.stringify([...curricula].sort())+"|"+JSON.stringify([...levels].sort());
        await cachedCatalogueSync(key,()=>syncSchoolCurricula(env.DB,a.user.school_id,curricula,levels));
      }
    }catch(error){console.error("NAVSTAR dual-curriculum reconciliation",String(error?.message||error))}
  }
  const needed=permissionFor(name,false);if(!allowed(a.user,needed))return json({ok:false,error:"Your role does not have permission to view this resource."},403);
  if(name==="grade-boundaries")await ensureGradeBoundaryScope(env.DB);
  if(name==="platform-users"){
    try{const rows=await env.DB.prepare("SELECT u.id,u.full_name,u.username,u.email,u.phone,u.status,u.created_at,u.last_login_at,r.role_key,r.role_name FROM users u JOIN user_role_assignments a ON a.user_id=u.id AND a.school_id IS NULL JOIN roles r ON r.id=a.role_id WHERE r.role_key IN ('super_admin','platform_operations','regional_administrator','finance_administrator','academic_standards_administrator','support_administrator') ORDER BY u.created_at DESC LIMIT 1000").all();return json({ok:true,records:rows.results||[]});}
    catch(error){console.error("NAVSTAR platform users read",error);return json({ok:false,error:"Could not load platform users."},500)}
  }
  if(name==="analytics"){
    try{
      const q=await Promise.all([
        env.DB.prepare("SELECT COUNT(*) total FROM schools").first(),
        env.DB.prepare("SELECT COUNT(*) total FROM schools WHERE status='active'").first(),
        env.DB.prepare("SELECT COUNT(*) total FROM learners").first(),
        env.DB.prepare("SELECT COUNT(*) total FROM users").first(),
        env.DB.prepare("SELECT COUNT(*) total FROM invoices").first(),
        env.DB.prepare("SELECT COALESCE(SUM(amount),0) total FROM payments WHERE status='confirmed'").first(),
        env.DB.prepare("SELECT strftime('%Y-%m',created_at) AS month, COUNT(*) AS total FROM schools WHERE created_at >= date('now','start of month','-11 months') GROUP BY strftime('%Y-%m',created_at) ORDER BY month").all()
      ]);
      return json({ok:true,analytics:{schools:Number(q[0]?.total||0),activeSchools:Number(q[1]?.total||0),learners:Number(q[2]?.total||0),users:Number(q[3]?.total||0),invoices:Number(q[4]?.total||0),confirmedPayments:Number(q[5]?.total||0),schoolRegistrationsByMonth:q[6]?.results||[]}});
    }catch(error){console.error("NAVSTAR analytics read",error);return json({ok:false,error:"Could not load platform analytics."},500)}
  }
  const scope=await schoolScope(request,a.user,cfg);if(scope.error)return scope.error;const schoolId=scope.schoolId;
  if(cfg.scope&&!await env.DB.prepare("SELECT 1 FROM schools WHERE id=?"+(a.user.is_super_admin?"":" AND status='active'")).bind(schoolId).first())return json({ok:false,error:"School not found or inactive."},404);
  // Keep enrollment reads read-only. Mandatory learning-area assignments are synchronized\n  // immediately after enrollment writes below; reconciling the entire school on every\n  // list request adds unnecessary D1 writes and slows student-facing screens.
  try{
    // Keep the tenant catalogue synchronized on read as well as on school setup.
    // This repairs older schools and picks up new Super Admin catalogue entries
    // without resetting optional offering choices already made by the school.
    // Learning-area reads are intentionally read-only. Catalogue generation belongs to
    // explicit school setup/configuration, not page reads; this keeps the portal fast
    // and prevents every refresh from running a tenant-wide catalogue reconciliation.
    if(name==="settings"){
      const rows=await env.DB.prepare("SELECT setting_key,setting_value,updated_at FROM platform_settings ORDER BY setting_key").all();
      return json({ok:true,records:rows.results||[]});
    }
    if(name==="learners"&&url.searchParams.get("summary")==="1"){
      // The learner directory only needs identity and enrolment-facing columns.
      // Avoid transferring large profile JSON blobs for every row in the table.
      let sql="SELECT id,school_id,admission_number,assessment_number,upi_number,nemis_number,first_name,middle_name,last_name,gender,date_of_birth,status,pathway FROM learners WHERE school_id=?";
      const learnerArgs=[schoolId],rawIds=url.searchParams.get("ids");
      if(rawIds){
        const ids=[...new Set(rawIds.split(",").map(x=>x.trim()).filter(Boolean))];
        if(ids.length>500)return json({ok:false,error:"A learner directory filter may contain at most 500 IDs."},400);
        if(ids.length){sql+=" AND id IN ("+ids.map(()=>"?").join(",")+")";learnerArgs.push(...ids);}
      }
      sql+=teacherFilter(name,a.user)+" ORDER BY rowid DESC LIMIT "+Math.max(1,Math.min(5000,Number(url.searchParams.get("limit")||5000)||5000));
      const rows=await env.DB.prepare(sql).bind(...learnerArgs).all();
      return json({ok:true,records:rows.results||[]});
    }
    if(name==="staff"){
      const roleKeys=a.user.role_keys||[a.user.role_key];
      if(roleKeys.includes("school_admin")||roleKeys.includes("school_administrator")||a.user.permissions.includes("school.users.manage")){
        await env.DB.prepare("INSERT INTO staff_profiles(id,school_id,user_id,employment_status,is_teacher) SELECT lower(hex(randomblob(16))),?,?, 'active',1 WHERE NOT EXISTS (SELECT 1 FROM staff_profiles WHERE school_id=? AND user_id=?)").bind(schoolId,a.user.id,schoolId,a.user.id).run();
        await env.DB.prepare("UPDATE staff_profiles SET is_teacher=1 WHERE school_id=? AND user_id=?").bind(schoolId,a.user.id).run();
      }
      const rows=await env.DB.prepare("SELECT sp.*,u.full_name,u.username,u.email FROM staff_profiles sp LEFT JOIN users u ON u.id=sp.user_id WHERE sp.school_id=? ORDER BY u.full_name").bind(schoolId).all();
      return json({ok:true,records:rows.results||[]});
    }
    if(name==="streams"){
      // Keep the query tenant-scoped and aligned with the composite indexes
      // created in migration 0017; avoid a full-table scan across schools.
      const includeInactive=a.user.is_super_admin||url.searchParams.has("includeInactive");
      const sql="SELECT id,school_id,grade_level_id,name,capacity,classroom,status,pathway_mode,pathway,pathways_json FROM streams WHERE school_id=?"+(includeInactive?"":" AND status='active'")+teacherFilter("streams",a.user)+" ORDER BY grade_level_id,name LIMIT 1000";
      const rows=await env.DB.prepare(sql).bind(schoolId).all();
      return json({ok:true,records:rows.results||[]});
    }
    let sql="SELECT * FROM "+cfg.table+(cfg.scope?" WHERE school_id=?":"");
    const queryArgs=cfg.scope?[schoolId]:[];
    // Optional server-side filters keep class registers and other focused views
    // from downloading every record belonging to the school.
    if(name==="attendance-records"&&url.searchParams.get("sessionId")){
      sql+=" AND session_id=?";queryArgs.push(url.searchParams.get("sessionId"));
    }
    if(name==="enrollments"&&url.searchParams.get("academicYearId")&&url.searchParams.get("gradeLevelId")){
      sql+=" AND academic_year_id=? AND grade_level_id=? AND status='active'";
      queryArgs.push(url.searchParams.get("academicYearId"),url.searchParams.get("gradeLevelId"));
      if(url.searchParams.has("streamId")){
        const streamId=url.searchParams.get("streamId")||null;
        sql+=" AND (? IS NULL OR stream_id=?)";queryArgs.push(streamId,streamId);
      }
    }
    if(name==="grades")sql+=" AND COALESCE(is_archived,0)=0";
    if(name==="grades"&&!a.user.is_super_admin&&!url.searchParams.has("includeInactive"))sql+=" AND is_active=1";
    if(name==="streams"&&!a.user.is_super_admin&&!url.searchParams.has("includeInactive"))sql+=" AND status='active'";
    if(name==="learning-areas"&&!a.user.is_super_admin){
      if(!url.searchParams.has("includeInactive"))sql+=" AND is_active=1";
      // Show the complete school catalogue across every curriculum. Do not hide
      // areas merely because a corresponding grade-level row is currently inactive
      // or being reconfigured; historical offerings remain visible and manageable.
    }
    if(cfg.scope)sql+=teacherFilter(name,a.user);
    if(["report-cards","learners","enrollments","assessment-results","learner-learning-areas","attendance-records"].includes(name)){const defaultLimit=name==="report-cards"?2000:5000,requestedLimit=Number(url.searchParams.get("limit")||String(defaultLimit)),recordLimit=Number.isFinite(requestedLimit)?Math.max(1,Math.min(5000,Math.floor(requestedLimit))):defaultLimit;sql+=" ORDER BY rowid DESC LIMIT "+recordLimit;}else sql+=(name==="audit"?" ORDER BY created_at DESC LIMIT 500":" ORDER BY rowid DESC LIMIT 1000");
    const statement=env.DB.prepare(sql);
    const rows=cfg.scope?await statement.bind(...queryArgs).all():await statement.all();
    if(name==="attendance-sessions"){
      const session=await env.DB.prepare("SELECT id FROM attendance_sessions WHERE id=? AND school_id=?").bind(recordId,schoolId).first();
      if(!session)return json({ok:false,error:"Attendance register not found in this school."},404);
      const count=Number((await env.DB.prepare("SELECT COUNT(*) AS total FROM attendance_records WHERE school_id=? AND session_id=?").bind(schoolId,recordId).first())?.total||0);
      await env.DB.prepare("DELETE FROM attendance_records WHERE school_id=? AND session_id=?").bind(schoolId,recordId).run();
      await env.DB.prepare("DELETE FROM attendance_sessions WHERE id=? AND school_id=?").bind(recordId,schoolId).run();
      await audit(env.DB,a.user,schoolId,"attendance.permanently_deleted","attendance-sessions",recordId);
      return json({ok:true,message:"Attendance register and "+count+" attendance marks permanently deleted. This cannot be undone."});
    }
    if(name==="grades"){
      const school=await env.DB.prepare("SELECT curriculum,curricula_json,school_levels_json FROM schools WHERE id=?").bind(schoolId).first();
      let levels=[],curricula=[];try{levels=JSON.parse(school?.school_levels_json||"[]")}catch{}try{curricula=JSON.parse(school?.curricula_json||"[]")}catch{}if(!Array.isArray(curricula)||!curricula.length)curricula=school?.curriculum?[school.curriculum]:[];
      const allSchoolGrades=rows.results||[];const visibleGrades=a.user.is_super_admin||url.searchParams.has("includeInactive")?allSchoolGrades:allSchoolGrades.filter(g=>gradeBelongsToSelectedLevels(g,levels,curricula));return json({ok:true,records:visibleGrades,school:{curriculum:school?.curriculum||"Kenyan CBE",curricula,levels}});
    }
    if(name==="learning-areas"&&!a.user.is_super_admin){
      return json({ok:true,records:rows.results||[]});
    }
    return json({ok:true,records:rows.results||[]});
  }catch(error){console.error("NAVSTAR data read",name,error);return json({ok:false,error:"Could not load "+name+" from the database."},500)}
}
async function validateAcademicCalendarDates(db,name,schoolId,values,currentId=null){
 if(!["years","terms"].includes(name))return null;
 const start=String(values.start_date||""),end=String(values.end_date||"");
 if(!/^\d{4}-\d{2}-\d{2}$/.test(start)||!/^\d{4}-\d{2}-\d{2}$/.test(end)||!Number.isFinite(Date.parse(start+"T00:00:00Z"))||!Number.isFinite(Date.parse(end+"T00:00:00Z")))return "Enter valid start and end dates.";
 if(start>end)return "The start date must be on or before the end date.";
 if(name==="years"){
  const overlap=await db.prepare("SELECT id,name FROM academic_years WHERE school_id=? AND id<>? AND start_date<=? AND end_date>=? LIMIT 1").bind(schoolId,currentId||"",end,start).first();
  if(overlap)return "These dates overlap academic year "+overlap.name+". Use one academic-year record and place all curricula under it.";
 }else{
  const year=await db.prepare("SELECT start_date,end_date FROM academic_years WHERE id=? AND school_id=?").bind(values.academic_year_id,schoolId).first();
  if(!year)return "Select an academic year belonging to this school.";
  if(start<year.start_date||end>year.end_date)return "Term dates must fall within the selected academic year.";
  const overlap=await db.prepare("SELECT id,name FROM terms WHERE school_id=? AND academic_year_id=? AND id<>? AND start_date<=? AND end_date>=? LIMIT 1").bind(schoolId,values.academic_year_id,currentId||"",end,start).first();
  if(overlap)return "These dates overlap "+overlap.name+". Adjust the term dates so terms do not overlap.";
 }
 return null;
}
export async function onRequestPost({request,env}){
  const a=await auth(request,env);if(a.error)return a.error;
  const pathParts=new URL(request.url).pathname.split("/").filter(Boolean);
  if(pathParts[pathParts.length-1]==="school-settings"){
    if(!a.user.school_id||!allowed(a.user,"school.settings.manage"))return json({ok:false,error:"Your role does not have permission to change school settings."},403);
    let body;try{body=await request.json()}catch{return json({ok:false,error:"Invalid school settings."},400)}
    const mode=String(body.senior_school_pathway_mode||"");
    if(!["pathway_based","mixed"].includes(mode))return json({ok:false,error:"Choose Pathway-based or Mixed pathways."},400);
    try{
      const row=await env.DB.prepare("SELECT settings_json FROM school_settings WHERE school_id=?").bind(a.user.school_id).first();let settings={};try{settings=JSON.parse(row?.settings_json||"{}")}catch{}
      settings.senior_school_pathway_mode=mode;
      await env.DB.prepare("INSERT OR IGNORE INTO school_settings(school_id) VALUES(?)").bind(a.user.school_id).run();
      const update=await env.DB.prepare("UPDATE school_settings SET settings_json=?,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE school_id=?").bind(JSON.stringify(settings),a.user.school_id).run();
      if(!update.meta?.changes)throw new Error("No school settings row was updated.");
      const saved=await env.DB.prepare("SELECT settings_json FROM school_settings WHERE school_id=?").bind(a.user.school_id).first();let verified={};try{verified=JSON.parse(saved?.settings_json||"{}")}catch{}
      if(verified.senior_school_pathway_mode!==mode)return json({ok:false,error:"The pathway setting could not be verified as saved. Please try again."},500);
      const seniorStreams=await env.DB.prepare("SELECT s.id,s.pathway,s.pathways_json,g.curriculum,g.stage_code,g.stage_name,g.school_level FROM streams s JOIN grade_levels g ON g.id=s.grade_level_id AND g.school_id=s.school_id WHERE s.school_id=?").bind(a.user.school_id).all();const seniorRows=(seniorStreams.results||[]).filter(isCbeSeniorGrade);const pathwayUpdates=seniorRows.map(s=>{const paths=mode==="pathway_based"?canonicalPathwayList(s.pathways_json||s.pathway):[];return env.DB.prepare("UPDATE streams SET pathway_mode=?,pathway=?,pathways_json=? WHERE id=? AND school_id=?").bind(paths.length?"pathway":"mixed",paths.length===1?paths[0]:null,paths.length?JSON.stringify(paths):null,s.id,a.user.school_id)});for(let i=0;i<pathwayUpdates.length;i+=80)await env.DB.batch(pathwayUpdates.slice(i,i+80));
      await audit(env.DB,a.user,a.user.school_id,"school.settings.senior_pathway_updated","school_settings",mode);
      if(mode==="pathway_based"){const grade10Streams=seniorRows.filter(s=>/(?:GRADE|G)?10$/.test((String(s.stage_code||"")+" "+String(s.stage_name||"")).toUpperCase().replace(/[^A-Z0-9]/g,""))&&["STEM","Social Sciences","Arts & Sports Science"].includes(s.pathway));for(const stream of grade10Streams)await syncSeniorStreamPathway(env.DB,a.user.school_id,stream.id,{preferGrade10:true});}
      const finalStreams=mode==="pathway_based"?await env.DB.prepare("SELECT s.pathway,s.pathways_json,g.curriculum,g.stage_code,g.stage_name,g.school_level FROM streams s JOIN grade_levels g ON g.id=s.grade_level_id AND g.school_id=s.school_id WHERE s.school_id=?").bind(a.user.school_id).all():null;
      const incomplete=mode==="pathway_based"?{total:(finalStreams.results||[]).filter(s=>isCbeSeniorGrade(s)&&!canonicalPathwayList(s.pathways_json||s.pathway).length).length}:null;
      return json({ok:true,settings:{senior_school_pathway_mode:mode},message:mode==="pathway_based"&&Number(incomplete?.total||0)>0?"Pathway-based arrangement saved. Set a pathway on each Senior School stream in Classes → Streams; matching stream names will stay aligned across Grades 10–12.":"Senior School pathway arrangement saved successfully."});
    }catch(error){console.error("NAVSTAR school pathway settings save",error);return json({ok:false,error:"Senior School pathway arrangement could not be saved."},500)}
  }
  if(pathParts.slice(-2).join("/")==="learning-area-catalogue/select"){
    if(!allowed(a.user,"academics.manage"))return json({ok:false,error:"Your role does not have permission to configure school learning areas."},403);
    let body;try{body=await request.json()}catch{return json({ok:false,error:"Invalid learning-area selection."},400)}
    const schoolId=a.user.is_super_admin?String(body.school_id||""):a.user.school_id,selected=Array.isArray(body.selected)?body.selected:[];
    if(!schoolId||(!a.user.is_super_admin&&body.school_id&&body.school_id!==schoolId)||selected.length>1000)return json({ok:false,error:"A valid school and learning-area selection are required."},400);
    try{
      const grades=await env.DB.prepare("SELECT id,curriculum,stage_code FROM grade_levels WHERE school_id=? AND is_active=1").bind(schoolId).all();
      let master=[];const savedCatalogue=await env.DB.prepare("SELECT setting_value FROM platform_settings WHERE setting_key='learning_area_catalogue'").first();
      try{const parsed=JSON.parse(savedCatalogue?.setting_value||"{}");master=Array.isArray(parsed.areas)?parsed.areas:[]}catch{}
      if(!master.length){const rows=await env.DB.prepare("SELECT DISTINCT curriculum,stage_code AS level,code,name,pathway,is_mandatory AS mandatory FROM learning_areas WHERE is_active=1 AND COALESCE(school_customized,0)=0").all();master=rows.results||[];}
      const gradeRows=grades.results||[],statements=[],seen=new Set();
      for(const item of selected){
        const curriculum=clean(item.curriculum),level=String(item.level||"").trim(),code=String(item.code||"").trim().toUpperCase(),name=clean(item.name),rawPaths=item.pathways??item.pathway??[],pathList=Array.isArray(rawPaths)?[...new Set(rawPaths.map(x=>String(x||"").trim()).filter(Boolean))]:(rawPaths?[String(rawPaths).trim()]:[]),pathway=pathList.length?JSON.stringify(pathList):null,mandatory=Number(item.mandatory)===1?1:0;
        if(!curriculum||!level||!code||!name)continue;
        const approved=master.some(x=>{let paths=x.pathways??x.pathway??[];if(typeof paths==="string"){try{const parsed=JSON.parse(paths);paths=Array.isArray(parsed)?parsed:[paths]}catch{paths=paths?[paths]:[]}}paths=(Array.isArray(paths)?paths:[paths]).map(v=>String(v||"").trim().toLowerCase()).sort();let selectedPaths=pathway?[String(pathway)]:[];if(pathway){try{const parsed=JSON.parse(String(pathway));if(Array.isArray(parsed))selectedPaths=parsed.map(v=>String(v||"").trim().toLowerCase())}catch{}}selectedPaths=selectedPaths.sort();return String(x.curriculum||"").toLowerCase()===curriculum.toLowerCase()&&String(x.level||"").toLowerCase()===level.toLowerCase()&&String(x.code||"").toLowerCase()===code.toLowerCase()&&JSON.stringify(paths)===JSON.stringify(selectedPaths)});
        if(!approved)return json({ok:false,error:"One or more selected learning areas are not in the approved Super Admin catalogue. Refresh and try again."},409);
        const targets=gradeRows.filter(g=>String(g.curriculum||"").toLowerCase()===curriculum.toLowerCase()&&String(g.stage_code||"").toLowerCase()===level.toLowerCase());
        for(const grade of targets){
          const key=grade.id+"|"+code.toLowerCase()+"|"+(pathway||"").toLowerCase();if(seen.has(key))continue;seen.add(key);
          const existing=await env.DB.prepare("SELECT id FROM learning_areas WHERE school_id=? AND curriculum=? AND stage_code=? AND lower(COALESCE(NULLIF(catalogue_code,''),NULLIF(code,''),name))=lower(?) LIMIT 1").bind(schoolId,curriculum,grade.stage_code,code,pathway).first();
          if(existing)statements.push(env.DB.prepare("UPDATE learning_areas SET is_active=1,pathway=?,is_mandatory=CASE WHEN school_customized=1 THEN is_mandatory ELSE ? END WHERE id=? AND school_id=?").bind(pathway,mandatory,existing.id,schoolId));
          else statements.push(env.DB.prepare("INSERT INTO learning_areas(id,school_id,curriculum,code,name,stage_code,pathway,is_active,is_mandatory,source_template,catalogue_code) VALUES(?,?,?,?,?,?,?,1,?,?,?)").bind(crypto.randomUUID(),schoolId,curriculum,code,name,grade.stage_code,pathway,mandatory,"superadmin-central-catalogue",code));
        }
      }
      if(statements.length)await env.DB.batch(statements);
      const verified=await env.DB.prepare("SELECT COUNT(*) AS total FROM learning_areas WHERE school_id=? AND is_active=1").bind(schoolId).first();
      return json({ok:true,savedCount:statements.length,activeLearningAreas:Number(verified?.total||0),message:"Selected central catalogue learning areas were added or enabled. Existing unselected records were preserved."});
    }catch(error){console.error("NAVSTAR central catalogue selection",error);return json({ok:false,error:"Selected learning areas could not be saved. Existing school records were not intentionally removed."},500)}
  }
  if(pathParts.slice(-2).join("/") === "assessments/bulk-exam"){
    if(!allowed(a.user,permissionFor("assessments",true)))return json({ok:false,error:"Your role does not have permission to create exam papers."},403);
    let body;try{body=await request.json()}catch{return json({ok:false,error:"Invalid exam setup."},400)}
    const schoolId=a.user.is_super_admin?String(body.school_id||""):a.user.school_id,gradeIds=[...new Set((Array.isArray(body.grade_level_ids)?body.grade_level_ids:[]).map(String))],areaIds=[...new Set((Array.isArray(body.learning_area_ids)?body.learning_area_ids:[]).map(String))];
    const year=clean(body.academic_year_id),term=clean(body.term_id)||null,title=clean(body.title),type=clean(body.assessment_type),date=clean(body.assessment_date),start=clean(body.start_time),end=clean(body.end_time),deadline=clean(body.mark_submission_deadline),max=Number(body.max_score||100),weight=Number(body.weight??1);
    const allowedTypes=["Opener","Midterm","Closer","Mock","CAT","RAT","Quiz","Assignment","Project","Practical","Observation"];
    if(!schoolId||(!a.user.is_super_admin&&body.school_id&&body.school_id!==schoolId)||!year||!title||!allowedTypes.includes(type)||!gradeIds.length||!areaIds.length||gradeIds.length>50||areaIds.length>100||!date||!start||!end||end<=start||!deadline||!Number.isFinite(max)||max<=0||!Number.isFinite(weight)||weight<0)return json({ok:false,error:"Choose an academic year, paper type, at least one class and subject, exam date, start/end time and mark deadline."},400);
    if(Date.parse(deadline+"T23:59:59+03:00")<Date.parse(date+"T00:00:00+03:00"))return json({ok:false,error:"The mark submission deadline cannot be before the examination date."},400);
    try{
      const yearRow=await env.DB.prepare("SELECT id FROM academic_years WHERE id=? AND school_id=?").bind(year,schoolId).first();if(!yearRow)return json({ok:false,error:"The selected academic year does not belong to this school."},400);
      if(term){const termRow=await env.DB.prepare("SELECT id FROM terms WHERE id=? AND school_id=? AND academic_year_id=?").bind(term,schoolId,year).first();if(!termRow)return json({ok:false,error:"The selected term does not belong to this academic year and school."},400);}
      const marks=await env.DB.prepare("SELECT id,curriculum,stage_code,school_level FROM grade_levels WHERE school_id=? AND is_active=1 AND id IN ("+gradeIds.map(()=>"?").join(",")+")").bind(schoolId,...gradeIds).all();
      if((marks.results||[]).length!==gradeIds.length)return json({ok:false,error:"One or more selected classes are inactive or outside this school."},400);
      const subjects=await env.DB.prepare("SELECT id,curriculum,stage_code,name,is_active,pathway,subject_type FROM learning_areas WHERE school_id=? AND is_active=1 AND id IN ("+areaIds.map(()=>"?").join(",")+")").bind(schoolId,...areaIds).all();
      if((subjects.results||[]).length!==areaIds.length)return json({ok:false,error:"One or more selected learning areas are not currently offered by this school."},400);
      if((subjects.results||[]).some(x=>String(x.subject_type||"").toLowerCase()==="co-curricular"))return json({ok:false,error:"Co-curricular learning areas such as Maktaba, Library and Life Skills are not examinable. Remove them from the examination selection."},400);
      const statements=[],created=[];
      for(const grade of marks.results||[])for(const area of subjects.results||[]){
        if(area.curriculum!==grade.curriculum||area.stage_code!==grade.stage_code)continue;
        const idValue=crypto.randomUUID(),areaPaths=learningAreaPathways(area.pathway),pathway=areaPaths.length>1?null:(area.pathway||null),session=clean(body.examination_session)||type;
        const issue=await validateLearningAreaClassAndPathway(env.DB,"assessments",schoolId,{grade_level_id:grade.id,learning_area_id:area.id,pathway});
        if(issue)return json({ok:false,error:issue},400);
        statements.push(env.DB.prepare("INSERT INTO assessments(id,school_id,academic_year_id,term_id,grade_level_id,learning_area_id,title,assessment_number,examination_session,assessment_type,max_score,weight,pathway,due_date,assessment_date,start_time,end_time,mark_submission_deadline,status,created_by) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)").bind(idValue,schoolId,year,term,grade.id,area.id,title+" - "+area.name,clean(body.assessment_number)||null,session,type,max,weight,pathway,deadline,date,start,end,deadline,"draft",a.user.id));
        created.push(idValue);
      }
      if(!statements.length)return json({ok:false,error:"None of the selected learning areas match the selected classes. Select matching curriculum levels and subjects."},400);
      if(statements.length>400)return json({ok:false,error:"This selection creates more than 400 papers. Narrow the classes or learning areas and save in smaller groups."},400);
      for(let i=0;i<statements.length;i+=50)await env.DB.batch(statements.slice(i,i+50));
      await audit(env.DB,a.user,schoolId,"exam.papers.generated","assessment",created.length+" papers");
      return json({ok:true,createdCount:created.length,assessmentIds:created,message:created.length+" exam papers created as drafts. Set individual dates in the exam timetable and publish when ready."},201);
    }catch(error){console.error("NAVSTAR bulk exam paper creation",error);return json({ok:false,error:"Exam papers could not be saved. No existing assessment records were changed."},500)}
  }
  if(pathParts.slice(-2).join("/") === "learning-areas/bulk-create"){
    if(!allowed(a.user,permissionFor("learning-areas",true)))return json({ok:false,error:"Your role does not have permission to manage learning areas."},403);
    let body;try{body=await request.json()}catch{return json({ok:false,error:"Invalid learning-area details."},400)}
    const schoolId=a.user.is_super_admin?String(body.school_id||""):a.user.school_id,gradeIds=[...new Set((Array.isArray(body.grade_ids)?body.grade_ids:[]).map(x=>String(x||"").trim()).filter(Boolean))],curriculum=clean(body.curriculum),requestedPhase=String(body.phase||"").trim().toLowerCase(),name=clean(body.name),code=String(body.code||"").trim().toUpperCase(),pathways=[...new Set((Array.isArray(body.pathways)?body.pathways:(body.pathway?[body.pathway]:[])).map(clean).filter(Boolean))],pathwaysJson=pathways.length?JSON.stringify(pathways):null,pathway=pathways.length===1?pathways[0]:null,isMandatory=Number(body.is_mandatory)===1?1:0,weeklyLessons=Math.max(1,Math.min(14,Math.floor(Number(body.weekly_lessons)||3))),doubleLessons=Math.max(0,Math.min(7,Math.floor(Number(body.double_lessons_per_week)||0)));
    if(!schoolId||(!a.user.is_super_admin&&body.school_id&&body.school_id!==schoolId))return json({ok:false,error:"School workspace is required."},403);
    if(!curriculum||!name||!code||!gradeIds.length||gradeIds.length>30||doubleLessons*2>weeklyLessons)return json({ok:false,error:"Choose a curriculum, enter a subject name and code, and ensure double lessons do not exceed the weekly lesson requirement."},400);
    if(pathways.length&&!/cbe|cbc|competency/i.test(curriculum))return json({ok:false,error:"Pathways are available only for CBE Senior School."},400);
    if(pathways.some(p=>!["STEM","Social Sciences","Arts & Sports Science"].includes(p)))return json({ok:false,error:"Choose valid CBE Senior School pathways."},400);
    try{
      const placeholders=gradeIds.map(()=>"?").join(",");
      const grades=await env.DB.prepare("SELECT id,stage_code,school_level FROM grade_levels WHERE school_id=? AND curriculum=? AND is_active=1 AND id IN ("+placeholders+")").bind(schoolId,curriculum,...gradeIds).all();
      if((grades.results||[]).length!==gradeIds.length)return json({ok:false,error:"One or more selected classes are inactive or belong to another curriculum."},409);
      if(body.department_id){const department=await env.DB.prepare("SELECT id FROM school_departments WHERE id=? AND school_id=? AND status='active'").bind(String(body.department_id),schoolId).first();if(!department)return json({ok:false,error:"Choose an active department belonging to this school."},409);}
      const phase=g=>{const code=String(g.stage_code||"").toUpperCase().replace(/\s+/g,"");let value="";if(/cbe|cbc|competency/i.test(curriculum)){if(/^PP[12]$/.test(code))value="Pre-Primary";else if(/^G[1-6]$/.test(code))value="Primary";else if(/^G[7-9]$/.test(code))value="Junior School";else if(/^G1[0-2]$/.test(code))value="Senior School"}if(!value&&/8-4-4|844/i.test(curriculum)){if(/^STD[1-8]$/.test(code))value="Primary";else if(/^(FORM|F)[1-4]$/.test(code))value="Secondary"}if(!value)value=String(g.school_level||"Other");return value.toLowerCase().replace(/\s+/g," ").trim()};
      const availableGrades=grades.results||[],phaseNames=[...new Set(availableGrades.map(phase))];
       if(!requestedPhase&&phaseNames.length>1)return json({ok:false,error:"Choose one curriculum phase before adding a learning area. This prevents it from being mixed across different school levels."},400);
       const selectedPhase=requestedPhase||phaseNames[0]||"",phaseGrades=availableGrades.filter(g=>phase(g)===selectedPhase);
       const targetGrades=pathways.length?phaseGrades.filter(g=>phase(g)==="senior school"):phaseGrades;
       if(!targetGrades.length)return json({ok:false,error:pathways.length?"Choose an active CBE Senior School phase and valid pathway.":"No active classes are configured in the selected curriculum phase."},400);
       const stageCodes=[...new Set(targetGrades.map(g=>g.stage_code))],stagePlaceholders=stageCodes.map(()=>"?").join(",");
      const pathwayKey=value=>{if(!value)return "";try{const parsed=typeof value==="string"?JSON.parse(value):value;return (Array.isArray(parsed)?parsed:[parsed]).filter(Boolean).map(x=>String(x).toLowerCase()).sort().join("|")}catch{return String(value).toLowerCase()}};
      const phaseKey=(()=>{const p=phase(targetGrades[0]);if(/pre-primary/.test(p))return "CBE_PRE_PRIMARY";if(/junior/.test(p))return "CBE_JUNIOR";if(/senior/.test(p))return "CBE_SENIOR";if(/primary/.test(p))return /8-4-4|844/i.test(curriculum)?"844_PRIMARY":"CBE_PRIMARY";if(/secondary/.test(p))return "844_SECONDARY";return "GRADE:"+String(targetGrades[0].stage_code||"").toUpperCase()})();
      const pathwaysKey=pathways.map(x=>String(x).toLowerCase()).sort().join("|");
      const catalogueId=id();
      await env.DB.prepare("INSERT OR IGNORE INTO learning_area_catalogue(id,school_id,curriculum,phase_key,code,name,pathways_json,pathways_key,is_active,is_mandatory,subject_type,weekly_lessons,double_lessons_per_week,source_template,school_customized) VALUES(?,?,?,?,?,?,?,?,1,?,?,?,?,?,1)").bind(catalogueId,schoolId,curriculum,phaseKey,code,name,pathwaysJson,pathwaysKey,isMandatory,clean(body.subject_type)||"learning_area",weeklyLessons,doubleLessons,"school_custom").run();
      const catalogue=await env.DB.prepare("SELECT id FROM learning_area_catalogue WHERE school_id=? AND curriculum=? AND phase_key=? AND code=? AND pathways_key=?").bind(schoolId,curriculum,phaseKey,code,pathwaysKey).first();
      if(!catalogue?.id)throw new Error("Central learning-area catalogue save could not be verified.");
      const canonicalId=catalogue.id;
      const existing=await env.DB.prepare("SELECT id,stage_code,pathway,pathways_json FROM learning_areas WHERE school_id=? AND curriculum=? AND upper(COALESCE(NULLIF(code,''),catalogue_code,''))=? AND stage_code IN ("+stagePlaceholders+")").bind(schoolId,curriculum,code,...stageCodes).all();
      const records=[],updates=[];
      for(const grade of targetGrades){
        const prior=(existing.results||[]).find(row=>String(row.stage_code)===String(grade.stage_code)&&pathwayKey(row.pathways_json||row.pathway)===pathways.map(x=>String(x).toLowerCase()).sort().join("|"));
        if(prior)updates.push(env.DB.prepare("UPDATE learning_areas SET name=?,code=?,catalogue_code=?,catalogue_id=?,pathway=?,pathways_json=?,is_active=1,is_mandatory=?,subject_type=?,weekly_lessons=?,double_lessons_per_week=?,source_template='school_custom',school_customized=1,department_id=? WHERE id=? AND school_id=?").bind(name,code,code,canonicalId,pathway,pathwaysJson,isMandatory,clean(body.subject_type)||"learning_area",weeklyLessons,doubleLessons,clean(body.department_id)||null,prior.id,schoolId));
        else records.push({id:id(),school_id:schoolId,curriculum,stage_code:grade.stage_code,name,code,catalogue_code:code,catalogue_id:canonicalId,pathway,pathways_json:pathwaysJson,is_active:1,is_mandatory:isMandatory,subject_type:clean(body.subject_type)||"learning_area",weekly_lessons:weeklyLessons,double_lessons_per_week:doubleLessons,source_template:"school_custom",school_customized:1,department_id:clean(body.department_id)||null});
      }
      const statements=[...updates,...records.map(x=>env.DB.prepare("INSERT INTO learning_areas(id,school_id,curriculum,stage_code,name,code,catalogue_code,catalogue_id,pathway,pathways_json,is_active,is_mandatory,subject_type,weekly_lessons,double_lessons_per_week,source_template,school_customized,department_id) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)").bind(x.id,x.school_id,x.curriculum,x.stage_code,x.name,x.code,x.catalogue_code,x.catalogue_id,x.pathway,x.pathways_json,x.is_active,x.is_mandatory,x.subject_type,x.weekly_lessons,x.double_lessons_per_week,x.source_template,x.school_customized,x.department_id))];
      for(let i=0;i<statements.length;i+=50)await env.DB.batch(statements.slice(i,i+50));
      const saved=await env.DB.prepare("SELECT id FROM learning_areas WHERE school_id=? AND curriculum=? AND stage_code IN ("+stagePlaceholders+") AND upper(COALESCE(NULLIF(code,''),catalogue_code,''))=? AND COALESCE(pathways_json,'')=?").bind(schoolId,curriculum,...stageCodes,code,pathwaysJson||"").all();
      const savedCount=(saved.results||[]).length;
      if(savedCount<targetGrades.length)throw new Error("Learning-area save verification failed.");
      if(isMandatory)await syncCompulsoryLearningAreas(env.DB,schoolId);
      await audit(env.DB,a.user,schoolId,"learning_areas.level_catalogue_created","learning_areas",savedCount+" class learning-area records");
      return json({ok:true,savedCount,records,message:name+" added or updated in "+savedCount+" active classes"+(pathways.length?" under "+pathways.join(", "):"")+"."},201);
    }catch(error){console.error("NAVSTAR bulk learning-area create",error);return json({ok:false,error:"The learning area could not be added to every class in this level. No successful save was confirmed."},500)}
  }
  if(pathParts.slice(-2).join("/") === "staff-learning-areas/bulk"){
    if(!allowed(a.user,permissionFor("staff-learning-areas",true)))return json({ok:false,error:"Your role does not have permission to manage teacher subject combinations."},403);
    let body;try{body=await request.json()}catch{return json({ok:false,error:"Invalid teacher subject combination."},400)}
    const schoolId=a.user.is_super_admin?String(body.school_id||""):a.user.school_id,staffId=String(body.staff_id||""),isTeacher=Number(body.is_teacher)===1,subjects=Array.isArray(body.subjects)?body.subjects:[];
    if(!schoolId||!staffId||(!a.user.is_super_admin&&body.school_id&&body.school_id!==schoolId))return json({ok:false,error:"School and staff profile are required."},400);
     // The database unique key excludes stage_code and learning_area_name.
     // One curriculum + learning-area code is one teacher combination across all stages.
     const unique=new Map();for(const item of subjects){const curriculum=clean(item.curriculum),code=String(item.code||"").trim(),name=clean(item.name);if(curriculum&&code&&name){const key=curriculum+"|"+code.toLowerCase();if(!unique.has(key))unique.set(key,{curriculum,stage_code:"",code,name})}}
     if(isTeacher&&unique.size<1)return json({ok:false,error:"Select at least one learning area in the teacher’s curriculum combination."},400);
     if(!isTeacher)unique.clear();const desired=[...unique.values()];
     try{
       const staff=await env.DB.prepare("SELECT id FROM staff_profiles WHERE id=? AND school_id=?").bind(staffId,schoolId).first();
       if(!staff)return json({ok:false,error:"Staff profile does not belong to this school."},404);
       for(const item of desired){
         const found=await env.DB.prepare("SELECT 1 AS found FROM learning_areas WHERE school_id=? AND curriculum=? AND is_active=1 AND lower(COALESCE(NULLIF(catalogue_code,''),NULLIF(code,''),name))=lower(?) AND lower(name)=lower(?) LIMIT 1").bind(schoolId,item.curriculum,item.code,item.name).first();
         if(!found)return json({ok:false,error:"Learning area "+item.name+" is no longer active in the school catalogue. Refresh and try again."},409);
       }
       const existing=await env.DB.prepare("SELECT id,curriculum,learning_area_code FROM staff_learning_areas WHERE school_id=? AND staff_id=?").bind(schoolId,staffId).all();
       const existingByKey=new Map((existing.results||[]).map(row=>[String(row.curriculum)+"|"+String(row.learning_area_code||"").toLowerCase(),row]));
       const statements=[
         env.DB.prepare("UPDATE staff_profiles SET is_teacher=? WHERE id=? AND school_id=?").bind(isTeacher?1:0,staffId,schoolId),
         env.DB.prepare("UPDATE staff_learning_areas SET status='inactive' WHERE school_id=? AND staff_id=?").bind(schoolId,staffId)
       ];
       for(const item of desired){
         const prior=existingByKey.get(item.curriculum+"|"+item.code.toLowerCase());
         if(prior)statements.push(env.DB.prepare("UPDATE staff_learning_areas SET stage_code='',learning_area_name=?,status='active' WHERE id=? AND school_id=? AND staff_id=?").bind(item.name,prior.id,schoolId,staffId));
         else statements.push(env.DB.prepare("INSERT INTO staff_learning_areas(id,school_id,staff_id,curriculum,stage_code,learning_area_code,learning_area_name,status) VALUES(?,?,?,?,?,?,?,'active')").bind(id(),schoolId,staffId,item.curriculum,"",item.code,item.name));
       }
       await env.DB.batch(statements);
const [verify,profile]=await Promise.all([
        env.DB.prepare("SELECT COUNT(*) AS total FROM staff_learning_areas WHERE school_id=? AND staff_id=? AND status='active'").bind(schoolId,staffId).first(),
        env.DB.prepare("SELECT is_teacher FROM staff_profiles WHERE id=? AND school_id=?").bind(staffId,schoolId).first()
      ]);
      if(Number(profile?.is_teacher)!==(isTeacher?1:0)||Number(verify?.total)!==desired.length)throw new Error("Teacher subject-combination verification failed: expected "+desired.length+" active learning areas, found "+Number(verify?.total||0)+".");
      await audit(env.DB,a.user,schoolId,"teacher.subject_combination_updated","staff_profiles",staffId);
      return json({ok:true,is_teacher:isTeacher?1:0,subjectCount:Number(verify?.total||0),message:isTeacher?"Teacher profile and subject combination saved.":"Teaching profile disabled."});
    }catch(error){console.error("NAVSTAR teacher subject combination update",error);return json({ok:false,error:"Teacher profile and subject combination could not be saved and verified. "+(error?.message||"Check the school learning-area catalogue and retry.")},500)}
  }
  if(pathParts.slice(-2).join("/") === "learning-areas/bulk"){
    if(!allowed(a.user,permissionFor("learning-areas",true)))return json({ok:false,error:"Your role does not have permission to manage learning areas."},403);
    let body;try{body=await request.json()}catch{return json({ok:false,error:"Invalid learning-area update."},400)}
    const ids=[...new Set((Array.isArray(body.ids)?body.ids:[]).map(x=>String(x||"").trim()).filter(Boolean))],active=Number(body.is_active),schoolId=a.user.is_super_admin?String(body.school_id||""):a.user.school_id;
    if(!schoolId||(!a.user.is_super_admin&&body.school_id&&body.school_id!==schoolId))return json({ok:false,error:"School workspace is required."},403);
    if(!ids.length||ids.length>100||![0,1].includes(active))return json({ok:false,error:"Choose between 1 and 100 learning areas and a valid offering status."},400);
    try{
      const placeholders=ids.map(()=>"?").join(",");
      const current=await env.DB.prepare("SELECT id,is_mandatory,catalogue_id FROM learning_areas WHERE school_id=? AND id IN ("+placeholders+")").bind(schoolId,...ids).all();
      if((current.results||[]).length!==ids.length)return json({ok:false,error:"Some learning areas are no longer available in this school. Refresh and try again."},409);
      const catalogueIds=[...new Set((current.results||[]).map(x=>x.catalogue_id).filter(Boolean))];
       await env.DB.batch([...ids.map(recordId=>env.DB.prepare("UPDATE learning_areas SET is_active=? WHERE id=? AND school_id=?").bind(active,recordId,schoolId)),...catalogueIds.map(catalogueId=>env.DB.prepare("UPDATE learning_area_catalogue SET is_active=?,school_customized=1,updated_at=CURRENT_TIMESTAMP WHERE id=? AND school_id=?").bind(active,catalogueId,schoolId))]);
      if(active===1)await syncCompulsoryLearningAreas(env.DB,schoolId);
      const saved=await env.DB.prepare("SELECT id,is_active FROM learning_areas WHERE school_id=? AND id IN ("+placeholders+")").bind(schoolId,...ids).all();
      if((saved.results||[]).length!==ids.length||(saved.results||[]).some(x=>Number(x.is_active)!==active))throw new Error("Learning-area offering verification failed.");
      await audit(env.DB,a.user,schoolId,"learning_areas.phase_offering_updated","learning_areas",ids.join(","));
      return json({ok:true,savedCount:ids.length,message:"Learning-area offering updated."});
    }catch(error){console.error("NAVSTAR learning-area phase update",error);return json({ok:false,error:"Learning-area offering could not be saved and verified. Refresh before retrying."},500)}
  }
  if(pathParts.slice(-2).join("/") === "learning-areas/bulk-settings"){
    if(!allowed(a.user,permissionFor("learning-areas",true)))return json({ok:false,error:"Your role does not have permission to manage learning areas."},403);
    let body;try{body=await request.json()}catch{return json({ok:false,error:"Invalid learning-area settings."},400)}
    const ids=[...new Set((Array.isArray(body.ids)?body.ids:[]).map(x=>String(x||"").trim()).filter(Boolean))],schoolId=a.user.is_super_admin?String(body.school_id||""):a.user.school_id;
    const allowedFields=["is_mandatory","subject_type","weekly_lessons","double_lessons_per_week","department_id"],entries=allowedFields.filter(key=>Object.prototype.hasOwnProperty.call(body,key));
    if(!schoolId||(!a.user.is_super_admin&&body.school_id&&body.school_id!==schoolId))return json({ok:false,error:"School workspace is required."},403);
    if(!ids.length||ids.length>100||!entries.length)return json({ok:false,error:"Select learning areas and at least one setting to save."},400);
    if(Object.prototype.hasOwnProperty.call(body,"is_mandatory")&&![0,1].includes(Number(body.is_mandatory)))return json({ok:false,error:"Choose whether the learning area is compulsory or elective."},400);
    if(Object.prototype.hasOwnProperty.call(body,"subject_type")&&!String(body.subject_type||"").trim())return json({ok:false,error:"Choose a valid learning-area type."},400);
    const weekly=Object.prototype.hasOwnProperty.call(body,"weekly_lessons")?Number(body.weekly_lessons):null;
    const doubles=Object.prototype.hasOwnProperty.call(body,"double_lessons_per_week")?Number(body.double_lessons_per_week):null;
    if(weekly!==null&&(!Number.isInteger(weekly)||weekly<1||weekly>14))return json({ok:false,error:"Lessons per week must be a whole number from 1 to 14."},400);
    if(doubles!==null&&(!Number.isInteger(doubles)||doubles<0||doubles>7||(weekly!==null&&doubles*2>weekly)))return json({ok:false,error:"Double lessons must be a whole number and cannot exceed half the weekly lessons."},400);
    try{
      const placeholders=ids.map(()=>"?").join(",");
      const current=await env.DB.prepare("SELECT id,catalogue_id FROM learning_areas WHERE school_id=? AND id IN ("+placeholders+")").bind(schoolId,...ids).all();
      if((current.results||[]).length!==ids.length)return json({ok:false,error:"Some learning areas are no longer available in this school. Refresh and try again."},409);
      if(Object.prototype.hasOwnProperty.call(body,"department_id")&&body.department_id){
        const department=await env.DB.prepare("SELECT id FROM school_departments WHERE id=? AND school_id=? AND status='active'").bind(String(body.department_id),schoolId).first();
        if(!department)return json({ok:false,error:"Choose an active department belonging to this school."},409);
      }
      const sets=entries.map(key=>key+"=?").join(",");
      const values=entries.map(key=>key==="department_id"?(body[key]||null):key==="subject_type"?String(body[key]).trim():Number(body[key]));
      const statements=ids.map(recordId=>env.DB.prepare("UPDATE learning_areas SET "+sets+",school_customized=1,source_template='school_custom' WHERE id=? AND school_id=?").bind(...values,recordId,schoolId));
      const catalogueIds=[...new Set((current.results||[]).map(x=>x.catalogue_id).filter(Boolean))];
      const centralFields=entries.filter(key=>["is_mandatory","subject_type","weekly_lessons","double_lessons_per_week"].includes(key));
      if(centralFields.length){
        const centralSet=centralFields.map(key=>key+"=?").join(",");
        const centralValues=centralFields.map(key=>key==="subject_type"?String(body[key]).trim():Number(body[key]));
        for(const catalogueId of catalogueIds)statements.push(env.DB.prepare("UPDATE learning_area_catalogue SET "+centralSet+",school_customized=1,updated_at=CURRENT_TIMESTAMP WHERE id=? AND school_id=?").bind(...centralValues,catalogueId,schoolId));
      }
      await env.DB.batch(statements);
      if(Number(body.is_mandatory)===1)await syncCompulsoryLearningAreas(env.DB,schoolId);
      const saved=await env.DB.prepare("SELECT id FROM learning_areas WHERE school_id=? AND id IN ("+placeholders+")").bind(schoolId,...ids).all();
      if((saved.results||[]).length!==ids.length)throw new Error("Learning-area settings verification failed.");
      await audit(env.DB,a.user,schoolId,"learning_areas.central_settings_updated","learning_areas",ids.join(","));
      return json({ok:true,savedCount:ids.length,message:"Learning-area settings saved successfully for all applicable classes."});
    }catch(error){console.error("NAVSTAR central learning-area settings",error);return json({ok:false,error:"Learning-area settings could not be saved and verified. Refresh before retrying."},500)}
  }
  if(pathParts.slice(-2).join("/") === "grade-boundaries/bulk"){
    if(!allowed(a.user,permissionFor("grade-boundaries",true)))return json({ok:false,error:"Your role does not have permission to change grading boundaries."},403);
    await ensureGradeBoundaryScope(env.DB);
    let body;try{body=await request.json()}catch{return json({ok:false,error:"Invalid grading table data."},400)}
    const schoolId=a.user.is_super_admin?String(body.school_id||""):a.user.school_id;
    const records=Array.isArray(body.records)?body.records:[];
    if(!schoolId)return json({ok:false,error:"School workspace is required."},400);
    if(!a.user.is_super_admin&&body.school_id&&body.school_id!==a.user.school_id)return json({ok:false,error:"You cannot update another school."},403);
    if(!records.length||records.length>100)return json({ok:false,error:"Submit between 1 and 100 grading rows."},400);
    try{
      const schemeIds=[...new Set(records.map(x=>String(x.scheme_id||"")))];
      if(schemeIds.length!==1||!schemeIds[0])return json({ok:false,error:"All rows must belong to one grading scheme."},400);
      const scheme=await env.DB.prepare("SELECT id FROM grading_schemes WHERE id=? AND school_id=?").bind(schemeIds[0],schoolId).first();
      if(!scheme)return json({ok:false,error:"The selected grading scheme does not belong to this school."},400);
      const statements=[],ids=[];
      for(let index=0;index<records.length;index++){
        const row=records[index],min=Number(row.min_score),max=Number(row.max_score),points=row.points===null||row.points===""||row.points===undefined?null:Number(row.points),label=clean(row.label),idValue=row.id?String(row.id):id();
        if(!label||!Number.isFinite(min)||!Number.isFinite(max)||min<0||max>100||min>max||(points!==null&&!Number.isFinite(points)))return json({ok:false,error:"Invalid grading values in row "+(index+1)+"."},400);
        if(row.id){const current=await env.DB.prepare("SELECT id FROM grade_boundaries WHERE id=? AND school_id=? AND scheme_id=?").bind(idValue,schoolId,schemeIds[0]).first();if(!current)return json({ok:false,error:"Grading row "+(index+1)+" no longer exists. Refresh the table before saving."},409);
          statements.push(env.DB.prepare("UPDATE grade_boundaries SET label=?,min_score=?,max_score=?,points=?,descriptor=?,rubric=?,remark=? WHERE id=? AND school_id=? AND scheme_id=?").bind(label,min,max,points,row.descriptor||null,row.rubric||null,row.remark||null,idValue,schoolId,schemeIds[0]));
        }else statements.push(env.DB.prepare("INSERT INTO grade_boundaries(id,school_id,scheme_id,label,min_score,max_score,points,descriptor,rubric,remark) VALUES(?,?,?,?,?,?,?,?,?,?)").bind(idValue,schoolId,schemeIds[0],label,min,max,points,row.descriptor||null,row.rubric||null,row.remark||null));
        ids.push(idValue);
      }
      const sorted=records.map(x=>({label:clean(x.label),min:Number(x.min_score),max:Number(x.max_score)})).sort((x,y)=>x.min-y.min);
      for(let i=1;i<sorted.length;i++)if(sorted[i].min<=sorted[i-1].max)return json({ok:false,error:"Grading ranges overlap between "+sorted[i-1].label+" and "+sorted[i].label+"."},400);
      await env.DB.batch(statements);
      const placeholders=ids.map(()=>"?").join(",");
      const saved=await env.DB.prepare("SELECT id,school_id,scheme_id,label,min_score,max_score,points,descriptor,rubric,remark FROM grade_boundaries WHERE school_id=? AND scheme_id=? AND id IN ("+placeholders+")").bind(schoolId,schemeIds[0],...ids).all();
      if((saved.results||[]).length!==ids.length)throw new Error("Not all grading rows could be read back after saving.");
      await audit(env.DB,a.user,schoolId,"grading.boundaries.saved","grading_scheme",schemeIds[0]);
      return json({ok:true,savedCount:ids.length,records:saved.results});
    }catch(error){console.error("NAVSTAR bulk grading save",error);return json({ok:false,error:String(error?.message||"The grading table could not be saved. No partial update was committed.")},500)}
  }
  const name=new URL(request.url).pathname.split("/").pop(),cfg=resources[name];
  if(!cfg)return json({ok:false,error:"Unknown data resource."},404);
  const boardingAccess=enforceBoardingFeature(a.user,name);if(boardingAccess)return boardingAccess;
  if(name==="departments")await ensureDepartments(env.DB);
  if(name==="learners")await ensureLearnerIdentifierColumns(env.DB);
  if(!allowed(a.user,permissionFor(name,true)))return json({ok:false,error:"Your role does not have permission to change this resource."},403);
  if(name==="grades"&&!a.user.is_super_admin)return json({ok:false,error:"Classes are configured by Navstar Super Admin. School Admins may create streams only."},403);
  if(name==="classes")return json({ok:false,error:"Class groups are no longer created. Classes are centrally configured; manage streams under each class instead."},405);
  if(name==="learning-areas"&&!a.user.is_super_admin){/* School Admins may manage school-owned learning areas in every configured curriculum phase. */}
  if(name==="grade-boundaries")await ensureGradeBoundaryScope(env.DB);
  if(cfg.readOnly)return json({ok:false,error:"This resource is read-only."},405);
  let body;try{body=await request.json()}catch{return json({ok:false,error:"Invalid record data."},400)}
  const values=bodyFields(body,cfg);
  for(const key of cfg.required)if(values[key]===undefined||values[key]===null||values[key]==="")return json({ok:false,error:key+" is required."},400);
  const schoolId=cfg.scope?(a.user.is_super_admin?values.school_id:a.user.school_id):(values.school_id||null);
  if(cfg.scope&&!schoolId)return json({ok:false,error:"School workspace is required."},400);
  if(cfg.scope&&!a.user.is_super_admin&&values.school_id&&values.school_id!==a.user.school_id)return json({ok:false,error:"You cannot create records for another school."},403);
  if(cfg.scope&&!await env.DB.prepare("SELECT 1 FROM schools WHERE id=?"+(a.user.is_super_admin?"":" AND status='active'")).bind(schoolId).first())return json({ok:false,error:"School not found or inactive."},404);
  if(cfg.scope)values.school_id=schoolId;
  if(name==="boarding-houses"){
    const capacity=Number(values.capacity);
    if(!Number.isInteger(capacity)||capacity<1||capacity>10000)return json({ok:false,error:"Dormitory capacity must be a whole number between 1 and 10,000."},400);
    if(!String(values.name||"").trim())return json({ok:false,error:"Dormitory name is required."},400);
    if(values.supervisor_staff_id){const supervisor=await env.DB.prepare("SELECT id FROM staff_profiles WHERE id=? AND school_id=? AND employment_status='active'").bind(values.supervisor_staff_id,schoolId).first();if(!supervisor)return json({ok:false,error:"Choose an active staff supervisor from this school."},400);}
  }
  if(name==="boarding-rooms"){
    const house=await env.DB.prepare("SELECT id,capacity,status FROM boarding_houses WHERE id=? AND school_id=?").bind(values.house_id,schoolId).first(),capacity=Number(values.capacity),roomNumber=String(values.room_number||"").trim();
    if(!house||String(house.status||"active")!=="active")return json({ok:false,error:"Choose an active dormitory belonging to this school."},400);

    if(!roomNumber||!Number.isInteger(capacity)||capacity<1||capacity>1000)return json({ok:false,error:"Enter a room number and a positive whole-number bed capacity."},400);
    values.room_number=roomNumber;
    const duplicateRoom=await env.DB.prepare("SELECT id FROM boarding_rooms WHERE school_id=? AND house_id=? AND lower(trim(room_number))=lower(trim(?)) LIMIT 1").bind(schoolId,house.id,roomNumber).first();if(duplicateRoom)return json({ok:false,error:"That room number already exists in this dormitory."},409);
    const existingBeds=await env.DB.prepare("SELECT COUNT(*) AS total FROM boarding_allocations WHERE school_id=? AND house_id=? AND lower(trim(room_number))=lower(trim(?)) AND status='active' AND (end_date IS NULL OR end_date='')").bind(schoolId,house.id,roomNumber).first();if(capacity<Number(existingBeds?.total||0))return json({ok:false,error:"Room capacity cannot be lower than its existing active placements."},409);
    const totals=await env.DB.prepare("SELECT COALESCE(SUM(capacity),0) AS total FROM boarding_rooms WHERE school_id=? AND house_id=?").bind(schoolId,house.id).first();
    if(Number(totals?.total||0)+capacity>Number(house.capacity||0))return json({ok:false,error:"The total capacity of this dormitory's rooms cannot exceed the house capacity."},409);
  }
  if(name==="boarding-allocations"){
    const house=await env.DB.prepare("SELECT id,capacity,status FROM boarding_houses WHERE id=? AND school_id=?").bind(values.house_id,schoolId).first();
    if(!house||String(house.status||"active")!=="active")return json({ok:false,error:"Choose an active dormitory belonging to this school."},400);
    const room=await env.DB.prepare("SELECT id,room_number,capacity,status FROM boarding_rooms WHERE school_id=? AND house_id=? AND room_number=?").bind(schoolId,house.id,String(values.room_number||"").trim()).first();
    const bedNumber=Number(values.bed_number);
    if(!room||String(room.status||"active")!=="active")return json({ok:false,error:"Choose an active room configured under this dormitory."},400);
    if(!Number.isInteger(bedNumber)||bedNumber<1||bedNumber>Number(room.capacity||0))return json({ok:false,error:"Bed number must be between 1 and the room's configured capacity."},400);
    values.room_number=room.room_number;values.bed_number=String(bedNumber);
    const roomOccupied=await env.DB.prepare("SELECT COUNT(*) AS total FROM boarding_allocations WHERE school_id=? AND house_id=? AND room_number=? AND status='active' AND (end_date IS NULL OR end_date='')").bind(schoolId,house.id,room.room_number).first();
    if(Number(roomOccupied?.total||0)>=Number(room.capacity||0))return json({ok:false,error:"This room has reached its configured bed capacity."},409);
    const learner=await env.DB.prepare("SELECT id FROM learners WHERE id=? AND school_id=?").bind(values.learner_id,schoolId).first();
    if(!learner)return json({ok:false,error:"Choose a learner registered in this school."},400);
    const occupied=await env.DB.prepare("SELECT COUNT(*) AS total FROM boarding_allocations WHERE school_id=? AND house_id=? AND status='active' AND (end_date IS NULL OR end_date='')").bind(schoolId,house.id).first();
    if(Number(occupied?.total||0)>=Number(house.capacity||0))return json({ok:false,error:"This dormitory has reached its configured bed capacity."},409);
    const learnerPlacement=await env.DB.prepare("SELECT id FROM boarding_allocations WHERE school_id=? AND learner_id=? AND status='active' AND (end_date IS NULL OR end_date='') LIMIT 1").bind(schoolId,learner.id).first();
    if(learnerPlacement)return json({ok:false,error:"This learner already has an active boarding allocation. Vacate the current placement before creating another."},409);
    const occupiedBed=await env.DB.prepare("SELECT id FROM boarding_allocations WHERE school_id=? AND house_id=? AND lower(trim(COALESCE(room_number,'')))=lower(trim(?)) AND lower(trim(COALESCE(bed_number,'')))=lower(trim(?)) AND status='active' AND (end_date IS NULL OR end_date='') LIMIT 1").bind(schoolId,house.id,String(values.room_number||""),String(values.bed_number||"")).first();
    if(occupiedBed)return json({ok:false,error:"That room and bed are already occupied."},409);
  }
  if(name==="departments"){
    const eligible=await env.DB.prepare("SELECT school_level,stage_code FROM grade_levels WHERE school_id=? AND is_active=1").bind(schoolId).all();
    if(!(eligible.results||[]).some(g=>isDepartmentApplicableLevel(g.school_level,g.stage_code)))return json({ok:false,error:"Departments are available only when this school offers CBE Junior/Senior School or 8-4-4 Secondary."},403);
  }
  if(name==="grades"){const curriculumError=validateGradeCurriculum(values);if(curriculumError)return json({ok:false,error:curriculumError},400);const duplicate=await findDuplicateGrade(env.DB,schoolId,values);if(duplicate)return json({ok:false,error:"This class already exists in this curriculum. The system will not create another "+String(values.stage_name||values.stage_code)+". Edit or reactivate the existing class instead.",existing_grade_id:duplicate.id},409);}
  const calendarError=await validateAcademicCalendarDates(env.DB,name,schoolId,values);if(calendarError)return json({ok:false,error:calendarError},400);
  if(name.startsWith("competency-")||name==="rubric-criteria"){const competencyError=await validateCompetencyRecord(env.DB,name,schoolId,values,a.user);if(competencyError)return json({ok:false,error:competencyError},400)}
  if(name==="assessments"&&values.learning_area_id){const area=await env.DB.prepare("SELECT subject_type FROM learning_areas WHERE id=? AND school_id=?").bind(values.learning_area_id,schoolId).first();if(String(area?.subject_type||"").toLowerCase()==="co-curricular")return json({ok:false,error:"Co-curricular learning areas are not examinable and cannot have assessment papers or marks."},400)}
  if(name==="grading-schemes"&&String(values.level_key||"").startsWith("__LEVEL__")){const schoolLevel=String(values.level_key).slice(9),curriculum=String(values.curriculum||"").trim();const configured=await env.DB.prepare("SELECT 1 FROM grade_levels WHERE school_id=? AND curriculum=? AND school_level=? AND is_active=1 LIMIT 1").bind(schoolId,curriculum,schoolLevel).first();if(!configured)return json({ok:false,error:"This school level has no active grades in the selected curriculum."},400);values.level_key=null;values.stage_code="LEVEL:"+schoolLevel;}else if(name==="grading-schemes"&&values.level_key==="__ALL__"){const curriculum=String(values.curriculum||"").trim();const configured=await env.DB.prepare("SELECT 1 FROM grade_levels WHERE school_id=? AND curriculum=? AND is_active=1 LIMIT 1").bind(schoolId,curriculum).first();if(!configured)return json({ok:false,error:"This curriculum has no active grades configured for this school."},400);values.level_key=null;values.stage_code="ALL";}
  if(name==="learning-areas"&&!a.user.is_super_admin){
    const curriculum=String(values.curriculum||"").trim(),stage=String(values.stage_code||"").trim().toUpperCase(),areaName=String(values.name||"").trim(),code=String(values.code||"").trim().toUpperCase(),paths=learningAreaPathways(values.pathway);
    if(!curriculum||!stage||!areaName||!code)return json({ok:false,error:"Choose a configured curriculum and class, then enter the learning-area name and code."},400);
    if(areaName.length>160||code.length>24||!/^[A-Z0-9_-]+$/.test(code))return json({ok:false,error:"Enter a valid learning-area name and code (letters, numbers, hyphens or underscores)."},400);
    const grade=await env.DB.prepare("SELECT school_level,stage_code,curriculum FROM grade_levels WHERE school_id=? AND curriculum=? AND stage_code=? AND is_active=1").bind(schoolId,curriculum,stage).first();
    if(!grade)return json({ok:false,error:"Choose an active class configured for this school and curriculum."},403);
    const senior=/cbe|cbc|competency/i.test(curriculum)&&(/^G1[0-2]$/.test(stage)||/senior/i.test(String(grade.school_level||"")));
    if(paths.length&&(!senior||paths.some(p=>!["stem","social sciences","arts and sports science"].includes(p))))return json({ok:false,error:"Choose valid pathways only for CBE Senior School."},400);
    const duplicate=await env.DB.prepare("SELECT 1 AS found FROM learning_areas WHERE school_id=? AND curriculum=? AND stage_code=? AND upper(COALESCE(NULLIF(code,''),catalogue_code,''))=? LIMIT 1").bind(schoolId,curriculum,stage,code).first();
    if(duplicate)return json({ok:false,error:"That learning-area code already exists for this class."},409);
    values.name=areaName;values.code=code;values.pathway=paths.length?JSON.stringify(paths):null;values.is_active=1;values.is_mandatory=Number(values.is_mandatory)===1?1:0;values.subject_type=String(values.subject_type||"learning_area");values.school_customized=1;values.source_template="school_custom";
  }
  if(name==="learners"){
    for(const field of ["assessment_number","upi_number"]){
      const value=String(values[field]||"").trim();if(!value)continue;
      const duplicate=await env.DB.prepare("SELECT admission_number FROM learners WHERE school_id=? AND lower("+field+")=lower(?) LIMIT 1").bind(schoolId,value).first();
      if(duplicate)return json({ok:false,error:"That "+field.replace("_"," ")+" is already assigned to learner "+duplicate.admission_number+"."},409);
      values[field]=value;
    }
    const p=String(values.pathway||"").trim();
    if(p&&!["STEM","Social Sciences","Arts & Sports Science"].includes(p))return json({ok:false,error:"Choose a valid CBE Senior School pathway."},400);
  }
  if(name==="learners"&&values.profile_json){
    let profile;try{profile=typeof values.profile_json==="string"?JSON.parse(values.profile_json):values.profile_json}catch{return json({ok:false,error:"Learner profile details must be valid JSON."},400)}
    const photoCode=String(profile?.photoCode||"").trim();
    if(photoCode){
      const duplicate=await env.DB.prepare("SELECT admission_number FROM learners WHERE school_id=? AND lower(json_extract(profile_json,'$.photoCode'))=lower(?)").bind(schoolId,photoCode).first();
      if(duplicate)return json({ok:false,error:"That camera/passport photo code is already assigned to learner "+duplicate.admission_number+"."},409);
    }
  }
  if(name==="enrollments"&&values.grade_level_id&&values.learner_id){const [grade,learner,stream]=await Promise.all([env.DB.prepare("SELECT curriculum,school_level,stage_code FROM grade_levels WHERE id=? AND school_id=? AND is_active=1").bind(values.grade_level_id,schoolId).first(),env.DB.prepare("SELECT pathway FROM learners WHERE id=? AND school_id=?").bind(values.learner_id,schoolId).first(),values.stream_id?env.DB.prepare("SELECT pathway_mode,pathway,pathways_json,grade_level_id FROM streams WHERE id=? AND school_id=? AND status='active'").bind(values.stream_id,schoolId).first():null]);if(!grade||!learner)return json({ok:false,error:"Select a valid learner and active class."},400);if(values.stream_id&&(!stream||stream.grade_level_id!==values.grade_level_id))return json({ok:false,error:"Choose a stream belonging to the selected class."},400);const curriculum=String(grade.curriculum||"").toLowerCase(),cbe=curriculum.includes("cbe")||curriculum.includes("cbc")||curriculum.includes("competency"),senior=/senior|secondary/i.test(String(grade.school_level||""))||/^G1[0-2]$/.test(String(grade.stage_code||"")),usesPathways=senior&&cbe,schoolSettingRow=usesPathways?await env.DB.prepare("SELECT settings_json FROM school_settings WHERE school_id=?").bind(schoolId).first():null;let schoolPathSettings={};try{schoolPathSettings=JSON.parse(schoolSettingRow?.settings_json||"{}")}catch{}const streamPaths=canonicalPathwayList(stream?.pathways_json||stream?.pathway),assignedPath=schoolPathSettings.senior_school_pathway_mode==="pathway_based"?(streamPaths.includes(String(learner.pathway||""))?String(learner.pathway||""):streamPaths.length===1?streamPaths[0]:String(learner.pathway||"")):(stream?.pathway_mode==="pathway"?streamPaths.includes(String(learner.pathway||""))?String(learner.pathway||""):streamPaths[0]||String(learner.pathway||""):String(learner.pathway||""));if(usesPathways&&(!["STEM","Social Sciences","Arts & Sports Science"].includes(assignedPath)||(stream?.pathway_mode==="pathway"&&!streamPaths.includes(assignedPath))))return json({ok:false,error:"Choose a student pathway included in the selected stream’s configured pathways."},400);if(usesPathways&&stream?.pathway_mode==="pathway")await env.DB.prepare("UPDATE learners SET pathway=? WHERE id=? AND school_id=?").bind(assignedPath,values.learner_id,schoolId).run();if(!usesPathways&&learner.pathway)return json({ok:false,error:"Remove the Senior School pathway before enrolling this learner in Primary, Junior or a non-CBE class."},400);}
  if(["streams","classes","enrollments"].includes(name)&&values.grade_level_id){
    const grade=await env.DB.prepare("SELECT is_active FROM grade_levels WHERE id=? AND school_id=?").bind(values.grade_level_id,schoolId).first();
    if(!grade||Number(grade.is_active)!==1)return json({ok:false,error:"This grade is inactive or is not configured for the school. Activate it in Academic Setup first."},400);
  }
  if(name==="classes"&&values.stream_id&&values.grade_level_id){
    const stream=await env.DB.prepare("SELECT grade_level_id FROM streams WHERE id=? AND school_id=?").bind(values.stream_id,schoolId).first();
    if(!stream||stream.grade_level_id!==values.grade_level_id)return json({ok:false,error:"Choose a stream that belongs to the selected grade."},400);
  }
  if(name==="grading-schemes"&&values.level_key){const grade=await env.DB.prepare("SELECT curriculum FROM grade_levels WHERE id=? AND school_id=? AND is_active=1").bind(values.level_key,schoolId).first();if(!grade)return json({ok:false,error:"Select an active grade or level belonging to this school."},400);if(values.curriculum&&values.curriculum!==grade.curriculum)return json({ok:false,error:"The grading curriculum must match the selected grade or level."},400);values.curriculum=grade.curriculum;values.stage_code=values.stage_code||values.level_key;}
   if(name==="streams"){const grade=await env.DB.prepare("SELECT curriculum,stage_code,stage_name,school_level FROM grade_levels WHERE id=? AND school_id=? AND is_active=1").bind(values.grade_level_id,schoolId).first();const senior=isCbeSeniorGrade(grade),schoolMode=await getSeniorPathwayMode(env.DB,schoolId),mode=senior&&schoolMode==="pathway_based"?"pathway":"mixed",paths=canonicalPathwayList(values.pathways_json||values.pathway);if(mode==="pathway"&&!paths.length)return json({ok:false,error:"Select at least one pathway for this CBE Senior School stream."},400);values.pathway_mode=mode;values.pathways_json=senior&&mode==="pathway"?JSON.stringify(paths):null;values.pathway=senior&&mode==="pathway"&&paths.length===1?paths[0]:null;}
   if(name==="streams"&&values.grade_level_id&&values.name){const duplicate=await env.DB.prepare("SELECT id FROM streams WHERE school_id=? AND grade_level_id=? AND lower(name)=lower(?) LIMIT 1").bind(schoolId,values.grade_level_id,values.name).first();if(duplicate)return json({ok:false,error:"A stream with this name already exists under the selected grade. Edit the existing stream instead.",existing_stream_id:duplicate.id},409)}
   const gradeError=await validateConfiguredGrade(env.DB,name,schoolId,values);if(gradeError)return json({ok:false,error:gradeError},403);
  if(name==="announcements")values.created_by=a.user.id;
  if(name==="attendance-sessions")values.taken_by=a.user.id;
  if(name==="attendance-records")values.marked_by=a.user.id;
  if(name==="finance-transactions")values.recorded_by=a.user.id;
  if(name==="fee-adjustments")values.adjusted_by=a.user.id;
  if(name==="promotion-policies")values.updated_by=a.user.id;
  if(name==="assessments")values.created_by=a.user.id;
  if(name==="assessment-results")values.entered_by=a.user.id;
  if(name==="learner-learning-areas"){
    const enrollment=await env.DB.prepare("SELECT grade_level_id FROM learner_enrollments WHERE id=? AND school_id=? AND status='active'").bind(values.enrollment_id,schoolId).first();
    if(!enrollment)return json({ok:false,error:"Select an active learner enrollment."},400);
    const grade=await env.DB.prepare("SELECT curriculum,school_level,stage_code FROM grade_levels WHERE id=? AND school_id=? AND is_active=1").bind(enrollment.grade_level_id,schoolId).first();
    const area=await env.DB.prepare("SELECT curriculum,stage_code,is_mandatory,is_active FROM learning_areas WHERE id=? AND school_id=?").bind(values.learning_area_id,schoolId).first();
    if(!grade||!area||Number(area.is_active)!==1||area.curriculum!==grade.curriculum||area.stage_code!==grade.stage_code)return json({ok:false,error:"Choose an enabled learning area assigned to this learner's class."},400);
    if(/primary|pre-primary|junior/i.test(String(grade.school_level||""))||/^(PP[12]|G[1-9]|STD[1-8])$/i.test(String(grade.stage_code||"")))return json({ok:false,error:"All learning areas enabled by the school are compulsory for every learner in Primary and Junior School; individual elective selection is not available."},403);
    if(Number(area.is_mandatory)===1)return json({ok:false,error:"This learning area is compulsory and is assigned automatically."},403);
  }
  const refError=await validateRefs(env.DB,cfg,values,schoolId);if(refError)return json({ok:false,error:refError},400);
  if(name==="assessment-results"){const eligibility=await validateAssessmentLearner(env.DB,schoolId,values.assessment_id,values.learner_id);if(eligibility.error)return json({ok:false,error:eligibility.error},400);const score=values.score===undefined||values.score===null||values.score===""?null:Number(values.score),flag=String(values.grade||"").toUpperCase();if(score!==null&&(!Number.isFinite(score)||!Number.isInteger(score)||score<0||score>Number(eligibility.assessment.max_score||100)))return json({ok:false,error:"The mark must be between zero and the examination maximum."},400);if(score===null&&!["X","Y"].includes(flag))return json({ok:false,error:"Enter a mark or choose X (Absent) or Y (Yet to be assessed)."},400);values.score=score;values.grade=score===null?flag:null;values.status="submitted";values.entered_by=a.user.id;}const pathwayError=await validateLearningAreaClassAndPathway(env.DB,name,schoolId,values);if(pathwayError)return json({ok:false,error:pathwayError},400);
  if(name==="assessment-results"){
    const assessment=await env.DB.prepare("SELECT academic_year_id,grade_level_id,stream_id,pathway,max_score,mark_submission_deadline FROM assessments WHERE id=? AND school_id=?").bind(values.assessment_id,schoolId).first();
    if(!assessment)return json({ok:false,error:"Assessment not found in this school."},400);
    const roleKeys=(a.user.role_keys||[a.user.role_key]).map(k=>String(k||"").toLowerCase()),deadlinePassed=assessment.mark_submission_deadline&&Date.now()>Date.parse(String(assessment.mark_submission_deadline).slice(0,10)+"T23:59:59+03:00"),canOverride=!!a.user.is_super_admin||roleKeys.some(k=>["admin","school_admin","school_administrator","school_owner","principal","headteacher","deputy_headteacher","deputy_principal","director_of_studies","deputy_director_of_studies"].includes(k));
    if(deadlinePassed&&!canOverride)return json({ok:false,error:"The mark submission deadline has passed. Contact the School Administrator for an authorised override."},403);
    if(deadlinePassed&&canOverride)await audit(env.DB,a.user,schoolId,"assessment.deadline.override","assessment",values.assessment_id);
    if(values.score!==undefined&&values.score!==null&&(Number(values.score)<0||Number(values.score)>Number(assessment.max_score)))return json({ok:false,error:"Score must be between zero and the assessment maximum."},400);
    const enrolled=await env.DB.prepare("SELECT 1 FROM learner_enrollments le JOIN learners l ON l.id=le.learner_id AND l.school_id=le.school_id WHERE le.learner_id=? AND le.school_id=? AND le.academic_year_id=? AND le.grade_level_id=? AND (? IS NULL OR le.stream_id=?) AND le.status='active' AND (? IS NULL OR l.pathway=?)").bind(values.learner_id,schoolId,assessment.academic_year_id,assessment.grade_level_id,assessment.stream_id||null,assessment.stream_id||null,assessment.pathway||null,assessment.pathway||null).first();
    if(!enrolled)return json({ok:false,error:"The learner is not actively enrolled in the assessment class or pathway."},400);
  }

  if(name==="assessments"){
    if(values.start_time&&values.end_time&&values.end_time<=values.start_time)return json({ok:false,error:"Assessment end time must be later than its start time."},400);
    if(values.assessment_date&&values.mark_submission_deadline&&Date.parse(values.mark_submission_deadline+"T23:59:59+03:00")<Date.parse(values.assessment_date+"T00:00:00+03:00"))return json({ok:false,error:"Marks submission deadline cannot be before the assessment date."},400);
    if(values.mark_submission_deadline&&!/^\d{4}-\d{2}-\d{2}$/.test(values.mark_submission_deadline))return json({ok:false,error:"Enter a valid marks submission deadline."},400);
    if(!Number.isFinite(Number(values.max_score??100))||Number(values.max_score??100)<=0)return json({ok:false,error:"Assessment maximum score must be greater than zero."},400);
    if(values.weight!==undefined&&(!Number.isFinite(Number(values.weight))||Number(values.weight)<0))return json({ok:false,error:"Assessment weight cannot be negative."},400);
    if(values.stream_id){const stream=await env.DB.prepare("SELECT grade_level_id FROM streams WHERE id=? AND school_id=?").bind(values.stream_id,schoolId).first();if(!stream||stream.grade_level_id!==values.grade_level_id)return json({ok:false,error:"The selected stream must belong to the selected grade."},400);}
  }
  if(name==="learner-fee-accounts"){
    const fee=await env.DB.prepare("SELECT amount,grade_level_id,is_active FROM fee_structures WHERE id=? AND school_id=?").bind(values.fee_structure_id,schoolId).first();
    if(!fee||Number(fee.is_active)===0)return json({ok:false,error:"Select an active fee structure from this school."},400);
    if(values.academic_year_id){const enrollment=await env.DB.prepare("SELECT grade_level_id FROM learner_enrollments WHERE learner_id=? AND school_id=? AND academic_year_id=? AND status='active'").bind(values.learner_id,schoolId,values.academic_year_id).first();if(!enrollment)return json({ok:false,error:"The learner must be actively enrolled in the selected academic year before fees are assigned."},400);if(fee.grade_level_id&&fee.grade_level_id!==enrollment.grade_level_id)return json({ok:false,error:"This fee structure is not assigned to the learner's grade."},400);}
    values.amount_due=Number(fee.amount);values.amount_paid=0;values.balance=Number(fee.amount);values.status="open";
  }
  if(name==="finance-transactions"&&(!Number.isFinite(Number(values.amount))||Number(values.amount)<=0))return json({ok:false,error:"Transaction amount must be greater than zero."},400);

  if(name==="timetable"){const issue=await validateTimetableEntry(env.DB,schoolId,values);if(issue)return json({ok:false,error:issue},400);}
  if(name==="attendance-sessions"&&values.stream_id){const stream=await env.DB.prepare("SELECT grade_level_id FROM streams WHERE id=? AND school_id=?").bind(values.stream_id,schoolId).first();if(!stream||stream.grade_level_id!==values.grade_level_id)return json({ok:false,error:"The selected stream must belong to the selected grade."},400);}
  if(name==="attendance-records"){const pair=await env.DB.prepare("SELECT s.grade_level_id,s.stream_id,e.grade_level_id AS enrolled_grade,e.stream_id AS enrolled_stream,e.status FROM attendance_sessions s JOIN learner_enrollments e ON e.learner_id=? AND e.school_id=s.school_id AND e.academic_year_id=s.academic_year_id WHERE s.id=? AND s.school_id=?").bind(values.learner_id,values.session_id,schoolId).first();if(!pair||pair.status!=="active"||pair.grade_level_id!==pair.enrolled_grade||(pair.stream_id&&pair.stream_id!==pair.enrolled_stream))return json({ok:false,error:"This learner is not actively enrolled in the selected attendance class."},400);}
  if(name==="classes"&&!body.__skipDuplicateCheck){const duplicate=await env.DB.prepare("SELECT id FROM classes WHERE school_id=? AND academic_year_id=? AND grade_level_id=? AND stream_id=? AND status<>'archived' LIMIT 1").bind(schoolId,values.academic_year_id,values.grade_level_id,values.stream_id).first();if(duplicate)return json({ok:false,error:"This class already exists. Edit the existing class instead of creating a duplicate.",existing_class_id:duplicate.id},409)}
   if(name==="classes"){const stream=await env.DB.prepare("SELECT grade_level_id FROM streams WHERE id=? AND school_id=?").bind(values.stream_id,schoolId).first();if(!stream||stream.grade_level_id!==values.grade_level_id)return json({ok:false,error:"The selected stream must belong to the selected grade."},400);if(values.class_teacher_staff_id){const teacher=await env.DB.prepare("SELECT 1 FROM staff_profiles WHERE id=? AND school_id=? AND employment_status='active'").bind(values.class_teacher_staff_id,schoolId).first();if(!teacher)return json({ok:false,error:"Select an active staff member as class teacher."},400);}}
  if(name==="classes"){const stream=await env.DB.prepare("SELECT grade_level_id FROM streams WHERE id=? AND school_id=?").bind(values.stream_id,schoolId).first();if(!stream||stream.grade_level_id!==values.grade_level_id)return json({ok:false,error:"The selected stream must belong to the selected grade."},400);if(values.class_teacher_staff_id){const teacher=await env.DB.prepare("SELECT 1 FROM staff_profiles WHERE id=? AND school_id=? AND employment_status='active'").bind(values.class_teacher_staff_id,schoolId).first();if(!teacher)return json({ok:false,error:"Select an active staff member as class teacher."},400);}}
  if(name==="payments"){if(values.status&&!["pending","confirmed","failed"].includes(values.status))return json({ok:false,error:"New payment status must be Pending, Confirmed or Failed. Reversals require a separate audited workflow."},400);values.recorded_by=a.user.id;values.currency=values.currency||"KES";}
  if(name==="invoices"){
    if(!String(values.invoice_number||"").trim()){const today=new Date().toISOString().slice(0,10).replace(/-/g,"");values.invoice_number="NAV-"+today+"-"+crypto.randomUUID().replace(/-/g,"").slice(0,6).toUpperCase();}
    const subtotal=Number(values.subtotal??0),discount=Number(values.discount??0),tax=Number(values.tax??0),total=Number(values.total??0);
    if(![subtotal,discount,tax,total].every(Number.isFinite)||subtotal<0||discount<0||tax<0||total<0||discount>subtotal||Math.abs(total-(subtotal-discount+tax))>0.01)return json({ok:false,error:"Invoice total must equal subtotal minus discount plus tax."},400);
    if(values.status&&!["draft","issued"].includes(values.status))return json({ok:false,error:"New invoices must be Draft or Issued. Settlement status is calculated from confirmed payments."},400);
    values.amount_paid=0;values.currency=values.currency||"KES";
  }
  if(name==="grade-boundaries"){const issue=await validateGradeBoundary(env.DB,schoolId,values);if(issue)return json({ok:false,error:issue},400)}
  const teacherError=await validateTeacherWrite(env.DB,a.user,name,values);if(teacherError)return json({ok:false,error:teacherError},403);
  if(name==="learner-learning-areas"){values.selection_type="elective";values.selected_by=a.user.id;}
  if(name==="teacher-allocations"){const duplicate=await env.DB.prepare("SELECT id FROM teacher_allocations WHERE school_id=? AND staff_id=? AND academic_year_id=? AND grade_level_id=? AND learning_area_id=? AND term_id IS ? AND stream_id IS ? AND lower(trim(COALESCE(pathway,'')))=lower(trim(COALESCE(?,''))) ORDER BY created_at,id LIMIT 1").bind(schoolId,values.staff_id,values.academic_year_id,values.grade_level_id,values.learning_area_id,values.term_id||null,values.stream_id||null,values.pathway||null).first();if(duplicate){const existing=await env.DB.prepare("SELECT * FROM teacher_allocations WHERE id=? AND school_id=?").bind(duplicate.id,schoolId).first();return json({ok:true,record:existing,duplicate:true,message:"This teacher is already allocated to the same class, stream, learning area, term and pathway. The existing allocation was kept."},200)}}
  const recordId=id();
  if(name==="staff"&&!String(values.staff_number||"").trim())values.staff_number=await generateStaffNumber(env.DB,schoolId);
  if(name==="staff"&&String(values.staff_number||"").trim()){values.staff_number=String(values.staff_number).trim();const duplicate=await env.DB.prepare("SELECT id FROM staff_profiles WHERE school_id=? AND lower(trim(staff_number))=lower(trim(?)) LIMIT 1").bind(schoolId,values.staff_number).first();if(duplicate)return json({ok:false,error:"That staff number is already assigned in this school."},409);}
  if(name==="learner-learning-areas"){
    const enrol=await env.DB.prepare("SELECT le.id,le.learner_id,le.grade_level_id,le.stream_id,l.pathway,gl.stage_code,st.pathway_mode,st.pathway AS stream_pathway FROM learner_enrollments le JOIN learners l ON l.id=le.learner_id AND l.school_id=le.school_id JOIN grade_levels gl ON gl.id=le.grade_level_id AND gl.school_id=le.school_id LEFT JOIN streams st ON st.id=le.stream_id AND st.school_id=le.school_id WHERE le.id=? AND le.school_id=? AND le.learner_id=? AND le.status='active'").bind(values.enrollment_id,schoolId,values.learner_id).first();
    if(!enrol)return json({ok:false,error:"Select an active enrollment for this learner."},400);
    const area=await env.DB.prepare("SELECT id,is_mandatory,is_active,stage_code,pathway FROM learning_areas WHERE id=? AND school_id=?").bind(values.learning_area_id,schoolId).first();
    if(!area||Number(area.is_active)!==1||String(area.stage_code||"")!==String(enrol.stage_code||""))return json({ok:false,error:"This learning area is not active for the learner's current grade."},400);
    if(Number(area.is_mandatory)===1)return json({ok:false,error:"Mandatory learning areas are assigned automatically during enrollment."},400);
    if(/^G1[0-2]$/.test(String(enrol.stage_code||""))){
      const effectivePathway=enrol.pathway_mode==="pathway"?enrol.stream_pathway:enrol.pathway;if(!effectivePathway)return json({ok:false,error:"Set the learner's Senior School pathway or configure the stream pathway before assigning elective learning areas."},400);
      const assigned=await env.DB.prepare("SELECT la.pathway FROM learner_learning_areas lla JOIN learning_areas la ON la.id=lla.learning_area_id AND la.school_id=lla.school_id WHERE lla.school_id=? AND lla.enrollment_id=? AND lla.selection_type='elective' AND lla.status='active'").bind(schoolId,enrol.id).all();
      const learnerPath=normalizePathway(effectivePathway),chosen=(assigned.results||[]).filter(x=>{const paths=learningAreaPathways(x.pathway);return !paths.length||paths.includes(learnerPath)}).length;
      const other=(assigned.results||[]).filter(x=>{const paths=learningAreaPathways(x.pathway);return paths.length&&!paths.includes(learnerPath)}).length;
      const total=(assigned.results||[]).length;
      if(total>=3)return json({ok:false,error:"Senior School learners may select only three elective learning areas."},400);
      const areaPaths=learningAreaPathways(area.pathway),fitsLearnerPath=!areaPaths.length||areaPaths.includes(learnerPath);
      if(!fitsLearnerPath&&chosen<2)return json({ok:false,error:"Assign at least two electives from the learner's chosen pathway before selecting one from another pathway."},400);
      if(!fitsLearnerPath&&other>=1)return json({ok:false,error:"Only one elective may be selected from outside the learner's chosen pathway."},400);
    }
  }
  try{
    if(name==="settings"){
      await env.DB.prepare("INSERT INTO platform_settings (setting_key,setting_value,updated_by) VALUES (?,?,?) ON CONFLICT(setting_key) DO UPDATE SET setting_value=excluded.setting_value,updated_by=excluded.updated_by,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')")
        .bind(body.setting_key,String(body.setting_value??""),a.user.id).run();
      await audit(env.DB,a.user,null,"platform.setting.updated","platform_setting",body.setting_key);
      return json({ok:true,id:body.setting_key,record:{setting_key:body.setting_key,setting_value:String(body.setting_value??"")} },201);
    }
    if(name==="fee-adjustments"){
      const account=await env.DB.prepare("SELECT id,amount_due,amount_paid FROM learner_fee_accounts WHERE id=? AND school_id=?").bind(values.learner_fee_account_id,schoolId).first();
      const amount=Number(values.amount);
      if(!account||!Number.isFinite(amount)||amount<=0)return json({ok:false,error:"Select a valid fee account and positive adjustment amount."},400);
      if(!["charge","discount","waiver","correction"].includes(values.adjustment_type))return json({ok:false,error:"Choose a valid fee adjustment type."},400);
      const delta=["discount","waiver"].includes(values.adjustment_type)?-amount:amount;
      const nextDue=Number(account.amount_due||0)+delta,nextBalance=nextDue-Number(account.amount_paid||0);
      if(nextDue<0||nextBalance<0)return json({ok:false,error:"This adjustment cannot reduce the fee below the amount already paid."},400);
      const adjustmentId=id();
      await env.DB.batch([
        env.DB.prepare("INSERT INTO fee_adjustments(id,school_id,learner_fee_account_id,adjustment_type,amount,reason,adjusted_by) VALUES(?,?,?,?,?,?,?)").bind(adjustmentId,schoolId,account.id,values.adjustment_type,amount,values.reason,values.adjusted_by),
        env.DB.prepare("UPDATE learner_fee_accounts SET amount_due=?,balance=?,adjustment_total=COALESCE(adjustment_total,0)+?,adjustment_note=?,last_adjusted_by=?,status=CASE WHEN ?>0 THEN 'open' WHEN ?>0 THEN 'part_paid' ELSE 'paid' END,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=? AND school_id=?").bind(nextDue,nextBalance,delta,values.reason,values.adjusted_by,nextBalance,nextBalance,account.id,schoolId)
      ]);
      const record=await env.DB.prepare("SELECT * FROM fee_adjustments WHERE id=? AND school_id=?").bind(adjustmentId,schoolId).first();
      await audit(env.DB,a.user,schoolId,"fee.adjusted","learner_fee_account",account.id);
      return json({ok:true,record,updatedBalance:nextBalance},201);
    }
    if(name==="streams"){
      const archived=await env.DB.prepare("SELECT id FROM streams WHERE school_id=? AND grade_level_id=? AND lower(trim(name))=lower(trim(?)) AND status='archived' LIMIT 1").bind(schoolId,values.grade_level_id,values.name).first();
      if(archived){
        await env.DB.prepare("UPDATE streams SET status='active',capacity=?,classroom=?,pathway_mode=?,pathway=?,pathways_json=? WHERE id=? AND school_id=?").bind(values.capacity??null,values.classroom??null,values.pathway_mode||"mixed",values.pathway||null,values.pathways_json||null,archived.id,schoolId).run();
        const record=await env.DB.prepare("SELECT * FROM streams WHERE id=? AND school_id=?").bind(archived.id,schoolId).first();
        await audit(env.DB,a.user,schoolId,"record.reactivated","streams",archived.id);
        return json({ok:true,record,message:"The archived stream was reactivated. Its existing learner enrolments and history remain linked."},200);
      }
    }
    const columns=["id",...(cfg.scope?["school_id"]:[]),...Object.keys(values).filter(k=>k!=="school_id")];
    const vals=[recordId,...(cfg.scope?[schoolId]:[]),...Object.entries(values).filter(([k])=>k!=="school_id").map(([,v])=>v)];
    const sql="INSERT INTO "+cfg.table+" ("+columns.join(",")+") VALUES ("+columns.map(()=>"?").join(",")+")"+(name==="attendance-records"?" ON CONFLICT(session_id,learner_id) DO UPDATE SET attendance_status=excluded.attendance_status,notes=excluded.notes,marked_by=excluded.marked_by":name==="assessment-results"?" ON CONFLICT(assessment_id,learner_id) DO UPDATE SET score=excluded.score,grade=excluded.grade,feedback=excluded.feedback,status=excluded.status,entered_by=excluded.entered_by,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')":"");
    if(name==="payments"){
      const invoiceId=values.invoice_id||null;
      if(invoiceId){
        const invoice=await env.DB.prepare("SELECT id,total,amount_paid FROM invoices WHERE id=? AND school_id=?").bind(invoiceId,schoolId).first();
        if(!invoice)return json({ok:false,error:"The invoice does not belong to this school."},400);
        if(values.status==="confirmed"){
          const nextPaid=Number(invoice.amount_paid||0)+Number(values.amount||0),total=Number(invoice.total||0);
          if(nextPaid>total+0.01)return json({ok:false,error:"This payment would exceed the invoice balance."},400);
          const nextStatus=nextPaid>=total-0.01?"paid":"part_paid";
          await env.DB.batch([
            env.DB.prepare(sql).bind(...vals),
            env.DB.prepare("UPDATE invoices SET amount_paid=?,status=? WHERE id=? AND school_id=?").bind(nextPaid,nextStatus,invoiceId,schoolId)
          ]);
        }else await env.DB.prepare(sql).bind(...vals).run();
      }else await env.DB.prepare(sql).bind(...vals).run();
    }else await env.DB.prepare(sql).bind(...vals).run();
    if(name==="streams")await syncSeniorStreamPathway(env.DB,schoolId,recordId,{preferGrade10:true});
    if(name==="enrollments"){
      await syncCompulsoryLearningAreas(env.DB,schoolId,recordId);
    }
    if(name==="learning-areas"){
      if(!a.user.is_super_admin)await env.DB.prepare("UPDATE learning_areas SET school_customized=1,source_template='school_custom' WHERE id=? AND school_id=?").bind(recordId,schoolId).run();
      const area=await env.DB.prepare("SELECT is_active FROM learning_areas WHERE id=? AND school_id=?").bind(recordId,schoolId).first();
      if(Number(area?.is_active)===1)await syncCompulsoryLearningAreas(env.DB,schoolId);
    }
    const record=await env.DB.prepare("SELECT * FROM "+cfg.table+" WHERE id=?").bind(recordId).first();
    await audit(env.DB,a.user,schoolId,"record.created",name,recordId);
    return json({ok:true,record},201);
  }catch(error){
    console.error("NAVSTAR data create",name,error);
    const msg=String(error?.message||"");
    return json({ok:false,error:/UNIQUE constraint/i.test(msg)?"A record with these details already exists.":/FOREIGN KEY constraint/i.test(msg)?"A linked record is missing or belongs to another school.":"The record could not be saved. Check required fields and try again."},/UNIQUE constraint/i.test(msg)?409:400);
  }
}
async function linkedRecordCounts(db,targetTable,recordId,schoolId,excludeTables=[]){
  const catalog=await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all();
  const hits=[],excluded=new Set([targetTable,...excludeTables]);
  for(const item of catalog.results||[]){
    const table=String(item.name||"");if(!table||excluded.has(table))continue;
    const quotedTable='"'+table.replace(/"/g,'""')+'"';
    let info=[],foreignKeys=[];
    try{info=(await db.prepare("PRAGMA table_info("+quotedTable+")").all()).results||[];foreignKeys=(await db.prepare("PRAGMA foreign_key_list("+quotedTable+")").all()).results||[]}catch{continue}
    const columns=new Set(info.map(x=>String(x.name)));
    const candidates=new Set(foreignKeys.filter(x=>String(x.table)===targetTable).map(x=>String(x.from)));
    const conventional=targetTable==="streams"?"stream_id":"grade_level_id";
    if(columns.has(conventional))candidates.add(conventional);
    for(const column of candidates){
      if(!columns.has(column))continue;
      const hasSchool=columns.has("school_id"),quotedColumn='"'+column.replace(/"/g,'""')+'"';
      const sql="SELECT COUNT(*) AS total FROM "+quotedTable+" WHERE "+quotedColumn+"=?"+(hasSchool?" AND school_id=?":"");
      const result=await db.prepare(sql).bind(...(hasSchool?[recordId,schoolId]:[recordId])).first();
      const count=Number(result?.total||0);if(count>0)hits.push({table,column,count});
    }
  }
  return hits;
}
const linkedSummary=hits=>hits.slice(0,8).map(x=>x.table.replace(/_/g," ")+" ("+x.count+")").join(", ");
export async function onRequestDelete({request,env}){
  const a=await auth(request,env);if(a.error)return a.error;
  const parts=new URL(request.url).pathname.split("/"),name=parts[parts.length-2],recordId=decodeURIComponent(parts[parts.length-1]||""),cfg=resources[name];
  if(!cfg||!recordId)return json({ok:false,error:"Unknown resource or record."},404);
  const boardingAccess=enforceBoardingFeature(a.user,name);if(boardingAccess)return boardingAccess;
  if(name==="departments")await ensureDepartments(env.DB);
  if(!["years","terms","school-events","grading-schemes","streams","departments","grades","learning-areas","learners","attendance-sessions"].includes(name))return json({ok:false,error:"Deletion is not enabled for this resource."},405);
  if(!allowed(a.user,name==="attendance-sessions"?"attendance.manage":permissionFor(name,true)))return json({ok:false,error:"Your role does not have permission to delete this record."},403);
  const requested=new URL(request.url).searchParams.get("schoolId")||"";
  const schoolId=cfg.scope?(a.user.is_super_admin?requested:a.user.school_id):"";
  if(cfg.scope&&!schoolId)return json({ok:false,error:"School workspace is required."},400);
  if(cfg.scope&&!a.user.is_super_admin&&requested&&requested!==a.user.school_id)return json({ok:false,error:"You cannot delete records in another school."},403);
  try{
    if(name==="learners"){
      const learner=await env.DB.prepare("SELECT id,first_name,last_name,status FROM learners WHERE id=? AND school_id=?").bind(recordId,schoolId).first();
      if(!learner)return json({ok:false,error:"Learner not found in this school."},404);
      await audit(env.DB,a.user,schoolId,"learner.permanently_deleted","learners",recordId);
      try{
        await env.DB.prepare("DELETE FROM learners WHERE id=? AND school_id=?").bind(recordId,schoolId).run();
        const remains=await env.DB.prepare("SELECT id FROM learners WHERE id=? AND school_id=?").bind(recordId,schoolId).first();
        if(remains)throw new Error("Learner still exists after deletion.");
      }catch(deleteError){
        if(/FOREIGN KEY constraint/i.test(String(deleteError?.message||"")))return json({ok:false,error:"This learner has linked records that prevent permanent deletion. Remove or reassign those linked records first, or archive the learner to preserve history."},409);
        throw deleteError;
      }
      return json({ok:true,message:"Learner permanently deleted. Linked records configured to cascade have also been removed."});
    }
    if(name==="learning-areas"){
      const area=await env.DB.prepare("SELECT id,name,stage_code,curriculum,is_mandatory,school_customized,source_template FROM learning_areas WHERE id=? AND school_id=?").bind(recordId,schoolId).first();
      if(!area)return json({ok:false,error:"Learning area not found in this school."},404);
      if(!a.user.is_super_admin){
        const grade=await env.DB.prepare("SELECT school_level,stage_code FROM grade_levels WHERE school_id=? AND curriculum=? AND stage_code=? AND is_active=1").bind(schoolId,area.curriculum,area.stage_code).first();
        const level=String(grade?.school_level||"").toLowerCase(),stage=String(area.stage_code||"").toUpperCase(),primary=!!grade&&(/pre-primary|primary/.test(level)&&!/junior/.test(level)||/^PP[12]$/.test(stage)||/^G[1-6]$/.test(stage)||/^STD[1-8]$/.test(stage)),schoolCustom=Number(area.school_customized)===1||String(area.source_template||"")==="school_custom";
        if(!primary&&!schoolCustom)return json({ok:false,error:"School Admins can delete only school-created learning areas. Central catalogue areas can be deactivated instead."},403);
      }
      const linked=await env.DB.prepare("SELECT COUNT(*) AS total FROM learner_learning_areas WHERE school_id=? AND learning_area_id=?").bind(schoolId,recordId).first();
      if(Number(linked?.total||0)>0)return json({ok:false,error:"This learning area is already attached to learner records. Deactivate it instead to preserve historical records."},409);
      await env.DB.prepare("DELETE FROM learning_areas WHERE id=? AND school_id=?").bind(recordId,schoolId).run();
      const verify=await env.DB.prepare("SELECT id FROM learning_areas WHERE id=? AND school_id=?").bind(recordId,schoolId).first();
      if(verify)throw new Error("Learning area still exists after deletion.");
      await audit(env.DB,a.user,schoolId,"record.deleted","learning-areas",recordId);
      return json({ok:true,message:"School learning area deleted. The central Navstar catalogue was not changed."});
    }
    if(name==="grades"){
      const grade=await env.DB.prepare("SELECT id,stage_name FROM grade_levels WHERE id=? AND school_id=?").bind(recordId,schoolId).first();
      if(!grade)return json({ok:false,error:"Class not found in this school."},404);
      const linked=await linkedRecordCounts(env.DB,"grade_levels",recordId,schoolId,["streams"]);
      if(linked.length)return json({ok:false,error:"Class cannot be permanently deleted yet. Transfer or clear its linked records first: "+linkedSummary(linked)+". No records have been deleted."},409);
      const streams=await env.DB.prepare("SELECT id,name FROM streams WHERE school_id=? AND grade_level_id=?").bind(schoolId,recordId).all();
      for(const stream of streams.results||[]){
        const refs=await linkedRecordCounts(env.DB,"streams",stream.id,schoolId);
        if(refs.length)return json({ok:false,error:"Class cannot be permanently deleted because stream "+stream.name+" still has linked records: "+linkedSummary(refs)+". Transfer or clear those records first. No records have been deleted."},409);
      }
      const statements=(streams.results||[]).map(stream=>env.DB.prepare("DELETE FROM streams WHERE id=? AND school_id=?").bind(stream.id,schoolId));
      statements.push(env.DB.prepare("DELETE FROM grade_levels WHERE id=? AND school_id=?").bind(recordId,schoolId));
      await env.DB.batch(statements);
      const remains=await env.DB.prepare("SELECT id FROM grade_levels WHERE id=? AND school_id=?").bind(recordId,schoolId).first();
      if(remains)throw new Error("Class still exists after permanent deletion.");
      await audit(env.DB,a.user,schoolId,"class.permanently_deleted","grades",recordId);
      return json({ok:true,deleted:true,message:"Class "+grade.stage_name+" and its empty streams were permanently deleted. No linked learner or academic records were removed."});
    }
    if(name==="streams"){
      const stream=await env.DB.prepare("SELECT id,name FROM streams WHERE id=? AND school_id=?").bind(recordId,schoolId).first();
      if(!stream)return json({ok:false,error:"Stream not found in this school."},404);
      const linked=await linkedRecordCounts(env.DB,"streams",recordId,schoolId);
      if(linked.length)return json({ok:false,error:"Stream cannot be permanently deleted yet. Transfer or clear its linked records first: "+linkedSummary(linked)+". No records have been deleted."},409);
      await env.DB.prepare("DELETE FROM streams WHERE id=? AND school_id=?").bind(recordId,schoolId).run();
      const remains=await env.DB.prepare("SELECT id FROM streams WHERE id=? AND school_id=?").bind(recordId,schoolId).first();
      if(remains)throw new Error("Stream still exists after permanent deletion.");
      await audit(env.DB,a.user,schoolId,"stream.permanently_deleted","streams",recordId);
      return json({ok:true,deleted:true,message:"Stream "+stream.name+" was permanently deleted. No linked records were removed."});
    }
    if(name==="grading-schemes"){
      const scheme=await env.DB.prepare("SELECT id,name FROM grading_schemes WHERE id=? AND school_id=?").bind(recordId,schoolId).first();
      if(!scheme)return json({ok:false,error:"Grading scheme not found in this school."},404);
      await env.DB.prepare("UPDATE grading_schemes SET is_active=0 WHERE id=? AND school_id=?").bind(recordId,schoolId).run();
      await audit(env.DB,a.user,schoolId,"record.archived",name,recordId);
      return json({ok:true,message:"Grading scheme archived (deactivated). Its boundaries and historical report-card data have been preserved, and it will not be offered for new results."});
    }
    const current=await env.DB.prepare("SELECT id FROM "+cfg.table+" WHERE id=? AND school_id=?").bind(recordId,schoolId).first();
    if(!current)return json({ok:false,error:"Record not found in this school."},404);
    await env.DB.prepare("DELETE FROM "+cfg.table+" WHERE id=? AND school_id=?").bind(recordId,schoolId).run();
    await audit(env.DB,a.user,schoolId,"record.deleted",name,recordId);
    return json({ok:true,message:name==="years"?"Academic year deleted.":name==="terms"?"Term deleted.":"School event deleted."});
  }catch(error){
    console.error("NAVSTAR record delete",name,error);
    return json({ok:false,error:name==="streams"?"This stream is already linked to learners, classes, timetable or other school records. Reassign those records first, then delete the stream.":"This record is still linked to other school records and cannot be deleted safely."},409);
  }
}
export async function onRequestPatch({request,env}){
  const a=await auth(request,env);if(a.error)return a.error;
  const parts=new URL(request.url).pathname.split("/"),name=parts[parts.length-2],recordId=decodeURIComponent(parts[parts.length-1]||""),cfg=resources[name];
  if(!cfg||!recordId)return json({ok:false,error:"Unknown resource or record."},404);
  const boardingAccess=enforceBoardingFeature(a.user,name);if(boardingAccess)return boardingAccess;
  if(name==="departments")await ensureDepartments(env.DB);
  if(name==="learners")await ensureLearnerIdentifierColumns(env.DB);
  if(!allowed(a.user,permissionFor(name,true)))return json({ok:false,error:"Your role does not have permission to change this resource."},403);
  if(name==="grades"&&!a.user.is_super_admin){
    let submitted;try{submitted=await request.clone().json()}catch{submitted={}}
    if(Object.keys(submitted).some(k=>k!=="is_active")||submitted.is_active===undefined)return json({ok:false,error:"School Admins may only activate or deactivate classes assigned by Super Admin."},403);
  }
  if(name==="classes"){
    let submitted;try{submitted=await request.clone().json()}catch{submitted={}};
    if(Object.keys(submitted).length!==1||!Object.prototype.hasOwnProperty.call(submitted,"class_teacher_staff_id"))return json({ok:false,error:"Class groups are centrally configured. Only the assigned Class Teacher / Grade Teacher may be updated here."},405);
    const schoolId=a.user.is_super_admin?(new URL(request.url).searchParams.get("schoolId")||""):a.user.school_id,teacherId=clean(submitted.class_teacher_staff_id);
    if(!schoolId)return json({ok:false,error:"School context is required."},400);
    const cls=await env.DB.prepare("SELECT id FROM classes WHERE id=? AND school_id=?").bind(recordId,schoolId).first();
    if(!cls)return json({ok:false,error:"Class record was not found in this school."},404);
    if(teacherId){const teacher=await env.DB.prepare("SELECT id FROM staff_profiles WHERE id=? AND school_id=? AND employment_status='active' AND is_teacher=1").bind(teacherId,schoolId).first();if(!teacher)return json({ok:false,error:"Choose an active teaching staff profile for this class."},400);}
    await env.DB.prepare("UPDATE classes SET class_teacher_staff_id=? WHERE id=? AND school_id=?").bind(teacherId||null,recordId,schoolId).run();
    await audit(env.DB,a.user,schoolId,"class.teacher.assigned","class",recordId);
    const record=await env.DB.prepare("SELECT * FROM classes WHERE id=? AND school_id=?").bind(recordId,schoolId).first();
    return json({ok:true,record,message:"Class Teacher / Grade Teacher assignment saved."});
  }
  if(name==="learning-areas"&&!a.user.is_super_admin){
    let submitted;try{submitted=await request.clone().json()}catch{submitted={}}
    const allowedFields=new Set(["name","code","catalogue_code","is_active","subject_type","is_mandatory","weekly_lessons","double_lessons_per_week","department_id","pathway"]);
    if(!Object.keys(submitted).length||Object.keys(submitted).some(k=>!allowedFields.has(k)))return json({ok:false,error:"Only learning-area details and school offering settings can be changed here."},403);
    if(submitted.weekly_lessons!==undefined||submitted.double_lessons_per_week!==undefined){
      const current=await env.DB.prepare("SELECT weekly_lessons,double_lessons_per_week FROM learning_areas WHERE id=? AND school_id=?").bind(recordId,a.user.school_id).first();
      if(!current)return json({ok:false,error:"Learning area not found in this school."},404);
      const weekly=submitted.weekly_lessons===undefined?Number(current.weekly_lessons||3):Number(submitted.weekly_lessons);
      const doubles=submitted.double_lessons_per_week===undefined?Number(current.double_lessons_per_week||0):Number(submitted.double_lessons_per_week);
      if(!Number.isInteger(weekly)||weekly<1||weekly>14||!Number.isInteger(doubles)||doubles<0||doubles>7||doubles*2>weekly)return json({ok:false,error:"Weekly lessons must be 1–14, and double lessons must fit within that weekly total."},400);
      if(submitted.weekly_lessons!==undefined)submitted.weekly_lessons=weekly;
      if(submitted.double_lessons_per_week!==undefined)submitted.double_lessons_per_week=doubles;
    }
    if(submitted.pathway!==undefined){const paths=learningAreaPathways(submitted.pathway);if(paths.some(p=>!["stem","social sciences","arts and sports science"].includes(p)))return json({ok:false,error:"Choose valid CBE Senior School pathways."},400);const area=await env.DB.prepare("SELECT curriculum,stage_code FROM learning_areas WHERE id=? AND school_id=?").bind(recordId,a.user.school_id).first();if(paths.length&&(!/cbe|cbc|competency/i.test(String(area?.curriculum||""))||!/^G1[0-2]$/.test(String(area?.stage_code||""))))return json({ok:false,error:"Pathways can only be assigned to CBE Senior School learning areas."},400);submitted.pathway=paths.length?JSON.stringify(paths):null;}
    if(submitted.department_id){
      const schoolId=a.user.is_super_admin?(new URL(request.url).searchParams.get("schoolId")||""):a.user.school_id;
      const area=await env.DB.prepare("SELECT curriculum,stage_code FROM learning_areas WHERE id=? AND school_id=?").bind(recordId,schoolId).first();
      const grade=area?await env.DB.prepare("SELECT school_level,stage_code FROM grade_levels WHERE school_id=? AND curriculum=? AND stage_code=? AND is_active=1 LIMIT 1").bind(schoolId,area.curriculum,area.stage_code).first():null;
      if(!grade||!isDepartmentApplicableLevel(grade.school_level,grade.stage_code))return json({ok:false,error:"Departments apply only to CBE Junior/Senior School and 8-4-4 Secondary learning areas."},403);
    }
  }
  if(name==="grade-boundaries")await ensureGradeBoundaryScope(env.DB);
  if(cfg.readOnly)return json({ok:false,error:"This resource is read-only."},405);
  if(name==="assessment-results")return json({ok:false,error:"Update assessment scores through the assessment marking workspace so score limits and enrolment are checked."},405);
  if(name==="learner-fee-accounts")return json({ok:false,error:"Fee account balances cannot be edited directly. They must be updated through a verified fee receipt workflow."},405);
  if(name==="payments")return json({ok:false,error:"Payment records are immutable. Record a separate reversal or correction instead."},405);
  let body;try{body=await request.json()}catch{return json({ok:false,error:"Invalid record update."},400)}
  if(name==="invoices"&&body.amount_paid!==undefined)return json({ok:false,error:"Invoice payments must be recorded through the payment register."},403);

  if(name==="invoices"&&["paid","part_paid"].includes(String(body.status||"")))return json({ok:false,error:"Invoice settlement status is calculated from confirmed payments."},403);
  const values=bodyFields(body,cfg);delete values.school_id;
   if(name==="streams"){const streamSchoolId=a.user.is_super_admin?(new URL(request.url).searchParams.get("schoolId")||""):a.user.school_id;if(!streamSchoolId)return json({ok:false,error:"School context is required to update this stream."},400);const current=await env.DB.prepare("SELECT grade_level_id,pathway_mode,pathway,pathways_json FROM streams WHERE id=? AND school_id=?").bind(recordId,streamSchoolId).first();if(!current)return json({ok:false,error:"Stream not found in this school."},404);const gradeId=String(values.grade_level_id||current.grade_level_id),grade=await env.DB.prepare("SELECT curriculum,stage_code,stage_name,school_level FROM grade_levels WHERE id=? AND school_id=? AND is_active=1").bind(gradeId,streamSchoolId).first(),senior=isCbeSeniorGrade(grade),schoolMode=await getSeniorPathwayMode(env.DB,streamSchoolId),mode=senior&&schoolMode==="pathway_based"?"pathway":"mixed",paths=canonicalPathwayList(values.pathways_json??values.pathway??current.pathways_json??current.pathway);if(mode==="pathway"&&!paths.length)return json({ok:false,error:"Select at least one pathway before saving this CBE Senior School stream."},400);values.pathway_mode=mode;values.pathways_json=senior&&mode==="pathway"?JSON.stringify(paths):null;values.pathway=senior&&mode==="pathway"&&paths.length===1?paths[0]:null;}
  // Active boarding placements may only be closed through the explicit vacate action.
  // Moving a learner or changing their bed must use the atomic /api/boarding/transfer workflow.
  if(name==="boarding-allocations"){
    const fields=Object.keys(body).filter(key=>key!=="school_id");
    if(fields.length!==2||!fields.includes("status")||!fields.includes("end_date")||String(body.status)!=="vacated")return json({ok:false,error:"Boarding placements can only be vacated here. Use the dedicated transfer workflow to move a learner or change beds."},403);
    const endDate=String(body.end_date||"");
    if(!/^\d{4}-\d{2}-\d{2}$/.test(endDate)||!Number.isFinite(Date.parse(endDate+"T00:00:00Z"))||new Date(Date.parse(endDate+"T00:00:00Z")).toISOString().slice(0,10)!==endDate)return json({ok:false,error:"Enter a valid bed-vacating date."},400);
  }
  if(name==="grading-schemes"&&String(values.level_key||"").startsWith("__LEVEL__")){const level=String(values.level_key).slice(9);values.level_key=null;values.stage_code="LEVEL:"+level;}else if(name==="grading-schemes"&&values.level_key==="__ALL__"){values.level_key=null;values.stage_code="ALL";}
  if(!Object.keys(values).length)return json({ok:false,error:"No editable fields were supplied."},400);
  try{
    const where=cfg.scope?"id=? AND school_id=?":"id=?";
    const requested=String(body.school_id||new URL(request.url).searchParams.get("schoolId")||"");
    const schoolId=cfg.scope?(a.user.is_super_admin?requested:a.user.school_id):"";
    if(cfg.scope&&!schoolId)return json({ok:false,error:"schoolId is required for school records."},400);
    if(cfg.scope&&!a.user.is_super_admin&&requested&&requested!==a.user.school_id)return json({ok:false,error:"You cannot update records in another school."},403);
    if(name==="learning-areas"&&values.department_id){const department=await env.DB.prepare("SELECT id FROM school_departments WHERE id=? AND school_id=? AND status='active'").bind(String(values.department_id),schoolId).first();if(!department)return json({ok:false,error:"Choose an active department belonging to this school."},409);}
    const current=await env.DB.prepare("SELECT * FROM "+cfg.table+" WHERE "+where).bind(...(cfg.scope?[recordId,schoolId]:[recordId])).first();
    if(!current)return json({ok:false,error:"Record not found in the selected school."},404);
    if(name==="boarding-allocations"){
      const endDate=String(values.end_date||"");
      if(String(current.status||"active")!=="active"||current.end_date)return json({ok:false,error:"This boarding placement is already closed. Refresh the register before making another change."},409);
      if(current.start_date&&endDate<current.start_date)return json({ok:false,error:"The vacating date cannot be earlier than the placement start date."},400);
      const today=new Date().toISOString().slice(0,10);
      if(endDate>today)return json({ok:false,error:"Future-dated bed vacancies are not supported. Choose today or an earlier date."},400);
    }
    if(name==="boarding-houses"&&values.capacity!==undefined){
      const capacity=Number(values.capacity),occupied=await env.DB.prepare("SELECT COUNT(*) AS total FROM boarding_allocations WHERE school_id=? AND house_id=? AND status='active' AND (end_date IS NULL OR end_date='')").bind(schoolId,recordId).first();
      if(!Number.isInteger(capacity)||capacity<1||capacity>10000)return json({ok:false,error:"Dormitory capacity must be a whole number between 1 and 10,000."},400);
      if(capacity<Number(occupied?.total||0))return json({ok:false,error:"Capacity cannot be lower than the number of currently occupied beds."},409);
      const roomCapacity=await env.DB.prepare("SELECT COALESCE(SUM(capacity),0) AS total FROM boarding_rooms WHERE school_id=? AND house_id=?").bind(schoolId,recordId).first();
      if(capacity<Number(roomCapacity?.total||0))return json({ok:false,error:"House capacity cannot be lower than the combined capacity of its rooms."},409);
    }
    if(name==="boarding-rooms"){
      const houseId=String(values.house_id||current.house_id),house=await env.DB.prepare("SELECT id,capacity,status FROM boarding_houses WHERE id=? AND school_id=?").bind(houseId,schoolId).first();
      if(!house||String(house.status||"active")!=="active")return json({ok:false,error:"Choose an active dormitory belonging to this school."},400);
      const capacity=Number(values.capacity??current.capacity),roomNumber=String(values.room_number??current.room_number).trim();
      if(!roomNumber||!Number.isInteger(capacity)||capacity<1||capacity>1000)return json({ok:false,error:"Enter a room number and a positive whole-number bed capacity."},400);
      const duplicateRoom=await env.DB.prepare("SELECT id FROM boarding_rooms WHERE school_id=? AND house_id=? AND lower(trim(room_number))=lower(trim(?)) AND id<>? LIMIT 1").bind(schoolId,houseId,roomNumber,recordId).first();if(duplicateRoom)return json({ok:false,error:"That room number already exists in the destination dormitory."},409);
      const occupied=await env.DB.prepare("SELECT COUNT(*) AS total FROM boarding_allocations WHERE school_id=? AND house_id=? AND room_number=? AND status='active' AND (end_date IS NULL OR end_date='')").bind(schoolId,current.house_id,current.room_number).first();
      if(capacity<Number(occupied?.total||0))return json({ok:false,error:"Room capacity cannot be lower than its currently occupied beds."},409);
      if(Number(occupied?.total||0)>0&&(houseId!==current.house_id||roomNumber!==current.room_number))return json({ok:false,error:"A room with active learner placements cannot be moved or renamed. Vacate its beds first."},409);
      if(String(values.status??current.status)==="inactive"&&Number(occupied?.total||0)>0)return json({ok:false,error:"Vacate the room's active beds before deactivating it."},409);
      const otherRooms=await env.DB.prepare("SELECT COALESCE(SUM(capacity),0) AS total FROM boarding_rooms WHERE school_id=? AND house_id=? AND id<>?").bind(schoolId,houseId,recordId).first();
      if(Number(otherRooms?.total||0)+capacity>Number(house.capacity||0))return json({ok:false,error:"The combined room capacity cannot exceed the dormitory capacity."},409);
    }
    if(name==="boarding-houses"&&String(values.status||"")==="inactive"){
      const occupied=await env.DB.prepare("SELECT COUNT(*) AS total FROM boarding_allocations WHERE school_id=? AND house_id=? AND status='active' AND (end_date IS NULL OR end_date='')").bind(schoolId,recordId).first();
      if(Number(occupied?.total||0)>0)return json({ok:false,error:"Vacate or transfer all active learner placements before deactivating this dormitory."},409);
    }
    if(name==="boarding-houses"&&values.supervisor_staff_id){const supervisor=await env.DB.prepare("SELECT id FROM staff_profiles WHERE id=? AND school_id=? AND employment_status='active'").bind(values.supervisor_staff_id,schoolId).first();if(!supervisor)return json({ok:false,error:"Choose an active staff supervisor from this school."},400);}
    if(name==="boarding-allocations"){
      if(values.house_id){const house=await env.DB.prepare("SELECT id FROM boarding_houses WHERE id=? AND school_id=?").bind(values.house_id,schoolId).first();if(!house)return json({ok:false,error:"Choose a dormitory belonging to this school."},400);}
      if(values.learner_id){const learner=await env.DB.prepare("SELECT id FROM learners WHERE id=? AND school_id=?").bind(values.learner_id,schoolId).first();if(!learner)return json({ok:false,error:"Choose a learner registered in this school."},400);}
      if(values.status!==undefined&&!["active","vacated","transferred","inactive"].includes(String(values.status)))return json({ok:false,error:"Choose a valid boarding allocation status."},400);
    }
    if(name==="learning-areas"&&(values.name!==undefined||values.code!==undefined))values.school_customized=1;
    if(name==="staff"&&values.staff_number!==undefined){const staffNumber=String(values.staff_number||"").trim();if(staffNumber.length>50)return json({ok:false,error:"Staff number / teacher code must be 50 characters or fewer."},400);if(staffNumber){const duplicate=await env.DB.prepare("SELECT id FROM staff_profiles WHERE school_id=? AND lower(trim(staff_number))=lower(trim(?)) AND id<>? LIMIT 1").bind(schoolId,staffNumber,recordId).first();if(duplicate)return json({ok:false,error:"That staff number is already assigned to another staff member in this school."},409);}values.staff_number=staffNumber||null;}
    if(name==="learners"){
      for(const field of ["assessment_number","upi_number"]){
        const value=String(values[field]??current[field]??"").trim();if(!value)continue;
        const duplicate=await env.DB.prepare("SELECT admission_number FROM learners WHERE school_id=? AND id<>? AND lower("+field+")=lower(?) LIMIT 1").bind(schoolId,recordId,value).first();
        if(duplicate)return json({ok:false,error:"That "+field.replace("_"," ")+" is already assigned to learner "+duplicate.admission_number+"."},409);
        values[field]=value;
      }
      const p=String(values.pathway??current.pathway??"").trim();
      if(p&&!["STEM","Social Sciences","Arts & Sports Science"].includes(p))return json({ok:false,error:"Choose a valid CBE Senior School pathway."},400);
    }
    if(name==="grades"){const nextGrade={...current,...values},curriculumError=validateGradeCurriculum(nextGrade);if(curriculumError)return json({ok:false,error:curriculumError},400);const duplicate=await findDuplicateGrade(env.DB,schoolId,nextGrade,recordId);if(duplicate)return json({ok:false,error:"Another class with the same curriculum and class level already exists. Keep one record and edit it instead.",existing_grade_id:duplicate.id},409);}
    const calendarError=await validateAcademicCalendarDates(env.DB,name,schoolId,{...current,...values},recordId);if(calendarError)return json({ok:false,error:calendarError},400);
    if(name.startsWith("competency-")||name==="rubric-criteria"){const competencyError=await validateCompetencyRecord(env.DB,name,schoolId,{...current,...values},a.user);if(competencyError)return json({ok:false,error:competencyError},400)}
    if(name==="learning-areas"&&!a.user.is_super_admin){
      if(values.is_active!==undefined&&Number(values.is_active)===0&&Number(current.is_mandatory)===1)return json({ok:false,error:"Change this learning area to Elective / optional first, then you can switch off the school's offering."},403);
      values.school_customized=1;values.source_template="school_custom";
      if(values.name!==undefined||values.code!==undefined){
        const nextName=String(values.name??current.name??"").trim(),nextCode=String(values.code??current.code??"").trim().toUpperCase();
        if(!nextName||nextName.length>160||!nextCode||nextCode.length>24||!/^[A-Z0-9_-]+$/.test(nextCode))return json({ok:false,error:"Enter a valid learning-area name and code (letters, numbers, hyphens or underscores)."},400);
        const duplicate=await env.DB.prepare("SELECT 1 AS found FROM learning_areas WHERE school_id=? AND id<>? AND upper(code)=? LIMIT 1").bind(schoolId,recordId,nextCode).first();
        if(duplicate)return json({ok:false,error:"That learning-area code is already used in this school."},409);
        values.name=nextName;values.code=nextCode;values.school_customized=1;
      }
    }
    if(name==="grading-schemes"&&values.level_key){const grade=await env.DB.prepare("SELECT curriculum FROM grade_levels WHERE id=? AND school_id=? AND is_active=1").bind(values.level_key,schoolId).first();if(!grade)return json({ok:false,error:"Select an active grade or level belonging to this school."},400);if(values.curriculum&&values.curriculum!==grade.curriculum)return json({ok:false,error:"The grading curriculum must match the selected grade or level."},400);values.curriculum=grade.curriculum;}
     if(name==="streams"&&values.grade_level_id){const grade=await env.DB.prepare("SELECT 1 FROM grade_levels WHERE id=? AND school_id=? AND is_active=1").bind(values.grade_level_id,schoolId).first();if(!grade)return json({ok:false,error:"Select an active grade or level from this school."},400);if(values.name){const duplicate=await env.DB.prepare("SELECT id FROM streams WHERE school_id=? AND grade_level_id=? AND lower(name)=lower(?) AND id<>? LIMIT 1").bind(schoolId,values.grade_level_id,values.name,recordId).first();if(duplicate)return json({ok:false,error:"Another stream with this name already exists under the selected grade."},409)}}
     if(name==="classes"&&values.stream_id){const stream=await env.DB.prepare("SELECT grade_level_id FROM streams WHERE id=? AND school_id=?").bind(values.stream_id,schoolId).first();const gradeId=values.grade_level_id||current.grade_level_id;if(!stream||stream.grade_level_id!==gradeId)return json({ok:false,error:"Choose a stream that belongs to the selected grade."},400);}
     const gradeError=await validateConfiguredGrade(env.DB,name,schoolId,values,current);if(gradeError)return json({ok:false,error:gradeError},403);
    const refError=await validateRefs(env.DB,cfg,values,schoolId);if(refError)return json({ok:false,error:refError},400);const pathwayError=await validateLearningAreaClassAndPathway(env.DB,name,schoolId,values,current);if(pathwayError)return json({ok:false,error:pathwayError},400);
    if(name==="timetable"){const issue=await validateTimetableEntry(env.DB,schoolId,{...current,...values},recordId);if(issue)return json({ok:false,error:issue},400);}
    if(name==="grade-boundaries"){const issue=await validateGradeBoundary(env.DB,schoolId,{...current,...values},recordId);if(issue)return json({ok:false,error:issue},400)}
    if(name==="assessment-results"){const next={...current,...values},eligibility=await validateAssessmentLearner(env.DB,schoolId,next.assessment_id,next.learner_id);if(eligibility.error)return json({ok:false,error:eligibility.error},400);const score=next.score===undefined||next.score===null||next.score===""?null:Number(next.score),flag=String(next.grade||"").toUpperCase();if(score!==null&&(!Number.isFinite(score)||score<0||score>Number(eligibility.assessment.max_score||100)))return json({ok:false,error:"The mark must be between zero and the examination maximum."},400);if(score===null&&!["X","Y"].includes(flag))return json({ok:false,error:"Enter a mark or choose X (Absent) or Y (Yet to be assessed)."},400);values.score=score;values.grade=score===null?flag:null;values.status="submitted";values.entered_by=a.user.id;}
    const teacherError=await validateTeacherWrite(env.DB,a.user,name,{...current,...values});if(teacherError)return json({ok:false,error:teacherError},403);
    const keys=Object.keys(values),sql="UPDATE "+cfg.table+" SET "+keys.map(k=>k+"=?").join(",")+(cfg.table==="schools"?",updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')":"")+" WHERE "+where;
    await env.DB.prepare(sql).bind(...keys.map(k=>values[k]),...(cfg.scope?[recordId,schoolId]:[recordId])).run();
    if(name==="streams")await syncSeniorStreamPathway(env.DB,schoolId,recordId);
        if(name==="learning-areas"&&Number(values.is_active)===1)await syncCompulsoryLearningAreas(env.DB,schoolId);
    if(name==="learning-areas"&&Number(values.is_active)===0)await env.DB.prepare("UPDATE learner_learning_areas SET status='inactive' WHERE school_id=? AND learning_area_id=? AND status='active'").bind(schoolId,recordId).run();
    const record=await env.DB.prepare("SELECT * FROM "+cfg.table+" WHERE "+where).bind(...(cfg.scope?[recordId,schoolId]:[recordId])).first();
    await audit(env.DB,a.user,schoolId||null,"record.updated",name,recordId);
    return json({ok:true,record});
  }catch(error){console.error("NAVSTAR data update",name,error);return json({ok:false,error:"The record could not be updated. Check linked records and try again."},400)}
}
