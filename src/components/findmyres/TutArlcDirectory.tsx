import { useEffect, useRef, useState } from "react";
import { ExternalLink, Search, ArrowRight, ChevronDown } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TUT_CAMPUS_RESIDENCES, TUT_ACCOMMODATION_URL, TUT_ITS_URL } from "@/features/residences/tutArlc";

export default function TutArlcDirectory({catalogueLoading=false}:{catalogueLoading?:boolean}) {
 const location=useLocation();
 const sectionRef=useRef<HTMLElement>(null);
 const [open,setOpen]=useState(false);
 useEffect(()=>{if(location.hash==="#tut-campus-residences")setOpen(true);},[location.key,location.hash]);
 useEffect(()=>{if(location.hash!=="#tut-campus-residences"||catalogueLoading||!open)return;const frame=requestAnimationFrame(()=>sectionRef.current?.scrollIntoView({block:"start",behavior:"instant"}));return()=>cancelAnimationFrame(frame);},[location.key,location.hash,catalogueLoading,open]);
 const [query,setQuery]=useState("");
 const [campus,setCampus]=useState("all");
 const [gender,setGender]=useState<"all"|"female"|"male">("all");
 const q=query.trim().toLowerCase();
 const rows=TUT_CAMPUS_RESIDENCES.filter(row=>campus==="all"||row.campus===campus).map(row=>{
  const matches=(name:string)=>!q||row.campus.toLowerCase().includes(q)||name.toLowerCase().includes(q);
  return {campus:row.campus,female:gender==="male"?[]:row.female.filter(matches),male:gender==="female"?[]:row.male.filter(matches)};
 }).filter(row=>row.female.length||row.male.length);
 return <section ref={sectionRef} id="tut-campus-residences" aria-labelledby="arlc-heading" className="rk-editorial mx-auto max-w-7xl scroll-mt-32 px-4 py-8 sm:px-6 lg:px-8">
  <div className="overflow-hidden rounded-xl border bg-background">
   <h2 id="arlc-heading"><button type="button" aria-expanded={open} aria-controls="arlc-directory-content" onClick={()=>setOpen(v=>!v)} className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary sm:px-6"><span><span className="block text-base font-bold sm:text-lg">TUT campus residences (ARLC)</span><span className="mt-1 block text-sm font-normal text-muted-foreground">University accommodation directory · Applications through TUT ITS</span></span><ChevronDown aria-hidden="true" className={`h-5 w-5 shrink-0 transition-transform motion-reduce:transition-none ${open?"rotate-180":""}`}/></button></h2>
   <div id="arlc-directory-content" hidden={!open}>
   {open&&<div className="space-y-5 border-t p-5 sm:p-8">
    <div className="flex flex-wrap items-center justify-between gap-3"><p className="max-w-2xl text-sm leading-6 text-muted-foreground">Accommodation, Residence Life and Catering (ARLC) applications are submitted through TUT's official ITS / iEnabler system, not through ResKonnect.</p><Button asChild variant="accent"><a href={TUT_ITS_URL} target="_blank" rel="noopener noreferrer">Apply on TUT ITS <ExternalLink aria-hidden="true"/></a></Button></div>
    <p className="text-sm leading-6 text-muted-foreground">Reference: TUT's published 2026 first-year residence list. Names and campus groupings are provided for orientation, not a guarantee of current placement, availability or accreditation. Confirm the latest options and dates on the official TUT website before applying.</p>
    <div className="grid gap-3 sm:grid-cols-3"><label className="space-y-1 text-sm font-semibold">Search campus or residence<div className="relative"><Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground"/><Input className="min-h-11 pl-9" value={query} onChange={e=>setQuery(e.target.value)} placeholder="e.g. Astra"/></div></label><label className="space-y-1 text-sm font-semibold">Campus<select value={campus} onChange={e=>setCampus(e.target.value)} className="block min-h-11 w-full rounded-md border bg-background px-3 text-sm"><option value="all">All campuses</option>{TUT_CAMPUS_RESIDENCES.map(r=><option key={r.campus}>{r.campus}</option>)}</select></label><label className="space-y-1 text-sm font-semibold">Residence category<select value={gender} onChange={e=>setGender(e.target.value as typeof gender)} className="block min-h-11 w-full rounded-md border bg-background px-3 text-sm"><option value="all">Female and male</option><option value="female">Female residences</option><option value="male">Male residences</option></select></label></div>
    <p className="text-xs text-muted-foreground tabular-nums" aria-live="polite">{rows.length} campus {rows.length===1?"group":"groups"} shown</p>
    {rows.length? <div className="divide-y rounded-xl border">{rows.map(row=><article key={row.campus} className="grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)_minmax(0,1.25fr)] sm:p-5"><h3 className="text-base font-bold">{row.campus} {row.campus==="Arts and Arcadia"?"campuses":"campus"}</h3>{gender!=="male"&&<div><h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Female residences</h4><ul className="mt-2 space-y-1 text-sm">{row.female.length?row.female.map(name=><li key={name}>{name}</li>):<li className="text-muted-foreground">No match</li>}</ul></div>}{gender!=="female"&&<div><h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Male residences</h4><ul className="mt-2 space-y-1 text-sm">{row.male.length?row.male.map(name=><li key={name}>{name}</li>):<li className="text-muted-foreground">No match</li>}</ul></div>}</article>)}</div>:<div role="status" className="rounded-xl border p-5"><p className="font-semibold">No matching residences</p><Button variant="outline" className="mt-3" onClick={()=>{setQuery("");setCampus("all");setGender("all")}}>Clear filters</Button></div>}
    <div className="space-y-2 border-t pt-5"><h3 className="font-bold">How to apply through ITS</h3><ol className="list-decimal space-y-1 pl-5 text-sm leading-6 text-muted-foreground"><li>Open TUT ITS / iEnabler and sign in.</li><li>Choose Residence Application and accept the rules.</li><li>Select Submit Residence Application, choose the available residence and confirm.</li></ol><p className="text-sm text-muted-foreground">Academic acceptance and available space determine placement. This directory does not submit applications or collect ITS credentials.</p></div>
    <div className="flex flex-wrap gap-3"><Button asChild><a href={TUT_ITS_URL} target="_blank" rel="noopener noreferrer">Open official ITS <ExternalLink/></a></Button><Button variant="outline" asChild><a href={TUT_ACCOMMODATION_URL} target="_blank" rel="noopener noreferrer">Official TUT residence information <ExternalLink/></a></Button><Button variant="link" asChild><Link to="/find?discovery=private">Explore private accommodation <ArrowRight/></Link></Button></div>
   </div>}
   </div>
  </div>
 </section>;
}
