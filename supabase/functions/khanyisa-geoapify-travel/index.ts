import {createClient} from "https://esm.sh/@supabase/supabase-js@2.79.0";
const env=(k:string)=>Deno.env.get(k)||"";
const apiKey=env("GEOAPIFY_API_KEY");
const allowed=new Set(["https://www.reskonnect.org","https://reskonnect.org","capacitor://localhost","http://localhost","http://localhost:5173"]);
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const campusKey=/^(tut|tnc|tsc)-[a-z0-9-]+$/;
const norm=(v:unknown)=>String(v||"").normalize("NFKC").toLowerCase().replace(/\b(st|str)\b/g,"street").replace(/\brd\b/g,"road").replace(/\bave\b/g,"avenue").replace(/[^a-z0-9]+/g," ").trim();
const valid=(lat:number,lng:number)=>Number.isFinite(lat)&&Number.isFinite(lng)&&lat>=-35&&lat<=-22&&lng>=16&&lng<=33;
const safeAddress=(value:unknown)=>{const s=String(value||"").trim();return s.length>=12&&s.length<=300&&!/@|https?:\/\/|\b(?:whatsapp|contact|tel:|email)\b|(?:\+27|0)[\s-]*\d(?:[\s-]*\d){8,}/i.test(s)?s:null;};

