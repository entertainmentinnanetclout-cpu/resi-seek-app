import {useEffect,useMemo,useRef,useState,type FormEvent} from "react";
import {Link,useLocation,useNavigate} from "react-router-dom";
import {ArrowUp,Check,ChevronDown,Copy,MapPin,MapPinned,Plus,RotateCcw,Square,X} from "lucide-react";
import {useAuth} from "@/contexts/AuthContext";
import {supabase} from "@/integrations/supabase/client";
import {campuses,chatCriteria,hasCriteria,searchArgs,type ChatCriteria,type ChatResidence} from "@/lib/khanyisaChatSearch";
import {positive,compareTravel,travelLimit,type LiveRoute} from "@/lib/khanyisaTravel";
import {khanyisaSettings} from "@/lib/khanyisaVisualSettings";
import ResidenceDiscoveryCard from "./ResidenceDiscoveryCard";
import {spotlightPhoto} from "@/lib/residenceSpotlight";
import type {usePublicLivingSignals} from "@/hooks/usePublicLivingSignals";

type PublicPreview={id:string;is_visible:boolean;cover_image_url:string|null;image_url:string|null;images:unknown;institution_tags:unknown;accepts_university:boolean|null;accepts_tvet:boolean|null};
type Turn={id:number;prompt:string;criteria:ChatCriteria;rows:ChatResidence[];previews?:Record<string,PublicPreview>;status:"thinking"|"ready"|"error"|"clarify"|"stopped";visible:number;routes:Record<string,LiveRoute>;compared:string[];routeBusy:boolean;routeNote:string;};
const PAGE=6;
const HOME_PAGE=3;
const HOME_LIMIT=6;
const routeNotes:Record<string,string>={provider_not_configured:"Live travel is not configured yet.",daily_limit:"Today's beta travel limit has been reached.",campus_review:"The campus pin needs validation.",campus_unavailable:"Campus location is unavailable.",address_review:"These property addresses need verification before I can calculate travel times.",provider_unavailable:"The mapping service is temporarily unavailable."};
const thinking=(label:string)=> <span role="status" aria-label="Khanyisa is searching" className="inline-flex items-center gap-1.5 py-2 motion-reduce:animate-none">{[0,1,2].map(i=><span key={i} className="h-2 w-2 rounded-full bg-slate-500 dark:bg-slate-400 motion-safe:animate-bounce" style={{animationDelay:(i*140)+"ms"}}/>)}<span className="ml-2 text-xs text-slate-500 dark:text-slate-400">{label}</span></span>;
export default function KhanyisaChat({initialQuery="",embedded=true,homepage=false,settings=khanyisaSettings(),catalogue=[],signals}:{initialQuery?:string;embedded?:boolean;homepage?:boolean;settings?:ReturnType<typeof khanyisaSettings>;catalogue?:any[];signals?:ReturnType<typeof usePublicLivingSignals>}){
 const pageSize=homepage?HOME_PAGE:PAGE;
 const resultLimit=homepage?HOME_LIMIT:48;
 const published=useMemo(()=>new Map(catalogue.filter(r=>r.is_visible===true).map(r=>[r.id,r])),[catalogue]);
 const {user,isLoading:authLoading}=useAuth();
 const signedIn=!!user&&!user.is_anonymous&&!authLoading;
 const identity=signedIn?user!.id:"guest";
 const navigate=useNavigate(),location=useLocation();
 const [draft,setDraft]=useState(initialQuery.slice(0,250));
 const [campus,setCampus]=useState("");
 const [turns,setTurns]=useState<Turn[]>([]);
 const [busy,setBusy]=useState(false);
 const [toolsOpen,setToolsOpen]=useState(false);
 const [copied,setCopied]=useState<number|null>(null);
 const generation=useRef(0),nextId=useRef(0),active=useRef(false),controller=useRef<AbortController|null>(null);
 const toolsRef=useRef<HTMLDivElement>(null),inputRef=useRef<HTMLTextAreaElement>(null),toolsButtonRef=useRef<HTMLButtonElement>(null);
 const closeTools=()=>{setToolsOpen(false);toolsButtonRef.current?.focus();};
 const transcriptRef=useRef<HTMLDivElement>(null),contentRef=useRef<HTMLDivElement>(null);
 const followRef=useRef(true),pendingReply=useRef<number|null>(null);
 const [showLatest,setShowLatest]=useState(false);
 const motion=():ScrollBehavior=>window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth";
 const nearBottom=(el:HTMLDivElement)=>el.scrollHeight-el.scrollTop-el.clientHeight<=96;
 const jumpLatest=()=>{const el=transcriptRef.current;if(!el)return;pendingReply.current=null;followRef.current=true;setShowLatest(false);el.scrollTo({top:el.scrollHeight,behavior:motion()});};
 const onTranscriptScroll=()=>{const el=transcriptRef.current;if(!el)return;const near=nearBottom(el);followRef.current=near;setShowLatest(!near);};
 // Observe committed content, including late image loads and route updates, not request timing.
 useEffect(()=>{const el=transcriptRef.current,content=contentRef.current;if(!el||!content||typeof ResizeObserver==="undefined")return;const observer=new ResizeObserver(()=>{if(followRef.current)el.scrollTop=el.scrollHeight;setShowLatest(!nearBottom(el));});observer.observe(content);observer.observe(el);return()=>observer.disconnect();},[]);
 useEffect(()=>{const el=transcriptRef.current;if(!el||!turns.length)return;const last=turns[turns.length-1];if(pendingReply.current===last.id&&last.status!=="thinking"){
  pendingReply.current=null;
  // Long result sets start at the assistant answer instead of skipping its first cards.
  if(followRef.current){const reply=el.querySelector<HTMLElement>(`[data-khanyisa-reply="${last.id}"]`);if(reply){el.scrollTop+=reply.getBoundingClientRect().top-el.getBoundingClientRect().top-12;}followRef.current=nearBottom(el);}
 }else if(followRef.current)el.scrollTop=el.scrollHeight;
 setShowLatest(!nearBottom(el));},[turns]);
 const lastIdentity=useRef(identity),previous=useRef<ChatCriteria|undefined>(undefined);
 const activeIdentity=useRef(identity);activeIdentity.current=identity;
 useEffect(()=>{if(lastIdentity.current!==identity){lastIdentity.current=identity;generation.current++;controller.current?.abort();active.current=false;setBusy(false);setTurns([]);followRef.current=true;pendingReply.current=null;setShowLatest(false);previous.current=undefined;setCampus("");setDraft("");setCopied(null);}},[identity]);
 useEffect(()=>()=>{generation.current++;controller.current?.abort();active.current=false;},[]);
 useEffect(()=>{if(initialQuery)setDraft(initialQuery.slice(0,250));},[initialQuery]);
 useEffect(()=>{if(!toolsOpen)return;const dismiss=(e:PointerEvent)=>{if(!toolsRef.current?.contains(e.target as Node))setToolsOpen(false);};document.addEventListener("pointerdown",dismiss);return()=>document.removeEventListener("pointerdown",dismiss);},[toolsOpen]);
 const update=(id:number,fn:(t:Turn)=>Turn)=>setTurns(old=>old.map(t=>t.id===id?fn(t):t));
 const current=(g:number,who:string)=>generation.current===g&&activeIdentity.current===who;
 const stop=()=>{generation.current++;controller.current?.abort();active.current=false;setBusy(false);setTurns(old=>old.map(t=>({...t,status:t.status==="thinking"?"stopped":t.status,routeBusy:false})));};
 const reset=()=>{stop();followRef.current=true;pendingReply.current=null;setShowLatest(false);setTurns([]);setDraft("");setCopied(null);setCampus("");previous.current=undefined;setToolsOpen(false);inputRef.current?.focus();};
 async function routes(turn:Turn,request:number,who:string,signal?:AbortSignal){
  if(!settings.travel||!signedIn||!turn.criteria.travel.key)return;
  const ids=turn.rows.filter(r=>!turn.compared.includes(r.id)).slice(0,8).map(r=>r.id);
  if(!ids.length)return;
  update(turn.id,t=>({...t,routeBusy:true,routeNote:""}));
  try{
   const {data,error}=await supabase.functions.invoke("khanyisa-geoapify-travel",{body:{campus_key:turn.criteria.travel.key,ids},signal});
   if(!current(request,who))return;
   if(error)throw error;
   const status=String(data?.status||"");
   if(status!=="ok"){update(turn.id,t=>({...t,routeNote:routeNotes[status]||"Travel data is unavailable.",compared:status==="address_review"?[...new Set([...t.compared,...ids])]:t.compared}));return;}
   const fresh:Record<string,LiveRoute>={};
   for(const r of Array.isArray(data.rows)?data.rows:[])if(ids.includes(r.id))fresh[r.id]={drive_m:positive(r.drive_m),walk_m:positive(r.walk_m),bike_m:positive(r.bike_m),drive_s:positive(r.drive_s),walk_s:positive(r.walk_s),bike_s:positive(r.bike_s)};
   update(turn.id,t=>({...t,routes:{...t.routes,...fresh},compared:[...new Set([...t.compared,...ids])],routeNote:"Checked the next group of residences. Addresses without reliable route evidence remain unverified."}));
  }catch{if(current(request,who))update(turn.id,t=>({...t,routeNote:"I couldn't calculate travel times right now. You can retry."}));}
  finally{if(current(request,who))update(turn.id,t=>({...t,routeBusy:false}));}
 }
 async function send(value:string){
  const clean=value.trim().slice(0,250);if(!clean||active.current)return;
  if(/^(?:show me more|more results|more options|more|next)(?:[.!?])?$/i.test(clean)&&turns.length){
   const last=[...turns].reverse().find(t=>t.status==="ready");
   if(last){if(last.visible<Math.min(last.rows.length,resultLimit)){update(last.id,t=>({...t,visible:Math.min(t.visible+pageSize,resultLimit)}));setDraft("");return;}if(homepage){continueSearch(last);return;}}
  }
  active.current=true;setBusy(true);setDraft("");setToolsOpen(false);
  const request=++generation.current,who=identity,id=++nextId.current,abort=new AbortController();controller.current=abort;
  const criteria=chatCriteria(clean,campus,previous.current);
  const turn:Turn={id,prompt:clean,criteria,rows:[],status:"thinking",visible:pageSize,routes:{},compared:[],routeBusy:false,routeNote:""};
  followRef.current=true;pendingReply.current=id;setTurns(old=>[...old.slice(-9),turn]);
  if(criteria.travel.key)setCampus(criteria.travel.key);
  try{
   if(!hasCriteria(criteria)){update(id,t=>({...t,status:"clarify"}));return;}
   const {data,error}=await (supabase as any).rpc("rk_khanyisa_campus_candidates",searchArgs(criteria)).abortSignal(abort.signal);
   if(!current(request,who))return;
   if(error)throw error;
   const rows=(Array.isArray(data)?data:[]).filter((r:any)=>typeof r.id==="string"&&typeof r.name==="string") as ChatResidence[];
   previous.current=criteria;
   update(id,t=>({...t,rows,status:"ready"}));
   if(homepage&&rows.length){
    // Only enrich returned public IDs, never download the full catalogue on landing.
    const ids=rows.slice(0,48).map(r=>r.id);
    try{const {data:photos,error:photoError}=await (supabase as any).from("reskonnect_public_catalog_v").select("id,is_visible,cover_image_url,image_url,images,institution_tags,accepts_university,accepts_tvet").eq("is_visible",true).in("id",ids).limit(48).abortSignal(abort.signal);
     if(current(request,who)&&!photoError&&Array.isArray(photos)){const previews=Object.fromEntries(photos.filter((r:PublicPreview)=>r.is_visible===true&&ids.includes(r.id)).map((r:PublicPreview)=>[r.id,r]));update(id,t=>({...t,previews}));}
    }catch{/* Optional photos must not block real search results. */}
   }
   if(current(request,who)&&settings.travel&&rows.length&&signedIn&&criteria.travel.key)await routes({...turn,rows},request,who,abort.signal);
  }catch{if(current(request,who))update(id,t=>({...t,status:"error"}));}
  finally{if(current(request,who)){active.current=false;setBusy(false);}}
 }
 async function compare(turn:Turn){
  if(active.current||!signedIn||!settings.travel)return;
  active.current=true;setBusy(true);const request=++generation.current,abort=new AbortController();controller.current=abort;
  try{await routes(turn,request,identity,abort.signal);}finally{if(current(request,identity)){active.current=false;setBusy(false);}}
 }
 const continueSearch=(turn:Turn)=>{const i=turn.criteria.intent,t=turn.criteria.travel;const budget=i.min!==null&&i.max!==null?`between R${i.min} and R${i.max}`:i.max!==null?`under R${i.max}`:i.min!==null?`at least R${i.min}`:"";const query=[i.first?"First-year":"",i.room?i.room+" rooms":"Accommodation",i.funding==="private"?"private paying":i.funding||"",i.bursary?"bursary":"",i.terms.join(" "),t.label?"near "+t.label:"",budget,i.amenities.length?"with "+i.amenities.join(" and "):"",t.maxKm!==null?"within "+t.maxKm+" km":"",t.maxMinutes!==null?"within "+t.maxMinutes+" minutes":"",t.key?"by "+({drive:"driving",walk:"walking",bike:"cycling"}[t.mode]):""].filter(Boolean).join(" ").slice(0,250);navigate("/findmyres#khanyisa-chat",{state:{khanyisaDraft:query}});};
 const openMap=()=>{if(!settings.map)return;setToolsOpen(false);const params=new URLSearchParams(embedded?location.search:"");params.set("view","map");params.delete("discovery");navigate("/findmyres?"+params.toString()+"#khanyisa-chat");};
 const submit=(e:FormEvent)=>{e.preventDefault();void send(draft);};
 async function copy(turn:Turn,ranked:ChatResidence[]){
  try{await navigator.clipboard.writeText(ranked.slice(0,Math.min(turn.visible,resultLimit)).map(r=>[r.name,r.city,r.price&&r.price_verified?"R"+r.price:"Price to confirm"].filter(Boolean).join(" · ")).join("\n"));setCopied(turn.id);}catch{setCopied(null);}
 }
 return <section id="khanyisa-chat" aria-label="Khanyisa AI accommodation chat" className={homepage?"scroll-mt-20 min-w-0 px-3 py-4 sm:px-5 sm:py-5":"mt-10 scroll-mt-20 min-w-0 border-t border-slate-200 pt-8 pb-8 dark:border-slate-800"}>
  <div className="mx-auto max-w-[800px] text-slate-900 dark:text-slate-100">
   <div className="flex items-center justify-between gap-3">
    <div className="flex min-w-0 items-center gap-3"><img src="/khanyra-app-icon.svg" alt="KHANYRA emblem" className="h-10 w-10 shrink-0 rounded-xl border border-slate-200 dark:border-slate-700"/><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h2 className="font-semibold tracking-tight text-base">Khanyisa AI</h2><span className="rounded-full border border-slate-300 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:border-slate-700 dark:text-slate-300">BETA</span></div><p className="text-xs text-slate-500 dark:text-slate-400">KHANYRA AI 1.0 · Neon Magic</p></div></div>
    {turns.length>0&&<button type="button" onClick={reset} className="flex shrink-0 items-center gap-1.5 rounded-full border border-slate-200 px-3 py-2 text-xs font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"><RotateCcw className="h-3.5 w-3.5"/>New chat</button>}
   </div>
   {!turns.length&&<div className={homepage?"py-3 sm:py-4 text-center":"py-7 sm:py-9 text-center"}><h3 className={homepage?"text-xl sm:text-2xl font-semibold tracking-tight":"text-2xl sm:text-3xl font-semibold tracking-tight"}>{settings.heading}</h3><p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-slate-600 dark:text-slate-400">{settings.description}</p>{settings.prompts.length>0&&<p className="mt-4 text-xs font-medium text-slate-500 dark:text-slate-400">{settings.promptHeading}</p>}<div className="mt-2 flex flex-wrap justify-center gap-2">{settings.prompts.map(prompt=><button key={prompt} type="button" onClick={()=>void send(prompt)} className="rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800">{prompt}</button>)}</div></div>}
   <div className="relative min-w-0">
   <div ref={transcriptRef} onScroll={onTranscriptScroll} tabIndex={turns.length?0:undefined} role="log" aria-live="polite" aria-label="Accommodation conversation" className={turns.length?"max-h-[min(55dvh,680px)] min-h-[120px] overflow-y-auto overscroll-y-contain sm:max-h-[min(62dvh,680px)] rounded-xl pr-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500 sm:pr-3":""}><div ref={contentRef} className={turns.length?"space-y-7 py-3 pb-12":""}>
    {(lastIdentity.current===identity?turns:[]).map(turn=>{
      const {intent,travel}=turn.criteria,mode=travel.mode,hard=travel.maxKm!==null||travel.maxMinutes!==null;
      const limit=(id:string)=>travelLimit(turn.routes[id],mode,travel.maxKm,travel.maxMinutes);
      const order={match:0,unknown:1,outside:2};
      const ranked=[...turn.rows].sort((a,b)=>(settings.travel&&hard&&signedIn&&travel.key?order[limit(a.id)]-order[limit(b.id)]:0)||(settings.travel&&turn.criteria.priority?compareTravel(turn.routes[a.id],turn.routes[b.id],mode):0));
      const matching=ranked.filter(r=>limit(r.id)==="match").length;
      return <article key={turn.id} className="space-y-4">
       <div className="flex justify-end"><p className="max-w-[90%] whitespace-pre-wrap break-words rounded-[22px] bg-slate-100 px-4 py-3 text-sm leading-6 text-slate-900 dark:bg-slate-800 dark:text-slate-100">{turn.prompt}</p></div>
       <div data-khanyisa-reply={turn.id} className="flex items-start gap-2.5 sm:gap-3"><img src="/khanyra-app-icon.svg" alt="" className="mt-0.5 h-8 w-8 shrink-0 rounded-lg border border-slate-200 dark:border-slate-700"/><div className="min-w-0 flex-1 space-y-3 text-sm leading-6">
        {turn.status==="thinking"?thinking(settings.thinking):turn.status==="stopped"?<p>Search stopped. You can send another request.</p>:turn.status==="clarify"?<p>I can help find accommodation. Which campus, area, residence name, budget or room type would you prefer?</p>:turn.status==="error"?<p>I couldn't reach the accommodation catalogue right now. <button type="button" className="font-semibold underline" disabled={busy} onClick={()=>void send(turn.prompt)}>Try again</button>.</p>:<>
         <p>{turn.rows.length?<>I've found {turn.rows.length===48?"48 candidate listings in this search batch":turn.rows.length+" candidate listing"+(turn.rows.length===1?"":"s")} {travel.label?"for "+travel.label:"based on your request"}. Here {turn.rows.length===1?"is":"are"} the {turn.rows.length===1?"option":"options"} I can show you.</>:<>{settings.empty}</>}</p>
         {intent.bursary&&<p className="text-xs text-slate-600 dark:text-slate-400">Bursary eligibility needs confirmation with ResKonnect.</p>}
         {hard&&(!settings.travel||!signedIn||!travel.key)&&<p className="text-xs text-slate-600 dark:text-slate-400">These are candidates, not confirmed travel-limit matches. {!settings.travel?"Campus travel comparison is not currently shown in this chat.":travel.key?<Link className="font-semibold underline" to="/auth?returnTo=%2Ffindmyres%23khanyisa-chat">Sign in to check routes.</Link>:"Choose your exact campus using the + menu and send another request."}</p>}
         {settings.travel&&turn.rows.length>0&&!travel.key&&<p className="text-xs text-slate-600 dark:text-slate-400">Choose a campus below to include distance and driving, walking and cycling times in your next search.</p>}
         {settings.travel&&hard&&signedIn&&travel.key&&<p className="text-xs text-slate-600 dark:text-slate-400">{matching} candidate{matching===1?"":"s"} meet your requested travel limit so far. Unknown routes are not counted.</p>}
         {settings.travel&&travel.key&&signedIn&&turn.rows.length>0&&<div className="flex flex-wrap items-center gap-2 text-xs"><button type="button" disabled={busy||turn.rows.every(r=>turn.compared.includes(r.id))} onClick={()=>void compare(turn)} className="rounded-full border border-slate-200 px-3 py-2 font-semibold hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800"><MapPin className="mr-1 inline h-3.5 w-3.5"/>{turn.compared.length?"Check next campus routes":"Check campus routes"}</button>{turn.compared.length>0&&<span>{turn.compared.length} of {turn.rows.length} checked</span>}</div>}
         {settings.travel&&turn.routeBusy&&<div className="text-xs text-slate-600 dark:text-slate-400">{thinking(settings.thinking)} Checking campus travel times</div>}
         {settings.travel&&turn.routeNote&&<p className="text-xs text-slate-600 dark:text-slate-400">{turn.routeNote}</p>}
         {ranked.slice(0,Math.min(turn.visible,resultLimit)).map(r=>{
          const source=published.get(r.id)||turn.previews?.[r.id];
          // Strict allowlist: never spread an authenticated catalogue row into the chat.
          const photo=source&&r.photo_ready?spotlightPhoto(source):null;
          const card={id:r.id,slug:r.slug,name:r.name,city:r.city,campus:r.campus,price:r.price,room_type:r.room_type,room_types:r.room_types,accepts_nsfas:r.accepts_nsfas,cover_image_url:photo,institution_tags:source?.institution_tags,accepts_university:source?.accepts_university,accepts_tvet:source?.accepts_tvet,};
          return <div key={r.id} className="min-w-0 space-y-2">
           <ResidenceDiscoveryCard residence={card} layout="horizontal" searchPrice={{amount:positive(r.price),verified:r.price_verified===true}} rating={signals?.ratings[r.id]} accredited={signals?.accreditedIds.has(r.id)} nsfasAccredited={signals?.nsfasAccreditedIds.has(r.id)} travel={{enabled:settings.travel,key:travel.key,route:settings.travel&&signedIn&&travel.key?turn.routes[r.id]:undefined,checked:turn.compared.includes(r.id),busy:turn.routeBusy&&!turn.compared.includes(r.id)}}/>
           {settings.travel&&hard&&signedIn&&travel.key&&<p className="text-xs text-slate-600 dark:text-slate-400">{limit(r.id)==="match"?"Meets your requested travel limit":limit(r.id)==="outside"?"Outside requested travel limit":"Travel limit not verified"}</p>}
           <p className="text-[11px] text-slate-500 dark:text-slate-400">Availability and price require confirmation.</p>
          </div>;
         })}
         {Math.min(ranked.length,resultLimit)>turn.visible&&<button type="button" className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800" onClick={()=>update(turn.id,t=>({...t,visible:Math.min(t.visible+pageSize,resultLimit)}))}>{homepage?"Show more previews":"Show more results"} <ChevronDown className="inline h-3.5 w-3.5"/></button>}
         {homepage&&turn.rows.length>0&&<button type="button" onClick={()=>continueSearch(turn)} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#17365c] px-4 py-3 text-sm font-semibold text-white hover:bg-[#224b7a]">Continue search in Find My Res <ArrowUp className="h-4 w-4 rotate-90"/></button>}
         {settings.travel&&turn.compared.length>0&&<p className="text-xs text-slate-600 dark:text-slate-400">Travel times may vary. Speed-based estimates cannot confirm time limits.</p>}
         {settings.copy&&turn.rows.length>0&&<button type="button" onClick={()=>void copy(turn,ranked)} aria-label="Copy accommodation results" title={settings.copyDescription||undefined} className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white">{copied===turn.id?<Check className="h-4 w-4"/>:<Copy className="h-4 w-4"/>}{copied===turn.id?"Copied":settings.copyLabel}</button>}
        </>}
       </div></div>
      </article>;
    })}
   </div></div>
   {showLatest&&turns.length>0&&<button type="button" onClick={jumpLatest} aria-label="Jump to latest response" className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1 rounded-full border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 shadow-md dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"><ChevronDown className="h-4 w-4"/>Latest</button>}
   </div>
   {settings.travel&&lastIdentity.current===identity&&turns.some(t=>t.compared.length>0)&&<p aria-label="Route data attribution" className="mb-2 mt-1 text-right text-[11px] leading-5 text-slate-500 dark:text-slate-400">Powered by <a href="https://www.geoapify.com/" target="_blank" rel="noopener noreferrer" className="underline">Geoapify</a> · © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="underline">OpenStreetMap contributors</a></p>}
   <form onSubmit={submit} className="relative rounded-[26px] border border-slate-300 bg-white p-3 shadow-sm focus-within:border-slate-400 dark:border-slate-700 dark:bg-slate-900">
    {settings.travel&&!campus&&<label className="mb-2 flex flex-wrap items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200"><MapPin className="h-4 w-4"/>Campus distance <select aria-label="Choose campus for chat travel" value={campus} disabled={busy} onChange={e=>{setCampus(e.target.value);inputRef.current?.focus();}} className="min-w-0 max-w-full flex-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"><option value="">Choose your campus</option>{campuses.map(c=><option key={c[0]} value={c[0]}>{c[1]}</option>)}</select></label>}
    {campus&&<div className="mb-2 inline-flex max-w-full items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-800 dark:bg-slate-800 dark:text-slate-100"><MapPin className="h-3 w-3"/><span className="truncate">{campuses.find(c=>c[0]===campus)?.[1]}</span><button type="button" aria-label="Remove chat campus" onClick={()=>{setCampus("");if(previous.current)previous.current={...previous.current,travel:{...previous.current.travel,key:"",label:""}};}}><X className="h-3.5 w-3.5"/></button></div>}
    <textarea ref={inputRef} aria-label="Ask Khanyisa AI for accommodation" value={draft} onChange={e=>setDraft(e.target.value.slice(0,250))} rows={2} maxLength={250} placeholder={settings.placeholder} className="block w-full min-h-[54px] max-h-36 resize-y border-0 !bg-white px-2 py-1.5 text-base !text-slate-900 caret-slate-900 placeholder:!text-slate-500 rounded-xl outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500 focus:ring-0 dark:!bg-slate-900 dark:!text-slate-100 dark:caret-slate-100 dark:placeholder:!text-slate-400" onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();void send(draft);}}}/>
    <div className="mt-1 flex items-center justify-between gap-2"><div ref={toolsRef} className="relative flex items-center gap-2"><button type="button" ref={toolsButtonRef} aria-label="Chat tools" aria-expanded={toolsOpen} onKeyDown={e=>{if(e.key==="Escape"&&toolsOpen){e.preventDefault();closeTools();}}} onClick={()=>setToolsOpen(!toolsOpen)} className="grid h-11 w-11 place-items-center rounded-full border border-slate-200 text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800"><Plus className="h-5 w-5"/></button><span className="text-xs text-slate-500 dark:text-slate-400">{settings.composerLabel}</span>
    {toolsOpen&&<div className="absolute bottom-12 left-0 z-30 w-[min(290px,76vw)] space-y-2 rounded-2xl border border-slate-200 bg-white p-3 text-slate-900 shadow-xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100" onKeyDown={e=>{if(e.key==="Escape"){e.preventDefault();closeTools();}}}><div className="flex items-center justify-between"><p className="text-xs font-semibold">Search tools</p><button type="button" aria-label="Close chat tools" onClick={closeTools} className="grid h-11 w-11 place-items-center rounded-full focus-visible:ring-2 focus-visible:ring-blue-500"><X className="h-4 w-4"/></button></div>{settings.map&&<button type="button" onClick={openMap} title={settings.mapDescription} className="flex w-full items-center gap-2 rounded-lg p-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-800"><MapPinned className="h-4 w-4"/>{settings.mapLabel}</button>}{settings.travel&&<label className="block text-xs font-medium">{settings.travelLabel}<span className="block text-[11px] font-normal text-slate-500 dark:text-slate-400">{settings.travelDescription}</span><select value={campus} onChange={e=>{setCampus(e.target.value);setToolsOpen(false);inputRef.current?.focus();}} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white p-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"><option value="">Choose a campus</option>{campuses.map(c=><option key={c[0]} value={c[0]}>{c[1]}</option>)}</select></label>}<button type="button" onClick={reset} className="flex w-full items-center gap-2 rounded-lg p-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-800"><RotateCcw className="h-4 w-4"/>Start a new chat</button></div>}</div>
    {busy?<button type="button" aria-label="Stop search" onClick={stop} className="grid h-11 w-11 place-items-center rounded-full bg-slate-900 text-white dark:bg-white dark:text-slate-900"><Square className="h-4 w-4 fill-current"/></button>:<button type="submit" aria-label="Send message" disabled={!draft.trim()} className="grid h-11 w-11 place-items-center rounded-full bg-slate-900 text-white disabled:bg-slate-200 disabled:text-slate-500 dark:bg-white dark:text-slate-900 dark:disabled:bg-slate-700 dark:disabled:text-slate-400"><ArrowUp className="h-5 w-5"/></button>}</div>
   </form>
   {homepage&&<Link to="/findmyres" className="mt-3 block text-center text-xs font-semibold text-blue-700 hover:underline dark:text-blue-300">Browse all accommodation</Link>}
  </div>
 </section>;
}
