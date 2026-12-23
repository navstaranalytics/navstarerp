import { getAuthenticatedSession } from "./auth.js";
const norm=v=>String(v||"").trim().toLowerCase();
const json=(d,s=200)=>Response.json(d,{status:s,headers:{"Cache-Control":"no-store"}});
const maskEmail=v=>{const [a,b]=String(v||"").split("@");return a&&b?a.slice(0,1)+"•••@"+b:""};
const maskPhone=v=>{const d=String(v||"").replace(/\D/g,"");return d.length>2?"••••••"+d.slice(-2):d?"•••"+d:""};
const safeImage=v=>{const x=String(v||"").trim();return x.startsWith("/")||/^https:\/\//i.test(x)?x:""};
export async function onRequestPost({request,env}){
 if(!env.DB)return json({ok:false,error:"Account lookup is temporarily unavailable."},503);
 let body;try{body=await request.json()}catch{return json({ok:false,error:"Enter your username."},400)}
 const username=norm(body.username);
 if(!/^[a-z0-9._-]{3,32}$/.test(username))return json({ok:false,error:"Enter your username (3–32 letters, numbers, dots, underscores or hyphens). Email addresses cannot be used to sign in."},400);
 try{
  // Lookup must remain read-only: do not create tables or alter the users schema
  // during a public login request. Those DDL operations can race across requests
  // and turn a valid username lookup into a generic 503.
  const user=await env.DB.prepare(`SELECT u.id,u.full_name,u.email,u.phone,u.username,u.status,r.role_name,r.role_key,
      s.id AS school_id,s.name AS school_name,s.contact_email AS school_email,s.contact_phone AS school_phone,
      ss.settings_json,p.profile_photo_url AS profile_photo_url
    FROM users u JOIN user_role_assignments a ON a.user_id=u.id
    JOIN roles r ON r.id=a.role_id LEFT JOIN schools s ON s.id=a.school_id
    LEFT JOIN school_settings ss ON ss.school_id=s.id
    LEFT JOIN super_admin_profiles p ON p.user_id=u.id
    LEFT JOIN school_memberships m ON m.user_id=u.id AND m.school_id=a.school_id
    WHERE u.username_normalized=? AND u.status='active'
      AND ((a.school_id IS NULL AND r.role_key='super_admin') OR (a.school_id IS NOT NULL AND m.membership_status='active' AND s.status='active'))
    ORDER BY CASE WHEN r.role_key='super_admin' THEN 0 ELSE 1 END LIMIT 1`).bind(username).first();
  if(!user||user.status!=="active")return json({ok:false,error:"We couldn't verify that account. Check the username and try again."},404);
  let settings={};try{settings=JSON.parse(user.settings_json||"{}")}catch{}
  const meta=settings.navstar_school_meta||{},branding=settings.branding||{};
  const schoolLogo=safeImage(meta.logoUrl||meta.logo_url||meta.schoolLogoUrl||branding.logoUrl||settings.school_logo_url||settings.logoUrl);
  const isSuperAdmin=user.role_key==="super_admin";
  return json({ok:true,account:{fullName:user.full_name,username:user.username,maskedEmail:maskEmail(user.email),maskedPhone:maskPhone(user.phone),
    role:user.role_name,workspace:user.school_name||"Navstar Platform",schoolName:user.school_name||"Navstar Analytics",
    maskedSchoolEmail:maskEmail(user.school_email),maskedSchoolPhone:maskPhone(user.school_phone),
    profilePhotoUrl:safeImage(user.profile_photo_url),schoolLogoUrl:isSuperAdmin?"":schoolLogo||"/api/branding/logo",
    identityType:isSuperAdmin?"platform":"school"}});
 }catch(error){console.error("Navstar username lookup",error);return json({ok:false,error:"Account lookup is temporarily unavailable."},503)}
}

export async function onRequestPostUsernameAvailability({request,env}){
 if(!env.DB)return json({ok:false,error:"Username check is temporarily unavailable."},503);
 const actor=await getAuthenticatedSession(request,env);
 if(!actor)return json({ok:false,error:"Sign in to check username availability."},401);
 if(!actor.is_super_admin&&!actor.permissions.includes("school.users.manage"))return json({ok:false,error:"You do not have permission to check account username availability."},403);
 let body;try{body=await request.json()}catch{return json({ok:false,error:"Enter a username."},400)}
 const username=norm(body.username),exclude=String(body.excludeUserId||"").trim();
 if(!/^[a-z0-9._-]{3,32}$/.test(username))return json({ok:false,available:false,error:"Use 3–32 letters, numbers, dots, underscores or hyphens."},400);
 try{
  const found=exclude
   ? await env.DB.prepare("SELECT 1 AS found FROM users WHERE username_normalized=? AND id<>? LIMIT 1").bind(username,exclude).first()
   : await env.DB.prepare("SELECT 1 AS found FROM users WHERE username_normalized=? LIMIT 1").bind(username).first();
  return json({ok:true,available:!found,message:found?"Username already taken. Please choose another.":"Username is available."});
 }catch{return json({ok:false,error:"Could not check username availability."},503)}
}
