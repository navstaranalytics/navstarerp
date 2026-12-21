import { getSuperAdminSession } from "./auth.js";
const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
const clean=(v,n=200)=>String(v??"").trim().slice(0,n);
export async function onRequestPost({request,env}){
 let b;try{b=await request.json()}catch{return json({ok:false,error:"Please complete the form and try again."},400)}
 if(clean(b.website,120))return json({ok:true,message:"Thank you. Your request has been received."},201);
 const name=clean(b.name,120),email=clean(b.email,180).toLowerCase(),phone=clean(b.phone,50),school=clean(b.school,180),county=clean(b.county,80),requestType=clean(b.request_type,60),curriculum=clean(b.curriculum,80),message=clean(b.message,4000);
 if(name.length<2||!/^\S+@\S+\.\S+$/.test(email)||school.length<2||message.length<15)return json({ok:false,error:"Please provide your name, valid email, school name and a message of at least 15 characters."},400);
 const allowed=["Request a demonstration","Register a school","Onboarding and setup","Subscription and plans","Technical support","General enquiry"];
 if(!allowed.includes(requestType))return json({ok:false,error:"Choose a valid request type."},400);
 const id=crypto.randomUUID();
 try{
  await env.DB.prepare("INSERT INTO website_requests(id,contact_name,email,phone,school_name,county,request_type,curriculum,message,status,source) VALUES(?,?,?,?,?,?,?,?,?,'new','public_website')")
   .bind(id,name,email,phone,school,county,requestType,curriculum,message).run();
  return json({ok:true,request_id:id,message:"Thank you. Your request has been sent to the Navstar team."},201);
 }catch(e){console.error("Public website request save failed",e);return json({ok:false,error:"We could not save your request right now. Please email navstaranalytics@gmail.com."},503)}
}
export async function onRequestGet({request,env}){
 const admin=await getSuperAdminSession(request,env);if(!admin)return json({ok:false,error:"Super Admin access required."},403);
 try{const rows=await env.DB.prepare("SELECT id,contact_name,email,phone,school_name,county,request_type,curriculum,message,status,created_at FROM website_requests ORDER BY CASE status WHEN 'new' THEN 0 WHEN 'in_progress' THEN 1 ELSE 2 END,created_at DESC LIMIT 500").all();return json({ok:true,requests:rows.results||[]})}
 catch(e){console.error("Website requests read failed",e);return json({ok:false,error:"Website request inbox is not ready. Apply the website requests migration."},503)}
}
export async function onRequestPatch({request,env}){
 const admin=await getSuperAdminSession(request,env);if(!admin)return json({ok:false,error:"Super Admin access required."},403);
 let b;try{b=await request.json()}catch{return json({ok:false,error:"Invalid request."},400)}
 const id=clean(b.id,80),status=clean(b.status,20);if(!id||!["new","in_progress","contacted","closed"].includes(status))return json({ok:false,error:"Choose a valid request status."},400);
 try{const result=await env.DB.prepare("UPDATE website_requests SET status=?,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?").bind(status,id).run();if(!result.meta?.changes)return json({ok:false,error:"Request not found."},404);return json({ok:true,message:"Request status updated."})}
 catch(e){console.error("Website request status update failed",e);return json({ok:false,error:"Could not update request status."},503)}
}
