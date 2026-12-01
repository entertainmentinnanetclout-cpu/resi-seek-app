import {useState,type FormEvent} from "react";
import {MapPin,Search,Sparkles} from "lucide-react";
import {useNavigate} from "react-router-dom";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Select,SelectContent,SelectItem,SelectTrigger,SelectValue} from "@/components/ui/select";
import {getDiscoveryCampusOptions,searchCampusOptions} from "@/constants/institutionOptions";

export default function LivingSearchDock({compact=false}:{compact?:boolean}){
 const [query,setQuery]=useState("");
 const navigate=useNavigate();
 const campuses=getDiscoveryCampusOptions();
 const campusMatches=searchCampusOptions(query);
 const openCampus=(value:string)=>{const c=campuses.find(c=>c.value===value);if(c)navigate("/findmyres?query="+encodeURIComponent(c.label)+"#results");};
 const search=(e?:FormEvent)=>{
  e?.preventDefault();
  const params=new URLSearchParams();
  if(query.trim())params.set("query",query.trim().slice(0,100));
  navigate("/findmyres"+(params.toString()?"?"+params.toString():"")+"#results");
 };
 const ai=()=>{
  const params=new URLSearchParams();
  if(query.trim())params.set("ask",query.trim().slice(0,250));
  navigate("/findmyres"+(params.toString()?"?"+params.toString():"")+"#khanyisa-chat");
 };
 return <section aria-label="Find accommodation fast" className="relative z-10 bg-[#f8fafc] py-5 sm:py-7">
  <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
   <div className="rounded-[24px] border border-[#dce4f0] bg-white p-4 shadow-[0_16px_42px_rgba(29,37,53,.09)] sm:p-5">
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
     <p className="inline-flex items-center gap-1.5 text-sm font-black text-[#132848]"><MapPin className="h-4 w-4 text-[#2563eb]"/>Search student living with ResKonnect.</p>
     <p className="text-xs text-[#7c8794]">Find accommodation by campus, area or residence</p>
    </div>
    <form onSubmit={search} className="grid gap-2.5 lg:grid-cols-[minmax(0,1fr)_minmax(0,220px)_auto_auto]">
     <label className="sr-only" htmlFor="rk-living-fast-search">Search by city, university, residence or suburb</label>
     <Input id="rk-living-fast-search" value={query} onChange={e=>setQuery(e.target.value)} maxLength={100}
      className="h-12 w-full rounded-xl border-[#e2e6ed] bg-[#f8f9fb] px-4 text-base text-[#1b2b47] placeholder:text-[#8a94a3]"
      placeholder="Campus, city or residence name"/>
     <Select value="" onValueChange={openCampus}><SelectTrigger className="h-12 w-full" aria-label="Choose your campus"><SelectValue placeholder="Choose your campus"/></SelectTrigger><SelectContent className="max-h-[55vh]">{campuses.map(c=><SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}</SelectContent></Select>
     <Button type="submit" className="h-12 rounded-xl bg-[#2563eb] px-7 font-black text-white hover:bg-[#1d4ed8]">
      <Search className="mr-2 h-4 w-4"/>Search rooms
     </Button>
     <Button type="button" variant="outline" onClick={ai} className="h-12 rounded-xl border-[#f5b32f] bg-[#fff7e4] px-5 font-black text-[#071326] hover:bg-[#ffedbb]">
      <img src="/khanyra-app-icon.svg" alt="" className="mr-2 h-6 w-6 rounded-md"/>Khanyisa AI <span className="ml-2 text-[10px]">BETA</span>
     </Button>
    </form>
    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#dce4f0] bg-[#f8fafc] px-3 py-2"><p className="text-xs text-[#132848]"><strong>Africa-built student accommodation intelligence.</strong> Discover the KHANYRA AI 1.0 accommodation beta.</p><button type="button" onClick={ai} className="text-xs font-bold text-[#2563eb] hover:underline">Explore Khanyisa →</button></div>
    {!compact&&campusMatches.length>0&&<div className="mt-3 flex flex-wrap gap-2" aria-label="Matching campus suggestions">{campusMatches.slice(0,8).map(c=><Button type="button" variant="outline" size="sm" key={c.value} onClick={()=>openCampus(c.value)}>{c.label}</Button>)}</div>}
   </div>
  </div>
 </section>;
}