type Point={lat:number,lng:number};
type Mode="drive"|"walk"|"bicycle";
type RouteEvidence={distance_m:number;duration_s:number|null};
function routeEvidence(cell:any):RouteEvidence|null{
 if(!cell||typeof cell.distance!=="number"||!Number.isFinite(cell.distance)||cell.distance<=0)return null;
 const duration=typeof cell.time==="number"&&Number.isFinite(cell.time)&&cell.time>0?cell.time:null;
 return {distance_m:cell.distance,duration_s:duration};
}
function providerError(status:number){return status===401||status===403?"key_restricted_or_invalid":status===429?"quota_or_rate_limit":status>=500?"provider_unavailable":"provider_http_"+status;}
async function geocodeResults(address:string,locality:string){
 const url=new URL("https://api.geoapify.com/v1/geocode/search");
 const parts=[address];if(locality&&!norm(address).includes(norm(locality)))parts.push(locality);if(!norm(address).includes("south africa"))parts.push("South Africa");
 url.searchParams.set("text",parts.join(", "));
 url.searchParams.set("filter","countrycode:za");url.searchParams.set("bias","countrycode:none");
 url.searchParams.set("format","json");url.searchParams.set("limit","5");url.searchParams.set("apiKey",apiKey);
 const resp=await fetch(url,{signal:AbortSignal.timeout(9000),redirect:"error"});
 if(!resp.ok)throw Error(providerError(resp.status));
 const body=await resp.json();if(!Array.isArray(body.results))throw Error("invalid_geocoder_response");return body.results;
}
async function geocode(address:string,locality:string):Promise<Point|null>{
 const results=await geocodeResults(address,locality);
 const number=address.match(/^\s*(\d+[a-z]?)\b/i)?.[1]?.toLowerCase();
 const rows=results.filter((r:any)=>{
  const street=norm(r.street),areas=norm([r.city,r.town,r.village,r.suburb,r.district,r.county,r.municipality].filter(Boolean).join(" "));
  return r.country_code==="za"&&valid(r.lat,r.lon)&&["building","amenity"].includes(r.result_type)&&!!number&&String(r.housenumber||"").toLowerCase()===number&&street.length>=4&&norm(address).includes(street)&&(!locality||areas.includes(norm(locality)))&&Number(r.rank?.confidence)>=0.95&&["full_match","match_by_building"].includes(r.rank?.match_type)&&Number(r.rank?.confidence_building_level??1)>=0.95;
 });
 const distinct=[...new Map(rows.map((r:any)=>[r.lat+","+r.lon,r])).values()] as any[];
 if(distinct.length!==1)return null;
 return {lat:distinct[0].lat,lng:distinct[0].lon};
}
async function matrix(origins:{id:string,point:Point}[],dest:Point,mode:Mode){
 const url=new URL("https://api.geoapify.com/v1/routematrix");url.searchParams.set("apiKey",apiKey);
 const resp=await fetch(url,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({mode,sources:origins.map(o=>({location:[o.point.lng,o.point.lat]})),targets:[{location:[dest.lng,dest.lat]}]}),signal:AbortSignal.timeout(11000),redirect:"error"});
 if(!resp.ok)throw Error(providerError(resp.status));
 const body=await resp.json();const grid=body.sources_to_targets;
 if(!Array.isArray(grid))throw Error("invalid_matrix_response");
 const result=new Map<string,RouteEvidence>();
 const snapOk=(p:Point,matched:any)=>{
  if(!Array.isArray(matched)||matched.length!==2||!valid(matched[1],matched[0]))return false;
  const rad=Math.PI/180,dlat=(p.lat-matched[1])*rad,dlng=(p.lng-matched[0])*rad;
  const h=Math.sin(dlat/2)**2+Math.cos(p.lat*rad)*Math.cos(matched[1]*rad)*Math.sin(dlng/2)**2;
  return 6371000*2*Math.asin(Math.sqrt(Math.min(1,h)))<=100;
 };
 if(!snapOk(dest,body.targets?.[0]?.location))return result;
 for(let i=0;i<grid.length;i++){
  const cell=grid[i]?.[0];const idx=cell?.source_index??i;
  const evidence=routeEvidence(cell);
  if(evidence&&Number.isInteger(idx)&&origins[idx]&&snapOk(origins[idx].point,body.sources?.[idx]?.location)&&(cell?.target_index??0)===0)result.set(origins[idx].id,evidence);
 }
 return result;
}
const category=(r:PromiseSettledResult<Map<string,RouteEvidence>>)=>r.status==="fulfilled"?(r.value.get("public_campus")?.duration_s!=null?"passed":r.value.has("public_campus")?"duration_unavailable":"no_route"):(String(r.reason?.message||"").match(/^(key_restricted_or_invalid|quota_or_rate_limit|provider_unavailable|provider_http_\d+|invalid_matrix_response)$/)?.[0]||"request_failed");
Deno.serve(async(req)=>{
 const origin=req.headers.get("origin")||"";
 const preview=/^https:\/\/(?:resi-seek(?:-app)?|reskonnect(?:-hub)?)(?:-[a-z0-9-]+)?-entertainmentinnanetclout-8125s-projects\.vercel\.app$/.test(origin);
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
  if(!["provider_audit","property_route_audit"].includes(b.action))return json({error:"Unsupported action"},400);
  if(!apiKey)return json({provider:"Geoapify",key_configured:false,geocoding:"not_configured",driving:"not_configured",walking:"not_configured",cycling:"not_configured"});
  if(b.action==="property_route_audit"){
   // A bounded operational check against actual published listings; never output addresses, pins or IDs.
   const report={provider:"Geoapify",sampled:0,building_matches:0,street_only_or_unverified:0,geocoder_errors:0,drive:0,walk:0,bike:0,route_errors:0};
   const [props,camp]=await Promise.all([db.from("residences").select("id,canonical_address,address,canonical_city,city").eq("is_visible",true).eq("is_spotlight",true).order("id").limit(8),db.from("resmap_campuses").select("latitude,longitude").eq("campus_key","tut-pretoria").eq("is_active",true).maybeSingle()]);
   if(props.error||camp.error||!camp.data||!valid(camp.data.latitude,camp.data.longitude))return json({status:"audit_unavailable"},503);
   report.sampled=props.data?.length||0;
   const resolved=await Promise.allSettled((props.data||[]).map(async r=>{const a=safeAddress(r.canonical_address||r.address);if(!a)return null;const point=await geocode(a,String(r.canonical_city||r.city||""));return point?{id:r.id,point}:null;}));
   report.geocoder_errors=resolved.filter(r=>r.status==="rejected").length;
   const origins=resolved.flatMap(r=>r.status==="fulfilled"&&r.value?[r.value]:[]);
   report.building_matches=origins.length;report.street_only_or_unverified=report.sampled-report.building_matches-report.geocoder_errors;
   if(origins.length){const dest={lat:camp.data.latitude,lng:camp.data.longitude};const routes=await Promise.allSettled([matrix(origins,dest,"drive"),matrix(origins,dest,"walk"),matrix(origins,dest,"bicycle")]);for(const [i,mode] of ["drive","walk","bike"].entries()){const item=routes[i];if(item.status==="fulfilled")report[mode as "drive"|"walk"|"bike"]=[...item.value.values()].filter(r=>r.duration_s!==null).length;else report.route_errors++;}}
   return json(report);
  }
  const result={provider:"Geoapify",key_configured:true,geocoding:"failed",driving:"failed",walking:"failed",cycling:"failed",property_level_geocoding:"not_tested",sample_routes:{} as Record<string,RouteEvidence|null>};
  try{
   const rows=await geocodeResults("24 Du Toit Street, Pretoria, Gauteng","");
   result.geocoding=rows.some((r:any)=>r.country_code==="za"&&valid(r.lat,r.lon))?"passed":"no_result";
   result.property_level_geocoding=await geocode("24 Du Toit Street, Pretoria, Gauteng","Pretoria")?"passed":"review_required";
  }catch(e){result.geocoding=String((e as Error).message).match(/^(key_restricted_or_invalid|quota_or_rate_limit|provider_unavailable|provider_http_\d+|invalid_geocoder_response)$/)?.[0]||"request_failed";}
  try{
   const c=await db.from("resmap_campuses").select("campus_key,latitude,longitude").in("campus_key",["tut-pretoria","tut-arts"]);
   const a=c.data?.find(x=>x.campus_key==="tut-pretoria"),b=c.data?.find(x=>x.campus_key==="tut-arts");
   if(a&&b&&valid(a.latitude,a.longitude)&&valid(b.latitude,b.longitude)){
    const origins=[{id:"public_campus",point:{lat:a.latitude,lng:a.longitude}}],dest={lat:b.latitude,lng:b.longitude};
    const r=await Promise.allSettled([matrix(origins,dest,"drive"),matrix(origins,dest,"walk"),matrix(origins,dest,"bicycle")]);
    result.driving=category(r[0]);result.walking=category(r[1]);result.cycling=category(r[2]);
    for(const [i,mode] of ["drive","walk","bike"].entries()){const item=r[i];result.sample_routes[mode]=item.status==="fulfilled"?item.value.get("public_campus")??null:null;}
   }
  }catch{/* Return categories only. */}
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
   // without persisting provider coordinates, place names, distances or route content.
   if(r.location_verification_status==="manual_verified"&&typeof r.location_accuracy_m==="number"&&r.location_accuracy_m>=0&&r.location_accuracy_m<=100&&valid(r.latitude,r.longitude)&&!/google/i.test(String(r.geocode_source)))return {id:r.id,point:{lat:r.latitude,lng:r.longitude}};
   const a=safeAddress(r.canonical_address||r.address);
   if(!a)return null;
   const point=await geocode(a,String(r.canonical_city||r.city||""));
   return point?{id:r.id,point}:null;
  }));
  const origins=resolved.flatMap(r=>r.status==="fulfilled"&&r.value?[r.value]:[]);
  if(!origins.length)return json({status:resolved.some(r=>r.status==="rejected")?"provider_unavailable":"address_review",rows:[]});
  const routes=await Promise.allSettled([matrix(origins,dest,"drive"),matrix(origins,dest,"walk"),matrix(origins,dest,"bicycle")]);
  if(routes.every(r=>r.status==="rejected"))return json({status:"provider_unavailable",rows:[]});
  const drive=routes[0].status==="fulfilled"?routes[0].value:new Map<string,RouteEvidence>();
  const walk=routes[1].status==="fulfilled"?routes[1].value:new Map<string,RouteEvidence>();
  const bike=routes[2].status==="fulfilled"?routes[2].value:new Map<string,RouteEvidence>();
  const rows=origins.map(o=>({id:o.id,drive_m:drive.get(o.id)?.distance_m??null,walk_m:walk.get(o.id)?.distance_m??null,bike_m:bike.get(o.id)?.distance_m??null,drive_s:drive.get(o.id)?.duration_s??null,walk_s:walk.get(o.id)?.duration_s??null,bike_s:bike.get(o.id)?.duration_s??null}));
  return json({status:"ok",rows,provider:"Geoapify"});
 }catch{return json({status:"provider_unavailable",rows:[]});}
});
