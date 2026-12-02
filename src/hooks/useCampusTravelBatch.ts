import {useEffect,useRef,useState} from "react";
import {supabase} from "@/integrations/supabase/client";
import {useAuth} from "@/contexts/AuthContext";
import {campuses} from "@/lib/khanyisaChatSearch";
import {compareTravel,type LiveRoute,type TravelMode} from "@/lib/khanyisaTravel";
import {parseLiveRoutes,travelStatus,type CampusTravelDisplay} from "@/components/findmyres/CampusTravelPanel";

type Batch={identity:string;key:string;rows:Record<string,LiveRoute>;checked:string[];note:string};
export function useCampusTravelBatch(){
 const {user,isLoading}=useAuth();const signedIn=!!user&&!user.is_anonymous&&!isLoading;const identity=signedIn?user!.id:"guest";
 const [key,setKey]=useState("");const [mode,setMode]=useState<TravelMode>("walk");
 const [data,setData]=useState<Batch|null>(null);const [busy,setBusy]=useState(false);
 const seq=useRef(0),controller=useRef<AbortController|null>(null);
 const current=data?.identity===identity&&data.key===key?data:null;
 useEffect(()=>{seq.current++;controller.current?.abort();setData(null);setBusy(false);return()=>{seq.current++;controller.current?.abort();};},[identity,key]);
 const selectCampus=(next:string)=>{if(next!==key){seq.current++;controller.current?.abort();setBusy(false);setData(null);setKey(next);}};
 async function compare(ids:string[]){
  if(!signedIn||!key||busy||!campuses.some(c=>c[0]===key))return;
  const next=[...new Set(ids)].filter(id=>!current?.checked.includes(id)).slice(0,8);if(!next.length)return;
  const request=++seq.current,abort=new AbortController();controller.current=abort;setBusy(true);
  try{const {data:response,error}=await supabase.functions.invoke("khanyisa-geoapify-travel",{body:{campus_key:key,ids:next},signal:abort.signal});if(request!==seq.current)return;if(error)throw error;
   const status=String(response?.status||"");const complete=status==="ok"||status==="address_review";
   const rows=parseLiveRoutes(response,next);
   setData({identity,key,rows:{...current?.rows,...rows},checked:complete?[...new Set([...(current?.checked||[]),...next])]:current?.checked||[],note:status==="ok"?"Routes checked. Only verified addresses have measured route estimates.":travelStatus(status)});
  }catch{if(request===seq.current)setData({identity,key,rows:current?.rows||{},checked:current?.checked||[],note:"Travel service temporarily unavailable."});}
  finally{if(request===seq.current)setBusy(false);}
 }
 const display=(id:string):CampusTravelDisplay|undefined=>key?{key,route:signedIn?current?.rows[id]:undefined,checked:signedIn&&!!current?.checked.includes(id),busy:signedIn&&busy&&!current?.checked.includes(id)}:undefined;
 const rank=(a:{id:string},b:{id:string})=>compareTravel(current?.rows[a.id],current?.rows[b.id],mode);
 return {key,mode,setMode,selectCampus,compare,signedIn,busy,checked:current?.checked||[],note:current?.note||"",display,rank};
}
