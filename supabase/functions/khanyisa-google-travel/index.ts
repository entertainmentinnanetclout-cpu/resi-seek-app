import {createClient} from "https://esm.sh/@supabase/supabase-js@2.79.0";
const env=(k:string)=>Deno.env.get(k)||"";
const apiKey=env("GOOGLE_MAPS_API_KEY");
const allowed=new Set(["https://www.reskonnect.org","https://reskonnect.org","capacitor://localhost","http://localhost","http://localhost:5173"]);
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const campusKey=/^(tut|tnc|tsc)-[a-z0-9-]+$/;
const norm=(v:unknown)=>String(v||"").normalize("NFKC").toLowerCase().replace(/\b(st|str)\b/g,"street").replace(/\brd\b/g,"road").replace(/\bave\b/g,"avenue").replace(/[^a-z0-9]+/g," ").trim();
const valid=(lat:number,lng:number)=>Number.isFinite(lat)&&Number.isFinite(lng)&&lat>=-35&&lat<=-22&&lng>=16&&lng<=33;
const safeAddress=(value:unknown)=>{const s=String(value||"").trim();return s.length>=12&&s.length<=300&&!/@|https?:\/\/|\b(?:whatsapp|contact|tel:|email)\b/i.test(s)?s:null;};
function value(row:any,type:string,short=false){const c=row.address_components?.find((x:any)=>x.types?.includes(type));return String(short?c?.short_name||"":c?.long_name||"");}
async function geocode(address:string,locality:string){
 const url=new URL("https://maps.googleapis.com/maps/api/geocode/json");
 url.searchParams.set("address",[address,locality,"South Africa"].filter(Boolean).join(", "));
 url.searchParams.set("components","country:ZA");
 url.searchParams.set("key",apiKey);
 const resp=await fetch(url,{signal:AbortSignal.timeout(9000),redirect:"error"});
 if(!resp.ok)throw Error("Geocoder unavailable");
 const body=await resp.json();
 if(body.status==="ZERO_RESULTS")return null;
 if(body.status!=="OK")throw Error("Geocoder not enabled or unavailable");
 const number=address.match(/^\s*(\d+[a-z]?)\b/i)?.[1]?.toLowerCase();
 const rows=(Array.isArray(body.results)?body.results:[]).filter((r:any)=>{
  const pos=r.geometry?.location||{},street=norm(value(r,"route"));
  const areas=norm(["locality","sublocality","sublocality_level_1","administrative_area_level_2","postal_town"].map(t=>value(r,t)).join(" "));
  return !r.partial_match&&r.geometry?.location_type==="ROOFTOP"&&value(r,"country",true)==="ZA"&&valid(Number(pos.lat),Number(pos.lng))&&!!number&&value(r,"street_number").toLowerCase()===number&&street.length>=4&&norm(address).includes(street)&&(!locality||areas.includes(norm(locality)));
 });
 if(rows.length!==1)return null;
 return {lat:Number(rows[0].geometry.location.lat),lng:Number(rows[0].geometry.location.lng)};
}
function classifyGoogleError(raw:unknown){
 const s=String(raw||"").toLowerCase();
 if(["application_restriction","billing_required","invalid_key","api_key_service_restriction","api_not_enabled","quota_exceeded","permission_denied","provider_error"].includes(s))return s;
 if(/referer|referrer|ip address|ip_address|ip.*blocked|http referer/.test(s))return "application_restriction";
 if(/billing|payment/.test(s))return "billing_required";
 if(/api_key_invalid|api key not valid|invalid api key|invalid key/.test(s))return "invalid_key";
 if(/api_key_service_blocked|api target|not authorized to use this api|not authorised to use this api|api restrictions/.test(s))return "api_key_service_restriction";
 if(/service_disabled|not been used|not enabled|enable it|has been disabled/.test(s))return "api_not_enabled";
 if(/quota|resource_exhausted|rate limit/.test(s))return "quota_exceeded";
 if(/permission_denied|request_denied|forbidden/.test(s))return "permission_denied";
 return "provider_error";
}
const waypoint=(p:{lat:number,lng:number})=>({location:{latLng:{latitude:p.lat,longitude:p.lng}}});
async function matrix(origins:{id:string,point:{lat:number,lng:number}}[],dest:{lat:number,lng:number},mode:"DRIVE"|"WALK"){
 const resp=await fetch("https://routes.googleapis.com/distanceMatrix/v2:computeRouteMatrix",{method:"POST",headers:{"Content-Type":"application/json","X-Goog-Api-Key":apiKey,"X-Goog-FieldMask":"originIndex,destinationIndex,status,condition,distanceMeters"},body:JSON.stringify({origins:origins.map(o=>({waypoint:waypoint(o.point)})),destinations:[{waypoint:waypoint(dest)}],travelMode:mode,...(mode==="DRIVE"?{routingPreference:"TRAFFIC_UNAWARE"}:{})}),signal:AbortSignal.timeout(11000),redirect:"error"});
 if(!resp.ok){const e=await resp.json().catch(()=>({}));throw Error(classifyGoogleError([e?.error?.status,e?.error?.message,...(Array.isArray(e?.error?.details)?e.error.details.map((x:any)=>x.reason):[])].join(" ")));}
 const rows=await resp.json();
 if(!Array.isArray(rows))throw Error("Invalid route response");
 const result=new Map<string,number>();
 for(const row of rows){const index=Number(row.originIndex??0),m=row.distanceMeters;if(Number.isInteger(index)&&origins[index]&&Number(row.destinationIndex??0)===0&&row.condition==="ROUTE_EXISTS"&&(!row.status?.code||row.status.code===0)&&typeof m==="number"&&Number.isFinite(m)&&m>0)result.set(origins[index].id,m);}
 return result;
}
Deno.serve(async(req)=>{
 const origin=req.headers.get("origin")||"";
 const preview=/^https:\/\/resi-seek(?:-[a-z0-9-]+)?-entertainmentinnanetclout-8125s-projects\.vercel\.app$/.test(origin);
 const cors={"Access-Control-Allow-Origin":allowed.has(origin)||preview?origin:"https://www.reskonnect.org","Access-Control-Allow-Headers":"authorization, apikey, x-client-info, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin","Cache-Control":"private, no-store"};
 const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
 if(req.method!=="POST")return json({error:"Method not allowed"},405);
 if(origin&&!allowed.has(origin)&&!preview)return json({error:"Origin not allowed"},403);
 const token=req.headers.get("authorization")?.replace(/^Bearer\s+/i,"")||"";
 const db=createClient(env("SUPABASE_URL"),env("SUPABASE_SERVICE_ROLE_KEY"),{auth:{persistSession:false}});

 // Restricted operational smoke test; only public campus addresses and boolean results.
 const auditToken=req.headers.get("x-resmap-cron-token")||"";
 if(auditToken){
  const secret=await db.from("adminos_scheduler_secrets").select("secret_value").eq("secret_key","resmap_geocode_worker").maybeSingle();
  const expected=String(secret.data?.secret_value||"");
  let diff=auditToken.length^expected.length;
  for(let i=0;i<expected.length;i++)diff|=(auditToken.charCodeAt(i)||0)^expected.charCodeAt(i);
  if(!expected||diff!==0)return json({error:"Unauthorized"},401);
  const b=await req.json().catch(()=>({}));
  if(b.action!=="provider_audit")return json({error:"Unsupported action"},400);
  if(!apiKey)return json({key_configured:false,geocoding:"not_configured",driving:"not_configured",walking:"not_configured"});
  const result={key_configured:true,geocoding:"failed",driving:"failed",walking:"failed"};
  try{
   const u=new URL("https://maps.googleapis.com/maps/api/geocode/json");
   u.searchParams.set("address","Staatsartillerie Road, Pretoria West, Pretoria, South Africa");u.searchParams.set("components","country:ZA");u.searchParams.set("key",apiKey);
   const resp=await fetch(u,{signal:AbortSignal.timeout(9000),redirect:"error"});const j=await resp.json();
   result.geocoding=resp.ok&&j.status==="OK"&&Array.isArray(j.results)&&j.results.length>0?"passed":classifyGoogleError([j.status,j.error_message].join(" "));
  }catch{result.geocoding="request_failed";}
  try{
   const c=await db.from("resmap_campuses").select("campus_key,latitude,longitude").in("campus_key",["tut-pretoria","tut-arts"]);
   const a=c.data?.find(x=>x.campus_key==="tut-pretoria"),b=c.data?.find(x=>x.campus_key==="tut-arts");
   if(a&&b&&valid(a.latitude,a.longitude)&&valid(b.latitude,b.longitude)){
    const origins=[{id:"public_campus",point:{lat:a.latitude,lng:a.longitude}}],dest={lat:b.latitude,lng:b.longitude};
    const r=await Promise.allSettled([matrix(origins,dest,"DRIVE"),matrix(origins,dest,"WALK")]);
    result.driving=r[0].status==="fulfilled"?(r[0].value.has("public_campus")?"passed":"no_route"):classifyGoogleError(r[0].reason?.message);
    result.walking=r[1].status==="fulfilled"?(r[1].value.has("public_campus")?"passed":"no_route"):classifyGoogleError(r[1].reason?.message);
   }
  }catch{/* No raw provider responses or credentials returned. */}
  return json(result);
 }
 const auth=await db.auth.getUser(token);
 if(auth.error||!auth.data.user||auth.data.user.is_anonymous)return json({error:"Sign in required"},401);
 if(!apiKey)return json({status:"provider_not_configured",rows:[]});
 try{
  const body=await req.json();
  const ids=Array.isArray(body.ids)?[...new Set(body.ids.map(String))]:[];
  if(ids.length<1||ids.length>8||ids.some(id=>!uuid.test(id))||!campusKey.test(String(body.campus_key)))return json({error:"Choose a campus and up to eight residences"},400);
  const budget=await db.rpc("rk_khanyisa_google_reserve",{p_user:auth.data.user.id});
  if(budget.error||budget.data!==true)return json({status:"daily_limit",rows:[]});
  const [campus,properties]=await Promise.all([
   db.from("resmap_campuses").select("id,latitude,longitude,geocode_source,address").eq("campus_key",body.campus_key).eq("is_active",true).maybeSingle(),
   db.from("residences").select("id,canonical_address,address,canonical_city,city,latitude,longitude,location_accuracy_m,location_verification_status,geocode_source").eq("is_visible",true).in("id",ids)
  ]);
  if(campus.error||properties.error||!campus.data)return json({status:"campus_unavailable",rows:[]});
  const c=campus.data;
  let dest=null;
  if(String(c.geocode_source||"").startsWith("tut_")&&valid(c.latitude,c.longitude))dest={lat:c.latitude,lng:c.longitude};
  else {const a=safeAddress(c.address);if(a)dest=await geocode(a,"");}
  if(!dest)return json({status:"campus_review",rows:[]});
  const resolved=await Promise.allSettled((properties.data||[]).map(async r=>{
   // Use independent field-confirmed pins only. Other addresses are resolved live,
   // without persisting Google coordinates, place names, distances or route content.
   if(r.location_verification_status==="manual_verified"&&Number(r.location_accuracy_m)<=100&&valid(r.latitude,r.longitude)&&!/google/i.test(String(r.geocode_source)))return {id:r.id,point:{lat:r.latitude,lng:r.longitude}};
   const a=safeAddress(r.canonical_address||r.address);
   if(!a)return null;
   const point=await geocode(a,String(r.canonical_city||r.city||""));
   return point?{id:r.id,point}:null;
  }));
  const origins=resolved.flatMap(r=>r.status==="fulfilled"&&r.value?[r.value]:[]);
  if(!origins.length)return json({status:"address_review",rows:[]});
  const routes=await Promise.allSettled([matrix(origins,dest,"DRIVE"),matrix(origins,dest,"WALK")]);
  if(routes.every(r=>r.status==="rejected"))return json({status:"provider_unavailable",rows:[]});
  const drive=routes[0].status==="fulfilled"?routes[0].value:new Map<string,number>();
  const walk=routes[1].status==="fulfilled"?routes[1].value:new Map<string,number>();
  const rows=origins.map(o=>({id:o.id,drive_m:drive.get(o.id)??null,walk_m:walk.get(o.id)??null}));
  return json({status:"ok",rows,provider:"Google Maps"});
 }catch{return json({status:"provider_unavailable",rows:[]});}
});
