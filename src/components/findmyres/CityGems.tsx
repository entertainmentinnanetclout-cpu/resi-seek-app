import {useMemo} from "react";
import {ArrowUpRight,MapPin} from "lucide-react";
import {Link} from "react-router-dom";
import {isMockResidence} from "@/hooks/useResidenceFilters";
import {isPromotedResidence} from "@/lib/residenceDiscoveryPolicy";
import {spotlightPhoto} from "@/lib/residenceSpotlight";

export default function CityGems({residences,headline="City Gems",subtitle="Explore accommodation in cities and areas with published ResKonnect listings."}:{residences:any[];headline?:string;subtitle?:string}){
 const cities=useMemo(()=>{
  const byCity=new Map<string,{city:string;photo:string|null}>();
  for(const r of residences){
   if(r.is_visible!==true||isMockResidence(r))continue;
   const city=String(r.canonical_city||r.city||"").trim();
   if(!city||city.length>80||/[@\n\r]|https?:\/\//i.test(city))continue;
   const key=city.toLocaleLowerCase("en-ZA");
   const photo=isPromotedResidence(r)?spotlightPhoto(r):null;
   const existing=byCity.get(key);
   if(!existing)byCity.set(key,{city,photo});
   else if(!existing.photo&&photo)existing.photo=photo;
  }
  return [...byCity.values()].sort((a,b)=>Number(!!b.photo)-Number(!!a.photo)||a.city.localeCompare(b.city,"en-ZA"));
 },[residences]);
 if(!cities.length)return null;
 return <section aria-label="City Gems" className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
  <h2 className="text-xl font-bold tracking-tight text-foreground">{headline}</h2><p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
  <div className="mt-4 flex snap-x gap-3 overflow-x-auto pb-3">{cities.map(c=><Link key={c.city} to={"/findmyres?city="+encodeURIComponent(c.city)+"#results"} className="group relative min-w-[175px] max-w-[220px] flex-[0_0_52%] snap-start overflow-hidden rounded-2xl border bg-card shadow-sm hover:border-primary/50 sm:flex-[0_0_205px]">
   <div className="relative aspect-[16/9] bg-muted">{c.photo?<img src={c.photo} alt={"Published residence in "+c.city} loading="lazy" decoding="async" className="h-full w-full object-cover" onError={e=>{e.currentTarget.style.display="none";}}/>:<div className="grid h-full place-items-center"><MapPin className="h-7 w-7 text-muted-foreground"/></div>}</div>
   <div className="flex items-center justify-between gap-2 p-3"><span className="min-w-0"><strong className="block truncate text-sm">{c.city}</strong><span className="text-[11px] text-muted-foreground">Explore accommodation</span></span><ArrowUpRight className="h-4 w-4 shrink-0 text-primary"/></div>
  </Link>)}</div>
  <p className="text-[11px] text-muted-foreground">Images show actual published properties where supplied; city listings are not an availability guarantee.</p>
 </section>;
}
