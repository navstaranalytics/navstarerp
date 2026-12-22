import {getAuthenticatedSession} from "./auth.js";
const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
export async function onRequestGet({request,env}){
 if(!env.DB)return json({ok:false,error:"Database connection is unavailable."},503);
 const user=await getAuthenticatedSession(request,env);
 if(!user?.school_id)return json({ok:false,error:"School sign-in is required."},401);
 if(!user.permissions?.includes("*")&&!user.permissions?.includes("learners.view"))return json({ok:false,error:"You do not have permission to view parent and guardian records."},403);
 try{
  const rows=await env.DB.prepare("SELECT g.id,g.title,g.full_name,g.phone,g.email,g.relationship,g.national_id,g.occupation,g.postal_address,g.is_primary,lg.learner_id,lg.is_primary AS learner_link_primary,l.admission_number,l.first_name,l.middle_name,l.last_name FROM learner_guardians lg JOIN guardians g ON g.id=lg.guardian_id AND g.school_id=? JOIN learners l ON l.id=lg.learner_id AND l.school_id=g.school_id WHERE g.school_id=? ORDER BY g.full_name,l.last_name,l.first_name LIMIT 5000").bind(user.school_id,user.school_id).all();
  return json({ok:true,records:(rows.results||[]).map(x=>({...x,learner_name:[x.first_name,x.middle_name,x.last_name].filter(Boolean).join(" ")}))});
 }catch(error){console.error("Navstar guardian directory",error);return json({ok:false,error:"Parent and guardian records could not be loaded."},500)}
}
