import {createClient} from "npm:@supabase/supabase-js@2.86.2";
const H={"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type"};
const json=(v:unknown,status=200)=>new Response(JSON.stringify(v),{status,headers:H});
const uuid=(x:unknown):x is string=>typeof x==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(x);
const email=(x:unknown):x is string=>typeof x==="string"&&x.length<=254&&/^[^\s@<>;,]+@[^\s@<>;,]+\.[^\s@<>;,]+$/.test(x);
const b64=(s:string)=>{const a=new TextEncoder().encode(s);let b="";for(let i=0;i<a.length;i+=8192)b+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(b);};
const subject="ResKonnect | Youth Entrepreneurship & Innovation Seminar";
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:H});
 if(req.method!=="POST")return json({error:"Method not allowed"},405);
 const token=(req.headers.get("authorization")||"").match(/^Bearer\s+(.+)$/i)?.[1];
 if(!token)return json({error:"Sign in to ResKonnect"},401);
 const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 if(!url||!key)return json({error:"Email service unavailable"},503);
 const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:login,error:loginError}=await db.auth.getUser(token);
 if(loginError||!login.user)return json({error:"Session expired"},401);
 const actor=login.user.id;
 const {data:roles,error:roleError}=await db.from("user_roles").select("role").eq("user_id",actor).eq("role","admin");
 if(roleError||!roles?.length)return json({error:"Only authorised administrators may send seminar emails"},403);
 let input:any;try{input=await req.json();}catch{return json({error:"Invalid request"},400);}
 if(!input||!["preview","send"].includes(input.action)||!uuid(input.registration_id)||typeof input.message!=="string")return json({error:"Invalid email request"},400);
 const purpose=typeof input.purpose==="string"?input.purpose:"response";
 if(!["response","invitation","reminder","followup"].includes(purpose))return json({error:"Invalid email purpose"},400);
 const note=input.message.replace(/\r/g,"").replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g,"").trim();
 if(note.length<8||note.length>2500)return json({error:"Message must contain 8 to 2500 characters"},400);
 const {data:r,error:rError}=await db.from("seminar_registrations").select("id,full_name,email,contact_consent,status,attendance").eq("id",input.registration_id).maybeSingle();
 if(rError||!r||!r.contact_consent||!email(r.email))return json({error:"No eligible registration found"},404);
 if(purpose!=="response"&&r.status==="closed")return json({error:"Registration is closed"},409);
 if(purpose==="reminder"){const now=Date.now(),start=Date.parse("2026-12-10T18:15:00+02:00");if(now<start-86400000||now>=start)return json({error:"Reminder window is not open"},409);const {data:invited,error:inviteError}=await db.from("seminar_email_attempts").select("id").eq("registration_id",r.id).eq("purpose","invitation").eq("delivery_status","sent").limit(1);if(inviteError||!invited?.length)return json({error:"No confirmed invitation"},409);}
 if(purpose==="followup"&&(Date.now()<Date.parse("2026-12-10T19:45:00+02:00")||r.attendance!=="attended"))return json({error:"Follow-up is restricted to recorded attendees after the event"},409);
 const recipient=r.email,name=String(r.full_name).replace(/[\r\n<>]/g," ").slice(0,120);
 let joining="";
 if(["invitation","reminder"].includes(purpose)){
  if(Date.now()>=Date.parse("2026-12-10T18:15:00+02:00"))return json({error:"Seminar registration has closed"},409);
  const {data:settings,error:settingsError}=await db.from("seminar_launch_settings").select("teams_url").eq("id","youth-2026").single();
  try{const u=new URL(settings?.teams_url||"");if(settingsError||u.protocol!=="https:"||u.username||u.password||!["teams.microsoft.com","teams.live.com"].includes(u.hostname)||!/^\/(l\/meetup-join\/|meet\/)/.test(u.pathname))throw Error();joining=u.href;}catch{return json({error:"Configure a valid Microsoft Teams joining link first"},409);}
 }
 const body=["Hello "+name+",","",note,...(joining?["","Join Microsoft Teams: "+joining,"Thursday, 10 December 2026 · 18:15–19:45 SAST"]:[]),"","Kind regards,","ResKonnect & Start to Up Innovations","Youth Entrepreneurship and Innovation Seminar","This is a service message about your seminar registration."].join("\n");
 const hint=recipient.slice(0,2)+"***@"+recipient.split("@")[1];
 const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify([actor,recipient,purpose,subject,body])));
 const preview_hash=Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,"0")).join("");
 if(input.action==="preview")return json({subject,body,recipient_hint:hint,preview_hash});
 if(purpose!=="response"&&input.preview_hash!==preview_hash)return json({error:"Message or meeting details changed. Preview again before sending."},409);
 if(!uuid(input.idempotency_key))return json({error:"Invalid send request ID"},400);
 const {data:conn,error:ce}=await db.from("landlord_gmail_connections").select("enabled").eq("user_id",actor).maybeSingle();
 if(ce||!conn?.enabled)return json({error:"Connect Gmail in the existing Email & Gmail settings before sending"},409);
 const since=new Date(Date.now()-86400000).toISOString();
 const [normal,seminar,recent]=await Promise.all([db.from("reskonnect_outbound_emails").select("id",{count:"exact",head:true}).eq("actor_user_id",actor).gte("created_at",since),db.from("seminar_email_attempts").select("id",{count:"exact",head:true}).eq("actor_user_id",actor).gte("created_at",since),db.from("seminar_email_attempts").select("id").eq("registration_id",r.id).in("delivery_status",["sending","sent","unknown"]).gte("created_at",new Date(Date.now()-60000).toISOString()).limit(1)]);
 if(normal.error||seminar.error||recent.error)return json({error:"Unable to check sending limits"},503);
 if((normal.count||0)+(seminar.count||0)>=80||(seminar.count||0)>=20)return json({error:"Daily email safety limit reached"},429);
 if(purpose!=="response"){const {data:already,error:ae}=await db.from("seminar_email_attempts").select("id").eq("registration_id",r.id).eq("purpose",purpose).in("delivery_status",["sent","sending","unknown"]).limit(1);if(ae)return json({error:"Cannot verify invitation history"},503);if(already?.length)return json({error:"This message type has already been sent or is pending"},409);}
 if(recent.data?.length)return json({error:"Recent email attempt found; review history"},409);
 const {data:a,error:ae}=await db.from("seminar_email_attempts").insert({registration_id:r.id,actor_user_id:actor,idempotency_key:input.idempotency_key,subject,purpose,delivery_status:"sending"}).select("id").single();
 if(ae||!a)return json({error:"Email already attempted or pending; review history"},409);
 const mark=async(status:string,code:string)=>{await db.from("seminar_email_attempts").update({delivery_status:status,failure_code:code}).eq("id",a.id);};
 const {data:refresh,error:se}=await db.rpc("gmail_get_connection_secret",{p_user_id:actor});
 if(se||!refresh){await mark("failed","token_unavailable");return json({error:"Reconnect Gmail"},409);}
 const clientId=Deno.env.get("GOOGLE_GMAIL_CLIENT_ID"),clientSecret=Deno.env.get("GOOGLE_GMAIL_CLIENT_SECRET");
 if(!clientId||!clientSecret){await mark("failed","oauth_config");return json({error:"Gmail configuration unavailable"},503);}
 let access:string;try{const res=await fetch("https://oauth2.googleapis.com/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({client_id:clientId,client_secret:clientSecret,refresh_token:refresh,grant_type:"refresh_token"}),signal:AbortSignal.timeout(15000)});if(!res.ok)throw Error();access=(await res.json()).access_token;if(!access)throw Error();}catch{await mark("failed","oauth_failed");return json({error:"Gmail authorization failed; reconnect before retrying"},502);}
 const mime="To: "+recipient+"\r\nSubject: =?UTF-8?B?"+b64(subject)+"?=\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n"+(b64(body).match(/.{1,76}/g)||[]).join("\r\n")+"\r\n";
 let response:Response;
 try{response=await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send",{method:"POST",headers:{Authorization:"Bearer "+access,"Content-Type":"application/json"},body:JSON.stringify({raw:b64(mime).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/g,"")}),signal:AbortSignal.timeout(15000)});}catch{await mark("unknown","delivery_uncertain");return json({error:"Delivery uncertain; check Gmail Sent before retrying"},502);}
 if(!response.ok){await mark(response.status>=500?"unknown":"failed","gmail_http_"+response.status);return json({error:response.status>=500?"Delivery uncertain; review Gmail Sent":"Gmail rejected the email"},502);}
 let providerId:string|null=null;try{providerId=(await response.json()).id||null;}catch{}
 const {error:saveError}=await db.from("seminar_email_attempts").update({delivery_status:"sent",provider_message_id:providerId,sent_at:new Date().toISOString()}).eq("id",a.id);
 if(saveError)return json({error:"Gmail accepted the message but history could not be updated; do not retry"},503);
 await db.from("landlord_gmail_connections").update({last_used_at:new Date().toISOString()}).eq("user_id",actor);
 return json({sent:true,email_id:a.id,recipient_hint:hint});
});
