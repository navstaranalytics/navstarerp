import { getSuperAdminSession } from "./auth.js";
import { sendNavstarEmail } from "../lib/email.js";
const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
const clean=(v,n=300)=>String(v??"").trim().slice(0,n);
const usernamePattern=/^[a-z0-9._-]{3,32}$/;
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
async function availability(env,kind,value){
 const v=clean(value,kind==="email"?180:32).toLowerCase();
 if(kind==="username"&&!usernamePattern.test(v))return {available:false,valid:false,message:"Use 3–32 letters, numbers, dots, underscores or hyphens."};
 if(kind==="email"&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))return {available:false,valid:false,message:"Enter a valid email address."};
 const col=kind==="email"?"email_normalized":"username_normalized";
 const user=await env.DB.prepare("SELECT id FROM users WHERE "+col+"=? LIMIT 1").bind(v).first();
 if(user)return {available:false,valid:true,message:kind==="email"?"This email is already registered. Use another email.":"This username is already in use. Choose another."};
 const reserved=await env.DB.prepare("SELECT id FROM school_registration_requests WHERE "+col+"=? AND status IN ('pending','reviewing','approved') LIMIT 1").bind(v).first();
 if(reserved)return {available:false,valid:true,message:kind==="email"?"This email already has a pending school registration.":"This username is reserved by another school registration."};
 return {available:true,valid:true,message:kind==="email"?"Email is available.":"Username is available."};
}
export async function onRequestGet({request,env}){
 const url=new URL(request.url),check=url.searchParams.get("check");
 if(check==="username"||check==="email"){
  const value=url.searchParams.get("value")||"";
  if((check==="username"&&value.length<3)||(check==="email"&&value.length<5))return json({ok:true,available:null,valid:false,message:"Keep typing to check availability."});
  try{return json({ok:true,...await availability(env,check,value)})}
  catch(e){console.error("Registration availability check failed",e);return json({ok:false,available:null,message:"Could not check availability. Please try again."},503)}
 }
 const admin=await getSuperAdminSession(request,env);
 if(admin){
  try{const rows=await env.DB.prepare("SELECT * FROM school_registration_requests ORDER BY CASE status WHEN 'pending' THEN 0 WHEN 'reviewing' THEN 1 WHEN 'approved' THEN 2 ELSE 3 END,created_at DESC LIMIT 500").all();return json({ok:true,registrations:rows.results||[]})}
  catch(e){console.error("School registration inbox failed",e);return json({ok:false,error:"School registration inbox is not ready. Apply the latest registration migration."},503)}
 }
 try{
  const rows=await env.DB.prepare("SELECT id,plan_code,name,description,rate_kes,onboarding_fee_kes,billing_model,capabilities_json,school_levels_json FROM subscription_plans WHERE is_active=1 ORDER BY CASE WHEN plan_code='PILOTING' THEN 0 ELSE 1 END,rate_kes ASC,name ASC").all();
  return json({ok:true,plans:(rows.results||[]).map(p=>({...p,rate_kes:Number(p.rate_kes||0),onboarding_fee_kes:Number(p.onboarding_fee_kes||0),capabilities_json:p.capabilities_json||"[]",school_levels_json:p.school_levels_json||"[]"}))});
 }catch(e){console.error("Public registration plan lookup failed",e);return json({ok:false,error:"Subscription plans are temporarily unavailable. Please contact Navstar."},503)}
}
export async function onRequestPost({request,env}){
 let b;try{b=await request.json()}catch{return json({ok:false,error:"Please complete the registration form."},400)}
 if(clean(b.website,120))return json({ok:true,message:"Registration received."},201);
 const name=clean(b.name,120),email=clean(b.email,180).toLowerCase(),phone=clean(b.phone,50),school=clean(b.school,180),county=clean(b.county,80),subCounty=clean(b.sub_county,100),town=clean(b.town,100),address=clean(b.physical_address,240),username=clean(b.username,32).toLowerCase(),curriculum=clean(b.curriculum,80),institutionType=clean(b.institution_type,80),ownership=clean(b.ownership,80),schoolType=clean(b.school_type,30),planId=clean(b.plan_id,80),message=clean(b.message,2000);
 const levels=Array.isArray(b.school_levels)?[...new Set(b.school_levels.map(x=>clean(x,50)).filter(Boolean))]:[];
 if(name.length<2||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!phone||school.length<2||!county||!usernamePattern.test(username)||!curriculum||!institutionType||!ownership||!["day","boarding","mixed"].includes(schoolType)||!levels.length||!planId||b.terms_accepted!==true)return json({ok:false,error:"Complete all required school details, select at least one school level, choose a plan, and accept the displayed terms."},400);
 try{
  const userNameCheck=await availability(env,"username",username);if(!userNameCheck.available)return json({ok:false,error:userNameCheck.message,field:"username"},409);
  const emailCheck=await availability(env,"email",email);if(!emailCheck.available)return json({ok:false,error:emailCheck.message,field:"email"},409);
  const plan=await env.DB.prepare("SELECT id,plan_code,name,rate_kes,onboarding_fee_kes,billing_model,capabilities_json,school_levels_json FROM subscription_plans WHERE id=? AND is_active=1").bind(planId).first();
  if(!plan)return json({ok:false,error:"The selected plan is no longer available. Refresh the plans and try again."},409);
  let allowed=[];try{allowed=JSON.parse(plan.capabilities_json||"[]")}catch{}
  const modules=Array.isArray(b.modules)?[...new Set(b.modules.map(x=>clean(x,100)).filter(x=>allowed.includes(x)))]:[];
  if(Array.isArray(b.modules)&&modules.length!==new Set(b.modules).size)return json({ok:false,error:"One or more selected modules are not included in this plan. Refresh and choose again."},400);
  const rate=Number(plan.rate_kes||0),setup=Number(plan.onboarding_fee_kes||0),id=crypto.randomUUID(),emailNorm=email;
  const levelText=levels.join(", ");
  await env.DB.prepare("INSERT INTO school_registration_requests(id,contact_name,email,email_normalized,phone,school_name,county,sub_county,town,physical_address,username,username_normalized,curriculum,institution_type,ownership,school_type,school_levels,selected_levels_json,plan_id,plan_name,billing_model,rate_kes,onboarding_fee_kes,quoted_total_kes,selected_modules_json,message,terms_accepted,status) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1,'pending')")
   .bind(id,name,email,emailNorm,phone,school,county,subCounty,town,address,username,username,curriculum,institutionType,ownership,schoolType,levelText,JSON.stringify(levels),plan.id,plan.name,plan.billing_model,rate,setup,rate+setup,JSON.stringify(modules),message).run();
  const subject="Navstar school registration received — "+school;
  const plain="Hello "+name+",\n\nWe have received the registration for "+school+".\nRegistration reference: "+id+"\nContact email: "+email+"\nPhone: "+phone+"\nLocation: "+[county,subCounty,town,address].filter(Boolean).join(", ")+"\nInstitution: "+institutionType+" · "+ownership+"\nPreferred username: "+username+"\nCurriculum: "+curriculum+"\nSchool levels: "+levelText+"\nSchool type: "+schoolType+"\nPlan: "+plan.name+"\nSubscription fee: KES "+rate.toLocaleString()+"\nOne-time onboarding: KES "+setup.toLocaleString()+"\nQuoted total: KES "+(rate+setup).toLocaleString()+"\nModules: "+modules.join(", ")+"\n\nYour application is pending Navstar Super Admin review. No password has been created and sign-in remains blocked until your school is provisioned and activated. We will contact you with the next steps.\n\nNavstar Analytics";
  const html="<div style='font-family:Arial,sans-serif;color:#17345f;max-width:640px;margin:auto'><h2 style='color:#075be8'>School registration received</h2><p>Hello "+esc(name)+",</p><p>We have received the registration for <b>"+esc(school)+"</b>.</p><p><b>Reference:</b> "+esc(id)+"<br><b>Contact email:</b> "+esc(email)+"<br><b>Phone:</b> "+esc(phone)+"<br><b>Location:</b> "+esc([county,subCounty,town,address].filter(Boolean).join(", "))+"<br><b>Institution:</b> "+esc(institutionType)+" · "+esc(ownership)+"<br><b>Preferred username:</b> "+esc(username)+"<br><b>Curriculum:</b> "+esc(curriculum)+"<br><b>School levels:</b> "+esc(levelText)+"<br><b>School type:</b> "+esc(schoolType)+"<br><b>Plan:</b> "+esc(plan.name)+"<br><b>Modules:</b> "+esc(modules.join(", "))+"</p><p><b>Subscription:</b> KES "+rate.toLocaleString()+"<br><b>Onboarding:</b> KES "+setup.toLocaleString()+"<br><b>Quoted total:</b> KES "+(rate+setup).toLocaleString()+"</p><p>Your application is pending Navstar Super Admin review. No password has been created and sign-in remains blocked until your school is provisioned and activated. Our team will contact you with the next steps.</p><p>Navstar Analytics<br>Analytics • Innovation • Impact</p></div>";
  let emailSent=false,adminNotified=false;
  try{
   const mail=await sendNavstarEmail(env,{headers:{"Content-Type":"application/json"},body:JSON.stringify({to:[email],subject,html,text:plain})});
   emailSent=mail.ok;
   const adminMail=await sendNavstarEmail(env,{headers:{"Content-Type":"application/json"},body:JSON.stringify({to:["navstaranalytics@gmail.com"],subject:"New school registration: "+school,html, text:plain})});
   adminNotified=adminMail.ok;
   if(!mail.ok)console.error("Applicant registration email failed",mail.status,await mail.text());
   if(!adminMail.ok)console.error("Admin registration notification failed",adminMail.status,await adminMail.text());
  }catch(e){console.error("Registration email delivery failed",e)}
  return json({ok:true,registration_id:id,email_sent:emailSent,admin_notified:adminNotified,school,username,plan_name:plan.name,rate_kes:rate,onboarding_fee_kes:setup,quoted_total_kes:rate+setup,curriculum,school_levels:levels,school_type:schoolType,message:"Registration received. A confirmation has been sent by email where delivery is configured. Your account remains pending until Navstar activates it."},201);
 }catch(e){console.error("School registration submit failed",e);const msg=String(e?.message||"");if(/unique|constraint/i.test(msg))return json({ok:false,error:"That username or email has just been registered. Please check the field and try another."},409);return json({ok:false,error:"We could not save the registration. Please try again or contact Navstar."},503)}
}
export async function onRequestPatch({request,env}){
 const admin=await getSuperAdminSession(request,env);if(!admin)return json({ok:false,error:"Super Admin access required."},403);
 let b;try{b=await request.json()}catch{return json({ok:false,error:"Invalid registration update."},400)}
 const id=clean(b.id,80),status=clean(b.status,20);
 if(!id||!["pending","reviewing","approved","rejected","activated"].includes(status))return json({ok:false,error:"Choose a valid registration status."},400);
 try{
  const registration=await env.DB.prepare("SELECT username_normalized FROM school_registration_requests WHERE id=?").bind(id).first();
  if(!registration)return json({ok:false,error:"Registration not found."},404);
  if(status==="activated"){
   const provisioned=await env.DB.prepare("SELECT u.id FROM users u JOIN user_role_assignments a ON a.user_id=u.id JOIN roles r ON r.id=a.role_id AND r.role_key='school_admin' JOIN school_memberships sm ON sm.user_id=u.id AND sm.school_id=a.school_id AND sm.membership_status='active' JOIN schools s ON s.id=a.school_id AND s.status='active' WHERE u.username_normalized=? AND u.status='active' LIMIT 1").bind(registration.username_normalized).first();
   if(!provisioned)return json({ok:false,error:"Cannot activate yet. First register the school, create its School Administrator with this reserved username, and activate the school and membership."},409);
  }
  const result=await env.DB.prepare("UPDATE school_registration_requests SET status=?,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?").bind(status,id).run();
  if(!result.meta?.changes)return json({ok:false,error:"Registration could not be updated."},404);
  return json({ok:true,message:status==="activated"?"School account activation confirmed. The reserved username can now sign in.":"School registration status updated."})
 }catch(e){console.error("School registration status update failed",e);return json({ok:false,error:"Could not update registration status."},503)}
}
