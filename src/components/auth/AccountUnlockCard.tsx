import { Link,useLocation } from "react-router-dom";
import { MapPin,Heart,Sparkles,BedDouble,CalendarDays,Eye,LockKeyhole,ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";

export const unlockFeatures={
 location:{title:"Login to see the full address",description:"Unlock the exact residence address, map and directions.",action:"Unlock location",icon:MapPin},
 favorites:{title:"Keep your favourite residences",description:"Sign in to save and return to accommodation you like.",action:"Save residences",icon:Heart},
 matching:{title:"Find accommodation that fits you",description:"Sign in to use the personalised AI accommodation finder.",action:"Unlock my matches",icon:Sparkles},
 rooms:{title:"Explore room options",description:"Sign in to view the available room-level details and continue your search.",action:"View room options",icon:BedDouble},
 tour:{title:"Explore the residence in 3D",description:"Sign in to access published immersive room and virtual tour features where available.",action:"Unlock immersive view",icon:Eye},
 reservation:{title:"Secure your next home",description:"Sign in to start or manage your accommodation reservation. Availability is not guaranteed.",action:"Continue to reserve",icon:CalendarDays},
} as const;
export type UnlockFeature=keyof typeof unlockFeatures;
export function unlockAuthPath(feature:UnlockFeature,returnTo:string){
 const path=returnTo.startsWith("/")&&!returnTo.startsWith("//")&&!returnTo.includes("\\")?returnTo:"/findmyres";
 return "/auth?"+new URLSearchParams({mode:"signup",unlock:feature,returnTo:path}).toString();
}
export function isUnlockFeature(value:unknown):value is UnlockFeature{return typeof value==="string"&&Object.prototype.hasOwnProperty.call(unlockFeatures,value);}
export default function AccountUnlockCard({feature,compact=false,className,returnTo,always=false}:{feature:UnlockFeature;compact?:boolean;className?:string;returnTo?:string;always?:boolean}){
 const {user,isLoading}=useAuth();const location=useLocation();const item=unlockFeatures[feature];const Icon=item.icon;
 if(!always&&(isLoading||(user&&!user.is_anonymous)))return null;
 const href=unlockAuthPath(feature,returnTo||location.pathname+location.search+location.hash);
 return <section aria-label={item.title} className={cn("relative isolate overflow-hidden rounded-2xl border border-[#759ac6]/30 bg-[radial-gradient(ellipse_at_top_right,#275b98_0%,transparent_58%),linear-gradient(145deg,#07172e_0%,#102c52_60%,#081b36_100%)] text-white shadow-[0_14px_36px_rgba(8,27,54,.19)]",compact?"p-3":"p-5 sm:p-6",className)} onClick={e=>e.stopPropagation()}>
 <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-20 h-40 w-40 rounded-full bg-amber-300/15 blur-3xl"/>
 <div className="relative flex items-start gap-3"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-200/40 bg-gradient-to-br from-amber-100 to-amber-500 text-[#14243b]"><Icon className="h-5 w-5"/></div><div className="min-w-0 flex-1"><p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-amber-200"><LockKeyhole className="h-3 w-3"/>Free account</p><h3 className={compact?"text-sm font-black":"text-xl font-black"}>{item.title}</h3><p className="mt-1 text-xs leading-relaxed text-slate-200">{item.description}</p></div></div>
 <Button asChild size={compact?"sm":"default"} className="relative mt-3 w-full border-0 bg-gradient-to-r from-amber-200 via-amber-400 to-amber-500 font-black text-slate-950 hover:from-amber-100 hover:to-amber-400"><Link to={href}>{item.action}<ArrowRight className="ml-2 h-4 w-4"/></Link></Button>
 <p className="mt-2 text-center text-[10px] text-slate-300">Free to join · Continue with Google or email</p>
 </section>;
}
