import { getSuperAdminSession } from "./auth.js";
const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
const clean=(v,n=300)=>String(v??"").trim().slice(0,n);
const usernamePattern=/^[a-z0-9._-]{3,32}$/;
export async function onRequestGet({request,env}){
 const admin=await getSuperAdminSession(request,env);
 if(admin){
  try{const rows=await env.DB.prepare("SELECT * FROM school_registration_requests ORDER BY CASE status WHEN 'pending' THEN 0 WHEN 'reviewing' THEN 1 WHEN 'approved' THEN 2 ELSE 3 END,created_at DESC LIMIT 500").all();return json({ok:true,registrations:rows.results||[]})}
  catch(e){console.error("School registration inbox failed",e);return json({ok:false,error:"School registration inbox is not ready. Apply migration 0029."},503)}
 }
 try{
  const rows=await env.DB.prepare("SELECT id,name,rate_kes,onboarding_fee_kes,billing_model,capabilities_json,school_levels_json FROM subscription_plans WHERE is_active=1 ORDER BY rate_kes ASC,name ASC").all();
  const plans=(rows.results||[]).map(p=>({id:p.id,name:p.name,rate_kes:Number(p.rate_kes||0),onboarding_fee_kes:Number(p.onboarding_fee_kes||0),billing_model:p.billing_model,capabilities_json:p.capabilities_json||"[]",school_levels_json:p.school_levels_json||"[]"}));
  return json({ok:true,plans});
 }catch(e){console.error("Public registration plan lookup failed",e);return json({ok:false,error:"Subscription plans are temporarily unavailable. Please contact Navstar."},503)}
}
export async function onRequestPost({request,env}){
 let b;try{b=await request.json()}catch{return json({ok:false,error:"Please complete the registration form."},400)}
 if(clean(b.website,120))return json({ok:true,message:"Registration received."},201);
 const name=clean(b.name,120),email=clean(b.email,180).toLowerCase(),phone=clean(b.phone,50),school=clean(b.school,180),county=clean(b.county,80),username=clean(b.username,32).toLowerCase(),curriculum=clean(b.curriculum,80),levels=clean(b.school_levels,240),planId=clean(b.plan_id,80),message=clean(b.message,2000);
 if(name.length<2||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!phone||school.length<2||!county||!usernamePattern.test(username)||!curriculum||!levels||!planId||b.terms_accepted!==true)return json({ok:false,error:"Complete all required fields, choose a plan, accept the fees and terms, and enter a valid username."},400);
 try{
  const duplicate=await env.DB.prepare("SELECT id FROM users WHERE username_normalized=? LIMIT 1").bind(username).first();
  if(duplicate)return json({ok:false,error:"That username is already in use. Please choose another username."},409);
  const reserved=await env.DB.prepare("SELECT id FROM school_registration_requests WHERE username_normalized=? AND status IN ('pending','reviewing','approved') LIMIT 1").bind(username).first();
  if(reserved)return json({ok:false,error:"That username is already reserved by another pending school registration."},409);
  const plan=await env.DB.prepare("SELECT id,name,rate_kes,onboarding_fee_kes,billing_model,capabilities_json FROM subscription_plans WHERE id=? AND is_active=1").bind(planId).first();
  if(!plan)return json({ok:false,error:"The selected subscription plan is no longer available. Refresh the plans and try again."},409);
  let allowed=[];try{allowed=JSON.parse(plan.capabilities_json||"[]")}catch{}
  const modules=Array.isArray(b.modules)?[...new Set(b.modules.map(x=>clean(x,100)).filter(x=>allowed.includes(x)))]:[];
  if(Array.isArray(b.modules)&&modules.length!==new Set(b.modules).size)return json({ok:false,error:"One or more selected modules are not included in the selected plan. Please refresh and choose again."},400);
  const rate=Number(plan.rate_kes||0),setup=Number(plan.onboarding_fee_kes||0),id=crypto.randomUUID();
  await env.DB.prepare("INSERT INTO school_registration_requests(id,contact_name,email,phone,school_name,county,username,username_normalized,curriculum,school_levels,plan_id,plan_name,billing_model,rate_kes,onboarding_fee_kes,quoted_total_kes,selected_modules_json,message,terms_accepted,status) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1,'pending')")
   .bind(id,name,email,phone,school,county,username,username,curriculum,levels,plan.id,plan.name,plan.billing_model,rate,setup,rate+setup,JSON.stringify(modules),message).run();
  return json({ok:true,registration_id:id,message:"School registration received. Your username is reserved while the registration is pending. No password has been created and access remains blocked until Navstar activates the account."},201);
 }catch(e){console.error("School registration submit failed",e);return json({ok:false,error:"We could not save the registration. Please try again or contact Navstar."},503)}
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
 catch(e){console.error("School registration status update failed",e);return json({ok:false,error:"Could not update registration status."},503)}
}
