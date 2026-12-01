import {useEffect,useRef,useState,type FormEvent} from "react";
import {Link,useSearchParams} from "react-router-dom";
import {ArrowLeft,ArrowUp,Building2,MapPin,Sparkles,ShieldCheck} from "lucide-react";
import SEO from "@/components/SEO";
import DashboardLayout from "@/components/DashboardLayout";
import {supabase} from "@/integrations/supabase/client";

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
type Result={id:string;slug:string|null;name:string;city:string|null;campus:string|null;price:number|null;price_verified:boolean;accepts_nsfas:boolean|null;room_type:string|null;room_types:string[]|null;discovery_placement:string|null;photo_ready:boolean};
export default function ResidenceDirectory(){
 const [params]=useSearchParams();
 const [query,setQuery]=useState(params.get("query")?.slice(0,250)||"");
 const [submitted,setSubmitted]=useState("");
 const [intent,setIntent]=useState<Intent|null>(null);
 const [rows,setRows]=useState<Result[]>([]);
 const [loading,setLoading]=useState(false);
 const [error,setError]=useState("");
 const seq=useRef(0);
 async function search(value:string){
  const clean=value.trim().slice(0,250);if(!clean)return;
  const request=++seq.current;const parsed=interpretKhanyisa(clean);
  setSubmitted(clean);setIntent(parsed);setRows([]);setError("");
  if(!parsed.terms.length&&parsed.max===null&&parsed.min===null&&!parsed.funding&&!parsed.room&&!parsed.amenities.length){setLoading(false);return;}
  setLoading(true);
  try{
   const {data,error}=await (supabase as any).rpc("rk_khanyisa_search",{p_terms:parsed.terms,p_max_price:parsed.max,p_min_price:parsed.min,p_funding:parsed.funding,p_room:parsed.room,p_amenities:parsed.amenities,p_limit:48});
   if(request!==seq.current)return;
   if(error)throw error;
   setRows(Array.isArray(data)?data:[]);
  }catch{if(request===seq.current)setError("Search is temporarily unavailable. Please retry.");}
  finally{if(request===seq.current)setLoading(false);}
 }
 useEffect(()=>{const initial=params.get("query");if(initial){setQuery(initial.slice(0,250));void search(initial);}},[params]);
 const submit=(e:FormEvent)=>{e.preventDefault();void search(query);};
 const noCriteria=intent&&!intent.terms.length&&intent.max===null&&intent.min===null&&!intent.funding&&!intent.room&&!intent.amenities.length;
 return <DashboardLayout>
 <SEO noIndex={false} title="Khanyisa AI | ResKonnect Accommodation Discover" canonicalPath="/directory/residences" description="Search published student accommodation by residence, location, campus, room type, budget and funding."/>
 <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
 <Link to="/findmyres" className="mb-5 inline-flex items-center gap-2 text-sm font-bold text-primary hover:underline"><ArrowLeft className="h-4 w-4"/>Explore residences</Link>
 <section className="relative isolate overflow-hidden rounded-[28px] border border-slate-700 bg-[#081426] px-4 py-9 text-white shadow-xl sm:px-10 sm:py-12">
 <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,#24528a55,transparent_65%)]"/>
 <div className="mx-auto max-w-3xl text-center">
 <svg aria-label="Khanyisa neon emblem" viewBox="0 0 120 100" className="mx-auto h-24 w-28"><defs><linearGradient id="khanyisa-neon"><stop stopColor="#31efd1"/><stop offset="1" stopColor="#8b9fff"/></linearGradient></defs><ellipse cx="60" cy="50" rx="49" ry="18" transform="rotate(-32 60 50)" fill="none" stroke="url(#khanyisa-neon)" strokeWidth="2"/><path d="M60 12 Q65 42 98 50 Q65 57 60 88 Q54 57 22 50 Q54 42 60 12Z" fill="url(#khanyisa-neon)"/><path d="M100 6L103 15L112 18L103 21L100 30L97 21L88 18L97 15Z" fill="#a7f3ff"/></svg>
 <h1 className="text-4xl font-black tracking-tight sm:text-5xl">Khanyisa AI</h1><p className="mt-2 text-sm font-semibold text-slate-300">Powered by KHANYRE AI 1.0</p><p className="mt-1 text-[10px] font-bold tracking-[.32em] text-cyan-300">NEON MAGIC</p>
 <h2 className="mt-7 text-2xl font-bold sm:text-3xl">Your next home starts here.</h2>
 <p className="mt-2 text-sm leading-6 text-slate-300">Tell me where you want to live, your campus, budget, funding or room requirements.</p>
 <form onSubmit={submit} className="mt-6 rounded-2xl border border-cyan-300/25 bg-slate-900/80 p-3 text-left shadow-lg">
 <textarea aria-label="Ask Khanyisa accommodation search" value={query} onChange={e=>setQuery(e.target.value)} maxLength={250} rows={3} placeholder="I need a single room in Pretoria West..." className="w-full resize-y bg-transparent p-2 text-base text-white outline-none placeholder:text-slate-400" onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();void search(query);}}}/>
 <div className="flex items-center justify-between gap-2"><span className="inline-flex items-center gap-2 text-xs text-slate-300"><Sparkles className="h-4 w-4 text-cyan-300"/>Intelligent database search</span><button type="submit" disabled={!query.trim()||loading} aria-label="Search" className="rounded-full bg-cyan-300 p-3 text-slate-950 disabled:opacity-40"><ArrowUp className="h-5 w-5"/></button></div>
 </form>
 <div className="mt-4 grid gap-2 sm:grid-cols-2">{suggestions.map(s=><button key={s} type="button" onClick={()=>{setQuery(s);void search(s);}} className="rounded-xl border border-white/15 px-3 py-3 text-left text-xs text-slate-200 hover:border-cyan-300/60">{s}</button>)}</div>
 <p className="mt-5 text-xs text-slate-400">Only published residence information is searched. Contact details remain with ResKonnect.</p>
 </div></section>
 {submitted&&<section className="mt-6 space-y-3" aria-live="polite">
 <h2 className="text-lg font-bold">Results for your request</h2><p className="text-sm text-muted-foreground break-words">{submitted}</p>
 {intent&&(intent.first||intent.distance)&&<p className="rounded-xl border bg-muted/30 p-3 text-sm">Campus associations are searchable. Verified distances are not currently available, so proximity and first-year suitability must be confirmed before placement.</p>}
 {intent?.bursary&&<p className="text-sm text-muted-foreground">Bursary eligibility must be confirmed with ResKonnect.</p>}
 {loading?<p role="status" className="text-sm text-muted-foreground">Searching published accommodation…</p>:error?<div role="alert" className="rounded-xl border p-4">{error} <button className="font-bold underline" onClick={()=>void search(submitted)}>Retry</button></div>:noCriteria?<p className="rounded-xl border p-4 text-sm">Which campus, area, residence name or budget would you prefer?</p>:rows.length===0?<p className="rounded-xl border p-4 text-sm">No recorded matches for these criteria. Try a residence name, a nearby area or fewer requirements.</p>:<div className="space-y-2">{rows.map(r=><Link key={r.id} to={"/find-my-res/"+encodeURIComponent(r.slug||r.id)} className="flex items-start gap-3 rounded-xl border bg-card p-4 hover:border-primary/40">
 <Building2 className="mt-1 h-5 w-5 shrink-0 text-primary"/><div className="min-w-0 flex-1"><p className="font-bold break-words">{r.name}</p><p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="h-3 w-3 shrink-0"/>{[r.city,r.campus].filter(Boolean).join(" · ")||"Area details pending"}</p><p className="mt-1 text-xs text-muted-foreground">{r.price&&Number(r.price)>0?"R"+Number(r.price).toLocaleString("en-ZA")+" · "+(r.price_verified?"Recorded verified price":"Price to confirm"):"Price on enquiry"}{r.accepts_nsfas===true?" · NSFAS funding recorded; verify eligibility":""}</p><p className="mt-1 text-xs text-muted-foreground">Availability and property details require confirmation.</p></div><span className="shrink-0 text-xs font-semibold text-primary">View</span></Link>)}</div>}
 <p className="flex items-center gap-2 text-xs text-muted-foreground"><ShieldCheck className="h-4 w-4"/>For enquiries: ResKonnect · 063 732 3192 · reskonnect@gmail.com</p>
 </section>}
 </main></DashboardLayout>;
}
