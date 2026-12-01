import {useEffect,useRef,useState,type FormEvent} from "react";
import {Link,useSearchParams} from "react-router-dom";
import {ArrowLeft,ArrowUp,Building2,MapPin,Sparkles,ShieldCheck} from "lucide-react";
import SEO from "@/components/SEO";
import DashboardLayout from "@/components/DashboardLayout";
import {supabase} from "@/integrations/supabase/client";
import {useAuth} from "@/contexts/AuthContext";


const campuses=[
 ["tut-pretoria","TUT Pretoria West","pretoria west","pretoria main","main campus"],
 ["tut-arcadia","TUT Arcadia","arcadia"],["tut-arts","TUT Arts","arts campus","arts"],
 ["tut-ga-rankuwa","TUT Ga-Rankuwa","ga rankuwa","garankuwa"],
 ["tut-sosh-north","TUT Soshanguve North","soshanguve north","sosh north"],
 ["tut-sosh-south","TUT Soshanguve South","soshanguve south","sosh south"],
 ["tut-emalahleni","TUT eMalahleni","emalahleni","witbank"],
 ["tut-mbombela","TUT Mbombela","mbombela","nelspruit"],["tut-polokwane","TUT Polokwane","polokwane"],
 ["tnc-pretoria","TNC Pretoria / Arcadia","pretoria","arcadia"],
 ["tnc-mamelodi","TNC Mamelodi","mamelodi"],["tnc-rosslyn","TNC Rosslyn","rosslyn"],
 ["tnc-sosh-north","TNC Soshanguve North","soshanguve north","sosh north"],
 ["tnc-sosh-south","TNC Soshanguve South","soshanguve south","sosh south"],
 ["tnc-temba","TNC Temba","temba","hammanskraal"],
 ["tsc-pretoria-west","TSC Pretoria West","pretoria west"],["tsc-atteridgeville","TSC Atteridgeville","atteridgeville"],
 ["tsc-centurion","TSC Centurion","centurion"],["tsc-odi","TSC Odi","odi","mabopane"]
] as const;
type TravelMode="walk"|"drive"|"bike";
function travelIntent(raw:string,selected:string){
 const normalized=raw.toLowerCase().replace(/-/g," ").replace(/\s+/g," ");
 const institution=/\b(tnc|tshwane north)\b/.test(normalized)?"tnc":/\b(tsc|tshwane south)\b/.test(normalized)?"tsc":/\b(tut|tshwane university of technology)\b/.test(normalized)?"tut":"";
 // An unqualified place remains a location search, not an inferred institution.
 const auto=institution?campuses.filter(c=>c[0].startsWith(institution+"-")).flatMap(c=>c.slice(2).map(a=>({key:c[0],alias:a}))).sort((a,b)=>b.alias.length-a.alias.length).find(a=>normalized.includes(a.alias)):undefined;
 const key=auto?.key||selected||"";
 const campus=campuses.find(c=>c[0]===key);
 const mode:TravelMode=/\b(cycling|bicycle|bike|e scooter)\b/.test(normalized)?"bike":/\b(shuttle|taxi|drive|driving|car|transport|e hailing)\b/.test(normalized)?"drive":"walk";
 const km=normalized.match(/\b(?:within|under|below|up to|less than|max(?:imum)?)\s*(\d+(?:\.\d+)?)\s*(?:km|kilometres?|kilometers?)\b/);
 const mins=normalized.match(/\b(?:within|under|below|up to|less than|max(?:imum)?)\s*(\d+)\s*(?:min(?:ute)?s?)\b/);
 let rest=raw.replace(/\b(?:within|under|below|up to|less than|max(?:imum)?)\s*\d+(?:\.\d+)?\s*(?:km|kilometres?|kilometers?|min(?:ute)?s?)\b/gi," ");
 if(campus){
  for(const a of [...campus.slice(2)].sort((a,b)=>b.length-a.length))rest=rest.replace(new RegExp("\\b"+a.replace(/ /g,"[ -]+")+"\\b","gi")," ");
  rest=rest.replace(/\b(tut|tnc|tsc|tshwane university of technology|tshwane north(?: tvet college)?|tshwane south(?: tvet college)?)\b/gi," ");
 }
 rest=rest.replace(/\b(?:walking|walk|driving|drive|cycling|bicycle|bike|minutes?|mins?|kilometres?|kilometers?|closest|nearest|proximity)\b/gi," ");
 // A transport mode is not automatically a requirement for landlord-provided transport.
 if(/\b(?:by|via)\s+(?:shuttle|car|taxi|transport)\b/i.test(rest))rest=rest.replace(/\b(?:by|via)\s+(?:shuttle|car|taxi|transport)\b/gi," ");
 return {key,label:campus?.[1]||"",mode,maxKm:km?Number(km[1]):null,maxMinutes:mins?Number(mins[1]):null,rest};
}

