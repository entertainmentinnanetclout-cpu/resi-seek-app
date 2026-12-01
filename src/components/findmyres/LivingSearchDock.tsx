import {lazy,Suspense} from "react";
import {Link} from "react-router-dom";
import {useQuery} from "@tanstack/react-query";
import {supabase} from "@/integrations/supabase/client";
import {khanyisaSettings} from "@/lib/khanyisaVisualSettings";
import type {VisualPageSection} from "@/hooks/useVisualPageSections";
import type {usePublicLivingSignals} from "@/hooks/usePublicLivingSignals";

const KhanyisaChat=lazy(()=>import("./KhanyisaChat"));
const EMPTY:VisualPageSection[]=[];
export default function LivingSearchDock({signals,section}:{signals?:ReturnType<typeof usePublicLivingSignals>;section?:VisualPageSection}){
 // Reuse the public Find My Res settings cache without adding a second editor bridge.
 const {data}=useQuery({queryKey:["rk-visual-sections","findmyres"],queryFn:async()=>{
  const {data,error}=await (supabase as any).from("rk_visual_page_sections").select("page_key,section_key,title,position,visible,required,editable_copy,headline,subtitle,updated_at").eq("page_key","findmyres").order("position");
  if(error)throw error;
  return (data||[]) as VisualPageSection[];
 },staleTime:60_000,retry:1});
 const settings=khanyisaSettings(Object.fromEntries((data??EMPTY).map(r=>[r.section_key,r])));
 // The existing landing search slot may customize the homepage copy independently.
 const config={...settings,heading:section?.editable_copy&&section.headline.trim()?section.headline:settings.heading,description:section?.editable_copy&&section.subtitle.trim()?section.subtitle:settings.description};
 return <section aria-label="Find accommodation with Khanyisa AI" className="relative z-10 bg-[#f8fafc] py-5 dark:bg-slate-950 sm:py-7">
  <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
   <div className="rounded-[24px] border border-[#dce4f0] bg-white shadow-[0_16px_42px_rgba(29,37,53,.09)] dark:border-slate-800 dark:bg-slate-950">
    {settings.enabled?<Suspense fallback={<div role="status" className="min-h-[220px] p-5 text-sm text-muted-foreground">Loading Khanyisa AI… <Link className="underline" to="/findmyres">Browse accommodation</Link></div>}>
     <KhanyisaChat homepage embedded={false} settings={config} signals={signals}/>
    </Suspense>:<div className="p-6 text-center"><h2 className="font-semibold">Find your next home.</h2><Link to="/findmyres" className="mt-3 inline-flex rounded-full bg-[#17365c] px-5 py-2 text-sm font-semibold text-white">Browse accommodation</Link></div>}
   </div>
  </div>
 </section>;
}
