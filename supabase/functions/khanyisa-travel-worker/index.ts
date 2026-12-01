import {createClient} from "https://esm.sh/@supabase/supabase-js@2.79.0";
const env=(key:string)=>Deno.env.get(key)||"";
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
function dedicated(value:string,blocked:string[]){try{const url=new URL(value);return url.protocol==="https:"&&!blocked.includes(url.hostname.toLowerCase())?url:null;}catch{return null;}}
const geo=dedicated(env("KHANYRA_GEOCODER_URL"),["nominatim.openstreetmap.org"]);
const routing=dedicated(env("KHANYRA_ROUTING_BASE_URL"),["routing.openstreetmap.de","router.project-osrm.org","test.project-osrm.org"]);
const point=(lat:number,lon:number)=>Number.isFinite(lat)&&Number.isFinite(lon)&&lat>=-35&&lat<=-22&&lon>=16&&lon<=33;
const normalize=(s:unknown)=>String(s||"").normalize("NFKC").toLowerCase().replace(/\b(st|str)\b/g,"street").replace(/\brd\b/g,"road").replace(/\bave\b/g,"avenue").replace(/[^a-z0-9]+/g," ").trim();
const authHeaders=(key:string)=>({"User-Agent":"ResKonnect-Khanyisa/1.0 (+https://www.reskonnect.org)",...(env(key)?{Authorization:"Bearer "+env(key)}:{})});
async function checkedFetch(url:URL,key:string){const r=await fetch(url,{headers:authHeaders(key),signal:AbortSignal.timeout(12000),redirect:"error"});if(!r.ok)throw Error("Provider HTTP "+r.status);return await r.json();}
function equalSecret(a:string,b:string){if(!a||a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0;}
function must(r:any){if(r.error)throw Error(r.error.message);return r.data;}
const current=()=>new Date().toISOString();
async function geoJob(db:any){
 const j=must(await db.rpc("rk_khanyisa_claim_geocode"))?.[0];if(!j)return "empty";
 const table=j.entity_type==="campus"?"resmap_campuses":"residences";
 const finish=async(status:string,reason:string|null)=>must(await db.from("rk_khanyisa_geocode_jobs").update({status,reason,updated_at:current(),available_at:new Date(Date.now()+3600000).toISOString()}).eq("entity_type",j.entity_type).eq("entity_id",j.entity_id));
 try{
  const row=must(await db.from(table).select(j.entity_type==="campus"?"id,name,address,search_query":"id,name,address,canonical_address,canonical_city,city,province,is_visible").eq("id",j.entity_id).maybeSingle());
  if(!row||(j.entity_type==="residence"&&!row.is_visible)){await finish("review","Entity unavailable");return "review";}
  const address=String(row.canonical_address||row.address||"").trim();
  const locality=String(row.canonical_city||row.city||"").trim();
  // The provider receives property street address only, not landlord contacts or student data.
  if(!address||address.length<12){await finish("review","Address incomplete");return "review";}
  const url=new URL("search",geo!.href.endsWith("/")?geo!.href:geo!.href+"/");
  url.searchParams.set("format","jsonv2");url.searchParams.set("addressdetails","1");url.searchParams.set("countrycodes","za");url.searchParams.set("limit","5");
  url.searchParams.set("q",[address,locality,row.province,"South Africa"].filter(Boolean).join(", "));
  const results=await checkedFetch(url,"KHANYRA_GEOCODER_TOKEN");
  const number=address.match(/^\s*(\d+[a-z]?)\b/i)?.[1]?.toLowerCase();
  // Require a matching house number and full street name, an address-level feature,
  // and matching locality when supplied. Campus conflicts require human review.
  const candidates=(Array.isArray(results)?results:[]).filter((x:any)=>{
   const a=x.address||{},street=normalize(a.road||a.pedestrian||a.residential||a.footway),house=String(a.house_number||"").toLowerCase();
   const city=normalize([a.city,a.town,a.village,a.suburb,a.municipality,a.city_district,a.county].filter(Boolean).join(" "));
   const exact=["house","building","apartments","residential","dormitory","university","college","school","entrance"].includes(String(x.type||""))&&(x.addresstype==="building"||x.addresstype==="house"||x.category==="building"||x.class==="building"||!!house);
   return point(Number(x.lat),Number(x.lon))&&a.country_code==="za"&&exact&&!!number&&house===number&&street.length>=5&&normalize(address).includes(street)&&(!locality||city.includes(normalize(locality)));
  });
  if(candidates.length!==1||j.entity_type==="campus"){await finish("review",j.entity_type==="campus"?"Campus pin requires authorised verification":"No unique property-level address match");return "review";}
  const x=candidates[0];
  // Automated property-address match remains geocoded; never marks owner/manual verified.
  must(await db.from("residences").update({latitude:Number(x.lat),longitude:Number(x.lon),geocode_status:"mapped",geocode_source:"khanyra_dedicated_geocoder",location_verification_status:"geocoded",location_accuracy_m:100,geocoded_at:current(),geocode_query:address,geocoder_display_name:String(x.display_name||"").slice(0,400)}).eq("id",j.entity_id));
  await finish("confirmed",null);return "confirmed";
 }catch{await finish(j.attempts>=3?"review":"retry","Geocoder unavailable or rejected result");return "retry";}
}
async function routeJob(db:any){
 const j=must(await db.rpc("rk_khanyisa_claim_route"))?.[0];if(!j)return "empty";
 const key={residence_id:j.residence_id,campus_id:j.campus_id,mode:j.mode};
 const finish=async(status:string,reason:string|null)=>must(await db.from("rk_khanyisa_route_jobs").update({status,reason,updated_at:current(),available_at:new Date(Date.now()+3600000).toISOString()}).match(key));
 try{
  const r=must(await db.from("residences").select("id,is_visible,latitude,longitude,location_verification_status,location_accuracy_m,geocode_source").eq("id",j.residence_id).maybeSingle());
  const c=must(await db.from("resmap_campuses").select("id,is_active,latitude,longitude,geocode_source").eq("id",j.campus_id).maybeSingle());
  if(!r?.is_visible||!c?.is_active||r.latitude!==j.origin_lat||r.longitude!==j.origin_lng||c.latitude!==j.destination_lat||c.longitude!==j.destination_lng||!point(r.latitude,r.longitude)||!point(c.latitude,c.longitude)||String(c.geocode_source||"").includes("provisional")||Number(r.location_accuracy_m||9999)>100||!(["manual_verified","google_maps_verified"].includes(r.location_verification_status)||(r.location_verification_status==="geocoded"&&r.geocode_source==="khanyra_dedicated_geocoder"))){await finish("review","Location no longer eligible");return "review";}
  const endpoint=j.mode==="walk"?"routed-foot":j.mode==="bike"?"routed-bike":"routed-car";
  const url=new URL(endpoint+"/route/v1/driving/"+j.origin_lng+","+j.origin_lat+";"+j.destination_lng+","+j.destination_lat,routing!.href.endsWith("/")?routing!.href:routing!.href+"/");
  url.searchParams.set("overview","false");url.searchParams.set("steps","false");url.searchParams.set("alternatives","false");
  const data=await checkedFetch(url,"KHANYRA_ROUTING_TOKEN");
  const meters=Number(data?.routes?.[0]?.distance),waypoints=data?.waypoints;
  if(data?.code!=="Ok"||!Number.isFinite(meters)||meters<=0||!Array.isArray(waypoints)||waypoints.length!==2||waypoints.some((w:any)=>!Number.isFinite(Number(w.distance))||Number(w.distance)>100)){await finish("review","No route or endpoint snap exceeds 100 m");return "review";}
  must(await db.from("rk_campus_route_evidence").upsert({...key,distance_m:Math.ceil(meters),origin_lat:j.origin_lat,origin_lng:j.origin_lng,destination_lat:j.destination_lat,destination_lng:j.destination_lng,provider:"dedicated_osrm/"+endpoint,measured_at:current()}));
  await finish("confirmed",null);return "confirmed";
 }catch{await finish(j.attempts>=3?"review":"retry","Routing service unavailable");return "retry";}
}
Deno.serve(async(req)=>{
 if(req.method!=="POST")return json({error:"Method not allowed"},405);
 const db=createClient(env("SUPABASE_URL"),env("SUPABASE_SERVICE_ROLE_KEY"),{auth:{persistSession:false}});
 const secret=await db.from("adminos_scheduler_secrets").select("secret_value").eq("secret_key","resmap_geocode_worker").maybeSingle();
 if(!equalSecret(req.headers.get("x-resmap-cron-token")||"",String(secret.data?.secret_value||"")))return json({error:"Unauthorized"},401);
 try{
  const body=await req.json().catch(()=>({}));
  const providers={geocoder_configured:!!geo,routing_configured:!!routing};
  if(body.action==="audit")return json({ok:true,...providers});
  if(!geo&&!routing)return json({ok:true,...providers,status:"blocked_provider_configuration"});
  const results:any={...providers};
  if(geo)results.geocode=await geoJob(db);
  results.seed=must(await db.rpc("rk_khanyisa_seed_travel_jobs"));
  if(routing)results.route=await routeJob(db);
  return json({ok:true,...results});
 }catch{return json({error:"Travel worker failed; inspect protected job status"},503);}
});