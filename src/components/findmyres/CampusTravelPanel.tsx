import {useEffect,useRef,useState} from "react";
import {Bike,CarFront,Footprints,MapPin} from "lucide-react";
import {Link} from "react-router-dom";
import {useAuth} from "@/contexts/AuthContext";
import {supabase} from "@/integrations/supabase/client";
import {campuses} from "@/lib/khanyisaChatSearch";
import {positive,travelEvidence,type LiveRoute} from "@/lib/khanyisaTravel";

export type CampusTravelDisplay={key:string;route?:LiveRoute;checked?:boolean;busy?:boolean;enabled?:boolean};
export const campusLabel=(key:string)=>campuses.find(c=>c[0]===key)?.[1]||"Selected campus";
export function parseLiveRoutes(data:any,ids:string[]):Record<string,LiveRoute>{
 const rows:Record<string,LiveRoute>={};
 for(const r of Array.isArray(data?.rows)?data.rows:[])if(ids.includes(r.id))rows[r.id]={drive_m:positive(r.drive_m),walk_m:positive(r.walk_m),bike_m:positive(r.bike_m),drive_s:positive(r.drive_s),walk_s:positive(r.walk_s),bike_s:positive(r.bike_s)};
 return rows;
}
export const travelStatus=(status:string)=>({address_review:"Property address needs verification.",campus_review:"Campus location needs verification.",campus_unavailable:"Campus route is unavailable.",daily_limit:"Daily live travel limit reached.",provider_not_configured:"Live travel is not configured.",provider_unavailable:"Travel service temporarily unavailable."}[status]||"Route unavailable.");
export function RouteMetrics({route}:{route:LiveRoute|undefined}){
 const modes=[["drive","Drive / shuttle",CarFront],["walk","Walk",Footprints],["bike","Cycle",Bike]] as const;
 return <div className="grid grid-cols-3 gap-1.5">{modes.map(([mode,label,Icon])=>{const ev=travelEvidence(route,mode);return <div key={mode} className="min-w-0 rounded-lg bg-muted/60 px-1.5 py-2 text-center"><Icon className="mx-auto mb-1 h-4 w-4"/><p className="text-[10px] font-medium">{label}</p>{ev.meters!==null?<><p className="text-xs font-bold tabular-nums">{(ev.meters/1000).toFixed(1)} km</p><p className="text-[11px] tabular-nums">~{ev.minutes} min{ev.estimated?"*":""}</p></>:<p className="text-[10px] text-muted-foreground">Not checked</p>}</div>;})}</div>;
}
export function TravelAttribution(){return <p className="text-[10px] leading-4 text-muted-foreground">Powered by <a href="https://www.geoapify.com/" target="_blank" rel="noopener noreferrer" className="underline">Geoapify</a> · © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="underline">OpenStreetMap contributors</a></p>;}
const listedCampus=(label:unknown)=>{
 const normalized=String(label||"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
 // Only exact, unambiguous recorded campus labels. No inference from city alone.
 const map:Record<string,string>={"pretoria main campus":"tut-pretoria","pretoria west main campus":"tut-pretoria","soshanguve south campus":"tut-sosh-south","soshanguve north campus":"tut-sosh-north","arcadia campus":"tut-arcadia","arts campus":"tut-arts","ga rankuwa campus":"tut-ga-rankuwa","mbombela campus":"tut-mbombela","polokwane campus":"tut-polokwane","emalahleni campus":"tut-emalahleni"};
 return campuses.find(c=>c[1].toLowerCase().replace(/[^a-z0-9]+/g," ").trim()===normalized)?.[0]||map[normalized]||"";
};
/** Explicit single-card lookup; no eager API calls across the catalogue. */
export default function CampusTravelPanel({residence,display}:{residence:{id:string;campus?:string|null};display?:CampusTravelDisplay}){
 const {user,isLoading}=useAuth();const signedIn=!!user&&!user.is_anonymous&&!isLoading;
 const identity=signedIn?user!.id:"guest";
 const [key,setKey]=useState(()=>listedCampus(residence.campus));
 const [result,setResult]=useState<{identity:string;key:string;route?:LiveRoute;note:string;checked:boolean}|null>(null);
 const [busy,setBusy]=useState(false);const seq=useRef(0);const controller=useRef<AbortController|null>(null);
 useEffect(()=>{seq.current++;controller.current?.abort();setResult(null);setBusy(false);setKey(listedCampus(residence.campus));return()=>{seq.current++;controller.current?.abort();};},[identity,residence.id,residence.campus]);
 const validResult=result?.identity===identity&&result.key===key?result:null;
 const evidence=display?display.route:validResult?.route;
 const ready=!!evidence&&Object.values(evidence).some(v=>v!==null);
 async function check(){
  if(!signedIn||!key||busy)return;
  const request=++seq.current,abort=new AbortController();controller.current?.abort();controller.current=abort;setBusy(true);setResult(null);
  try{const {data,error}=await supabase.functions.invoke("khanyisa-geoapify-travel",{body:{campus_key:key,ids:[residence.id]},signal:abort.signal});if(request!==seq.current)return;if(error)throw error;
   const route=parseLiveRoutes(data,[residence.id])[residence.id];setResult({identity,key,route,note:data?.status==="ok"?"No verified route returned.":travelStatus(String(data?.status)),checked:true});
  }catch{if(request===seq.current)setResult({identity,key,note:"Travel service temporarily unavailable.",checked:true});}
  finally{if(request===seq.current)setBusy(false);}
 }
 if(display?.enabled===false)return null;
 return <div className="space-y-2 border-t border-border/60 bg-background/90 px-3 py-3 text-foreground">
  <div className="flex items-center gap-1.5 text-xs font-semibold"><MapPin className="h-3.5 w-3.5 text-primary"/>Campus distance & travel</div>
  {!signedIn?<p className="text-xs text-muted-foreground"><Link to="/auth?returnTo=%2Ffindmyres" className="font-semibold text-primary underline">Sign in</Link> to see campus routes and travel times.</p>:display?<><p className="text-[11px] text-muted-foreground">{display.key?campusLabel(display.key):"Choose a campus in the chat"}</p>{display.busy?<p role="status" className="text-xs text-muted-foreground">Checking travel times…</p>:ready?<RouteMetrics route={evidence}/>:<p className="text-xs text-muted-foreground">{display.checked?"Route unavailable for this address.":display.key?"Route not checked yet.":"Select your campus for travel estimates."}</p>}</>:<>
   <div className="flex flex-wrap items-center gap-2"><select aria-label="Campus for residence travel" value={key} onChange={e=>{seq.current++;controller.current?.abort();setBusy(false);setKey(e.target.value);setResult(null);}} className="min-w-0 flex-1 rounded-lg border border-input bg-background px-2 py-2 text-xs text-foreground"><option value="">Choose campus</option>{campuses.map(c=><option key={c[0]} value={c[0]}>{c[1]}</option>)}</select><button type="button" disabled={!key||busy} onClick={()=>void check()} className="rounded-lg border border-primary/30 px-2 py-2 text-xs font-semibold text-primary disabled:opacity-50">{busy?"Checking…":"Check route"}</button></div>
   {ready?<><RouteMetrics route={evidence}/><TravelAttribution/></>:validResult?.checked?<p role="status" className="text-xs text-muted-foreground">{validResult.note}</p>:null}
  </>}
  {signedIn&&ready&&(["drive","walk","bike"] as const).some(m=>travelEvidence(evidence,m).estimated)&&<p className="text-[10px] text-muted-foreground">*Speed-based time estimate; not a confirmed time limit.</p>}
 </div>;
}