const suggestions=["Accommodation in Pretoria West","NSFAS rooms near TUT","Single room under R3,500","Wheelchair accessible accommodation"];
type Intent={terms:string[];max:number|null;min:number|null;funding:string|null;room:string|null;amenities:string[];first:boolean;distance:boolean;bursary:boolean};
export function interpretKhanyisa(raw:string):Intent{
 let s=raw.toLowerCase().normalize("NFKC").replace(/[\u2010-\u2015]/g,"-").replace(/\bwi[\s-]?fi\b/g,"wifi").replace(/\bfirst[\s-]?year\b|\b1st year\b/g,"firstyear").replace(/\bsecond[\s-]?year\b|\b2nd year\b|\bthird[\s-]?year\b|\b3rd year\b/g,"lateryear");
 const first=/\bfirstyear\b/.test(s),distance=/\b(near|nearby|close|closer|walking distance|within|km|kilometres?)\b/.test(s);
 const funding=/\bnsfas\b/.test(s)?"nsfas":/\b(private|self funded|self funding|cash paying)\b/.test(s)?"private":null;
 const bursary=/\b(bursary|scholarship)\b/.test(s);
 const room=/\b(single|private room)\b/.test(s)?"single":/\b(shared|sharing|double|twin)\b/.test(s)?"sharing":/\b(bachelor|studio)\b/.test(s)?s.match(/\b(bachelor|studio)\b/)![0]:null;
 const amenities:string[]=[];
 for(const [pattern,key] of [[/\bwifi\b/,"wifi"],[/\b(transport|shuttle)\b/,"transport"],[/\b(laundry|washing machine)\b/,"laundry"],[/\b(parking|car park)\b/,"parking"],[/\b(furnished|furniture)\b/,"furnished"],[/\b(security|cctv|cameras)\b/,"security"],[/\b(wheelchair|accessible|disability|disabled|disabilities|wheelchair accessible)\b/,"accessible"]] as const){if(pattern.test(s))amenities.push(key);s=s.replace(pattern," ");}
 s=s.replace(/\b(?:(?:within|under|below|less than|up to|over|above|at least)\s+)?\d+(?:\.\d+)?\s*(?:km|kilometres?|kilometers?)\b/g," ");
 const numeric=(v:string)=>Number(v.replace(/[, ]/g,""));
 const range=s.match(/(?:between\s+)?r?\s*(\d[\d,]*)\s*(?:to|and|-)\s*r?\s*(\d[\d,]*)/);
 const upper=s.match(/(?:under|below|up to|less than|max(?:imum)?|budget(?: of)?|not more than)\s*r?\s*(\d[\d,]*)/);
 const lower=s.match(/(?:over|above|at least|min(?:imum)?)\s*r?\s*(\d[\d,]*)/);
 const rand=s.match(/\br\s*(\d[\d,]*)/);
 const max=range?numeric(range[2]):upper?numeric(upper[1]):rand?numeric(rand[1]):null;
 const min=range?numeric(range[1]):lower?numeric(lower[1]):null;
 s=s.replace(/(?:between\s+)?r?\s*\d[\d,]*\s*(?:to|and|-)\s*r?\s*\d[\d,]*/g," ").replace(/\b(?:within|under|below|up to|less than|max(?:imum)?|budget(?: of)?|not more than|over|above|at least|min(?:imum)?)\s*r?\s*\d[\d,.]*(?:\s*km)?/g," ").replace(/\br\s*\d[\d,]*/g," ");
 s=s.replace(/\b(find|show|looking|look|search|need|want|give|help|please|can|could|would|like|me|my|i|am|im|a|an|the|some|any|all|for|in|at|on|of|to|with|and|or|is|are|that|has|have|near|nearby|close|closer|walking|distance|within|km|kilometres?|accommodation|accommodations|residence|residences|res|student|students|housing|room|rooms|bed|beds|place|places|live|firstyear|lateryear|nsfas|funded|funding|private|self|cash|paying|single|shared|sharing|double|twin|bachelor|studio|bursary|scholarship|monthly|month|per|campus|under|below|budget|accessible|wheelchair)\b/g," ");
 const terms=[...new Set(s.replace(/[^a-z0-9\s]/g," ").split(/\s+/).filter(t=>t.length>=2))].slice(0,12);
 return {terms,max,min,funding,room,amenities,first,distance,bursary};
}
type Result={id:string;slug:string|null;name:string;city:string|null;campus:string|null;price:number|null;price_verified:boolean;accepts_nsfas:boolean|null;room_type:string|null;room_types:string[]|null;discovery_placement:string|null;photo_ready:boolean;drive_km:number|null;drive_min:number|null;walk_km:number|null;walk_min:number|null;bike_km:number|null;bike_min:number|null};
export default function ResidenceDirectory(){
 const [params]=useSearchParams();
 const {user,isLoading:authLoading}=useAuth();
 const signedIn=!!user&&!user.is_anonymous&&!authLoading;
 const [campusKey,setCampusKey]=useState("");
 const [travel,setTravel]=useState<ReturnType<typeof travelIntent>|null>(null);
 const [query,setQuery]=useState(params.get("query")?.slice(0,250)||"");
 const [submitted,setSubmitted]=useState("");
 const [intent,setIntent]=useState<Intent|null>(null);
 const [rows,setRows]=useState<Result[]>([]);
 const [loading,setLoading]=useState(false);
 const [error,setError]=useState("");
 const [routeBusy,setRouteBusy]=useState(false);
 const [routeMessage,setRouteMessage]=useState("");
 const [compared,setCompared]=useState<string[]>([]);
 const [liveRoutes,setLiveRoutes]=useState<Record<string,{drive_m:number|null;walk_m:number|null;bike_m:number|null}>>({});
 const seq=useRef(0);const routeSeq=useRef(0);
 async function search(value:string){
  const clean=value.trim().slice(0,250);if(!clean)return;
  routeSeq.current++;const request=++seq.current;const routeIntent=travelIntent(clean,campusKey);const parsed=interpretKhanyisa(routeIntent.rest);setTravel(routeIntent);if(routeIntent.key)setCampusKey(routeIntent.key);
  setSubmitted(clean);setIntent(parsed);setRows([]);setError("");setCompared([]);setLiveRoutes({});setRouteMessage("");setRouteBusy(false);
  if(!routeIntent.key&&!parsed.terms.length&&parsed.max===null&&parsed.min===null&&!parsed.funding&&!parsed.room&&!parsed.amenities.length){setLoading(false);return;}
  setLoading(true);
  try{
   const {data,error}=await (supabase as any).rpc("rk_khanyisa_campus_candidates",{p_terms:parsed.terms,p_max_price:parsed.max,p_min_price:parsed.min,p_funding:parsed.funding,p_room:parsed.room,p_amenities:parsed.amenities,p_campus:routeIntent.key||null,p_priority:parsed.first||parsed.distance||/\b(closest|nearest|proximity)\b/i.test(clean)||parsed.amenities.includes("accessible")||routeIntent.maxKm!==null||routeIntent.maxMinutes!==null,p_mode:routeIntent.mode,p_max_km:null,p_max_minutes:null});
   if(request!==seq.current)return;
   if(error)throw error;
   setRows(Array.isArray(data)?data:[]);
  }catch{if(request===seq.current)setError("Search is temporarily unavailable. Please retry.");}
  finally{if(request===seq.current)setLoading(false);}
 }
 useEffect(()=>{const initial=params.get("query");if(initial){setQuery(initial.slice(0,250));void search(initial);}},[params,signedIn]);

 async function compareRoutes(){
  if(!signedIn||!travel?.key||routeBusy)return;
  const request=++routeSeq.current,ids=rows.filter(r=>!compared.includes(r.id)).slice(0,8).map(r=>r.id);
  if(!ids.length)return;
  setRouteBusy(true);setRouteMessage("");
  try{
   const {data,error}=await supabase.functions.invoke("khanyisa-geoapify-travel",{body:{campus_key:travel.key,ids}});
   if(request!==routeSeq.current)return;
   if(error)throw error;
   const status=String(data?.status||"");
   if(status!=="ok"){setRouteMessage(({provider_not_configured:"Live Geoapify travel is not configured yet.",daily_limit:"Today's beta route-comparison limit has been reached.",campus_review:"Campus address requires validation.",campus_unavailable:"Campus location is unavailable.",address_review:"These residence addresses need property-level verification.",provider_unavailable:"Geoapify is temporarily unavailable."} as Record<string,string>)[status]||"Travel data is unavailable.");if(status==="address_review"||status==="campus_review")setCompared(prev=>[...prev,...ids]);return;}
   const fresh:Record<string,{drive_m:number|null;walk_m:number|null;bike_m:number|null}>={};
   for(const r of Array.isArray(data.rows)?data.rows:[])if(ids.includes(r.id))fresh[r.id]={drive_m:typeof r.drive_m==="number"?r.drive_m:null,walk_m:typeof r.walk_m==="number"?r.walk_m:null,bike_m:typeof r.bike_m==="number"?r.bike_m:null};
   setLiveRoutes(prev=>({...prev,...fresh}));setCompared(prev=>[...prev,...ids]);setRouteMessage("Live route comparison completed for this batch. Unmatched addresses remain unverified.");
  }catch{if(request===routeSeq.current)setRouteMessage("Live travel lookup unavailable. Please retry.");}
  finally{if(request===routeSeq.current)setRouteBusy(false);}
 }
 // Google route results are transient UI state only. Do not persist or send to AI models.
 useEffect(()=>{if(!signedIn){routeSeq.current++;setLiveRoutes({});setCompared([]);setRouteBusy(false);setRouteMessage("");}},[signedIn]);
 const liveMinutes=(m:number|null|undefined,mode:"drive"|"walk"|"bike")=>m==null?null:Math.ceil(m/(mode==="drive"?500:mode==="bike"?250:5000/60));
 const metric=(id:string)=>travel?.mode==="bike"?liveRoutes[id]?.bike_m??null:travel?.mode==="drive"?liveRoutes[id]?.drive_m??null:liveRoutes[id]?.walk_m??null;
 const hardLimit=travel&&(travel.maxKm!==null||travel.maxMinutes!==null);
 const priority=!!(intent?.first||intent?.distance||/\b(closest|nearest|proximity)\b/i.test(submitted)||intent?.amenities.includes("accessible")||hardLimit);
 const displayRows=[...rows].sort((a,b)=>priority?(metric(a.id)??Infinity)-(metric(b.id)??Infinity)||0:0);
 const matchesLimit=(id:string)=>{const m=metric(id);return !hardLimit||!!travel&&m!==null&&(travel?.maxKm==null||m<=travel.maxKm*1000)&&(travel?.maxMinutes==null||liveMinutes(m,travel.mode)!<=travel.maxMinutes);};

 const submit=(e:FormEvent)=>{e.preventDefault();void search(query);};
 const noCriteria=intent&&!travel?.key&&!intent.terms.length&&intent.max===null&&intent.min===null&&!intent.funding&&!intent.room&&!intent.amenities.length;
 return <DashboardLayout>
 <SEO noIndex={false} title="Khanyisa AI | ResKonnect Accommodation Discover" canonicalPath="/directory/residences" description="Search published student accommodation by residence, location, campus, room type, budget and funding."/>
 <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
 <Link to="/findmyres" className="mb-5 inline-flex items-center gap-2 text-sm font-bold text-primary hover:underline"><ArrowLeft className="h-4 w-4"/>Explore residences</Link>
 <section className="relative isolate overflow-hidden rounded-[28px] border border-slate-700 bg-[#081426] px-4 py-9 text-white shadow-xl sm:px-10 sm:py-12">
 <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,#24528a55,transparent_65%)]"/>
 <div className="mx-auto max-w-3xl text-center">
 <img src="/khanyra-app-icon.svg" alt="KHANYRA AI logo" width={112} height={112} className="mx-auto h-24 w-24 rounded-[22px] shadow-[0_0_36px_rgba(49,239,209,.3)] sm:h-28 sm:w-28"/>
 <div className="flex flex-wrap items-center justify-center gap-2"><h1 className="text-4xl font-black tracking-tight sm:text-5xl">Khanyisa AI</h1><span className="rounded-full border border-cyan-300/30 bg-cyan-300/10 px-3 py-1 text-xs font-bold text-cyan-200">BETA</span></div><p className="mt-2 text-sm font-semibold text-slate-300">KHANYRA AI 1.0 · Neon Magic</p><p className="mt-3 text-xs leading-5 text-slate-400">An African-built accommodation intelligence experience from ResKonnect. Accommodation beta · developed within ResKonnect. Full KHANYRA model integration follows its independent launch.</p><p className="mt-1 text-[10px] font-bold tracking-[.32em] text-cyan-300">NEON MAGIC</p>
 <h2 className="mt-7 text-2xl font-bold sm:text-3xl">Your next home starts here.</h2>
 <p className="mt-2 text-sm leading-6 text-slate-300">Tell me where you want to live, your campus, budget, funding or room requirements.</p>
 <label className="mt-5 block text-left text-xs font-semibold text-slate-300">Campus for travel estimates<select aria-label="Campus for travel estimates" value={campusKey} onChange={e=>{setCampusKey(e.target.value);setRows([]);setSubmitted("");seq.current++;routeSeq.current++;setLoading(false);setLiveRoutes({});setCompared([]);setRouteMessage("");setRouteBusy(false);}} className="mt-2 block w-full rounded-xl border border-white/20 bg-slate-900 p-3 text-sm text-white"><option value="">Choose campus (optional)</option>{campuses.map(c=><option key={c[0]} value={c[0]}>{c[1]}</option>)}</select></label>
 <form onSubmit={submit} className="mt-6 rounded-2xl border border-cyan-300/25 bg-slate-900/80 p-3 text-left shadow-lg">
 <textarea aria-label="Ask Khanyisa accommodation search" value={query} onChange={e=>setQuery(e.target.value)} maxLength={250} rows={3} placeholder="I need a single room in Pretoria West..." className="w-full resize-y bg-transparent p-2 text-base text-white outline-none placeholder:text-slate-400" onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();void search(query);}}}/>
 <div className="flex items-center justify-between gap-2"><span className="inline-flex items-center gap-2 text-xs text-slate-300"><Sparkles className="h-4 w-4 text-cyan-300"/>Intelligent database search</span><button type="submit" disabled={!query.trim()||loading} aria-label="Search" className="rounded-full bg-cyan-300 p-3 text-slate-950 disabled:opacity-40"><ArrowUp className="h-5 w-5"/></button></div>
 </form>
 <div className="mt-4 grid gap-2 sm:grid-cols-2">{suggestions.map(s=><button key={s} type="button" onClick={()=>{setQuery(s);void search(s);}} className="rounded-xl border border-white/15 px-3 py-3 text-left text-xs text-slate-200 hover:border-cyan-300/60">{s}</button>)}</div>
 <p className="mt-5 text-xs text-slate-400">Only published residence information is searched. Contact details remain with ResKonnect. Live travel comparisons use Geoapify and require sign-in.</p>
 </div></section>
 {submitted&&<section className="mt-6 space-y-3" aria-live="polite">
 <h2 className="text-lg font-bold">Results for your request</h2><p className="text-sm text-muted-foreground break-words">{submitted}</p>
 {travel?.key&&<p className="rounded-xl border bg-muted/30 p-3 text-sm">Campus: <strong>{travel.label}</strong>. {intent?.first?"First-year priority: shortest compared travel times first, unknown routes last. ":""}{signedIn?"Compare actual route distances for up to eight candidates per batch. Unchecked candidates are not proximity-ranked.":"Sign in to see route distances, minutes and proximity ranking."}</p>}
 {travel&&(travel.maxKm!==null||travel.maxMinutes!==null)&&(!travel.key||!signedIn)&&<p className="rounded-xl border p-3 text-sm">Your distance or time limit cannot be applied until you select a campus and sign in. These are candidate listings, not confirmed matches to that limit.</p>}
 {intent&&(intent.first||intent.distance)&&!travel?.key&&<p className="rounded-xl border p-3 text-sm">Choose the exact campus above to rank accommodation by actual routes.</p>}
 {travel?.key&&signedIn&&rows.length>0&&<div className="rounded-xl border bg-card p-4 space-y-2"><p className="font-bold text-sm">Live campus travel · Geoapify</p><p className="text-xs text-muted-foreground">Compare driving, walking and cycling routes for the next eight listings. Only compared candidates can satisfy a travel limit.</p><button type="button" className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50" disabled={routeBusy||rows.every(r=>compared.includes(r.id))} onClick={()=>void compareRoutes()}>{routeBusy?"Checking routes…":compared.length?"Compare next residences":"Compare campus routes"}</button>{routeMessage&&<p role="status" className="text-xs text-muted-foreground">{routeMessage}</p>}{compared.length>0&&<p className="text-xs text-muted-foreground">Compared {compared.length} of {rows.length} candidates in this result set.</p>}</div>}
 {intent?.bursary&&<p className="text-sm text-muted-foreground">Bursary eligibility must be confirmed with ResKonnect.</p>}
 {loading?<p role="status" className="text-sm text-muted-foreground">Searching published accommodation…</p>:error?<div role="alert" className="rounded-xl border p-4">{error} <button className="font-bold underline" onClick={()=>void search(submitted)}>Retry</button></div>:noCriteria?<p className="rounded-xl border p-4 text-sm">Which campus, area, residence name or budget would you prefer?</p>:rows.length===0?<p className="rounded-xl border p-4 text-sm">No confirmed matches for these criteria. Missing route evidence cannot satisfy a distance or time limit. Try a residence name, nearby area or fewer requirements.</p>:<div className="space-y-2">{displayRows.map(r=><Link key={r.id} to={"/find-my-res/"+encodeURIComponent(r.slug||r.id)} className="flex items-start gap-3 rounded-xl border bg-card p-4 hover:border-primary/40">
 <Building2 className="mt-1 h-5 w-5 shrink-0 text-primary"/><div className="min-w-0 flex-1"><p className="font-bold break-words">{r.name}</p><p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="h-3 w-3 shrink-0"/>{[r.city,r.campus].filter(Boolean).join(" · ")||"Area details pending"}</p><p className="mt-1 text-xs text-muted-foreground">{r.price&&Number(r.price)>0?"R"+Number(r.price).toLocaleString("en-ZA")+" · "+(r.price_verified?"Recorded verified price":"Price to confirm"):"Price on enquiry"}{r.accepts_nsfas===true?" · NSFAS funding recorded; verify eligibility":""}</p>{travel?.key&&signedIn&&<div className="mt-2 space-y-1 text-xs">{liveRoutes[r.id]&&<div className="rounded-lg border bg-muted/30 p-2"><div className="flex flex-wrap gap-2">{liveRoutes[r.id].drive_m!=null&&<span>Shuttle/car: {(liveRoutes[r.id].drive_m!/1000).toFixed(1)} km · ~{liveMinutes(liveRoutes[r.id].drive_m,"drive")} min</span>}{liveRoutes[r.id].walk_m!=null&&<span>Walk: {(liveRoutes[r.id].walk_m!/1000).toFixed(1)} km · ~{liveMinutes(liveRoutes[r.id].walk_m,"walk")} min</span>}{liveRoutes[r.id].bike_m!=null&&<span>Cycle: {(liveRoutes[r.id].bike_m!/1000).toFixed(1)} km · ~{liveMinutes(liveRoutes[r.id].bike_m,"bike")} min</span>}</div><span translate="no" className="mt-1 block text-xs font-normal text-muted-foreground">Powered by Geoapify · © OpenStreetMap contributors</span></div>}{metric(r.id)===null&&<p className="text-muted-foreground">{compared.includes(r.id)?"Requested route unavailable or address needs review.":"Travel not yet compared."}</p>}{hardLimit&&<p className={matchesLimit(r.id)?"font-semibold text-emerald-700 dark:text-emerald-300":"text-muted-foreground"}>{matchesLimit(r.id)?"Meets your requested travel limit":metric(r.id)===null?"Travel limit not verified — not a confirmed match":"Outside your requested travel limit"}</p>}</div>}<p className="mt-1 text-xs text-muted-foreground">Availability and property details require confirmation.</p></div><span className="shrink-0 text-xs font-semibold text-primary">View</span></Link>)}</div>}
 {travel?.key&&signedIn&&<p className="text-xs text-muted-foreground">ResKonnect planning estimates use 30 km/h for shuttle/car, 5 km/h walking and 15 km/h cycling. Traffic, waits and security checks may add time. Live routes: Powered by <a className="underline" href="https://www.geoapify.com/" target="_blank" rel="noopener noreferrer">Geoapify</a> · © <a className="underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a>. Walking routes may lack sidewalks or pedestrian paths; check actual conditions.</p>}
 <p className="flex items-center gap-2 text-xs text-muted-foreground"><ShieldCheck className="h-4 w-4"/>For enquiries: ResKonnect · 063 732 3192 · reskonnect@gmail.com</p>
 </section>}
 </main></DashboardLayout>;
}
