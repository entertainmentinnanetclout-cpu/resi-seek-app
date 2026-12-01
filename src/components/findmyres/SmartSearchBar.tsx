import { lazy, Suspense, useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Building2, MapPinned, Search, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { getDiscoveryCampusOptions, searchCampusOptions, exactCampusSearch } from "@/constants/institutionOptions";
import type { ResidenceFilters } from "@/hooks/useResidenceFilters";
import { FindMyResLocationPrompt } from "@/components/findmyres/FindMyResLocationPrompt";

const ResMapExperience = lazy(() => import("@/components/resmap/ResMapPlatform"));


interface SmartSearchBarProps {
  filters: ResidenceFilters;
  updateFilter: <K extends keyof ResidenceFilters>(key: K, value: ResidenceFilters[K]) => void;
  resultCount: number;
  totalCount: number;
  cityOptions: string[];
}

/** All finder overlays are URL-driven. An in-page link from a match can open its map without remounting FindMyRes. */
export function SmartSearchBar({ filters, updateFilter, resultCount, totalCount,cityOptions }: SmartSearchBarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const query = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const campusType=filters.institutionType ?? (filters.audience==="tvet"?"tvet":filters.audience==="university"?"university":filters.audience==="private"?"other":undefined);
  const campusOptions=useMemo(()=>getDiscoveryCampusOptions(campusType),[campusType]);
  const campusSuggestions=useMemo(()=>searchCampusOptions(filters.searchQuery,campusType),[filters.searchQuery,campusType]);
  const chooseCampus=(value:string)=>{updateFilter("campus",value);updateFilter("searchQuery","");updateFilter("city","all");};
  const submitSearch=()=>{const match=exactCampusSearch(filters.searchQuery,campusType);if(match)chooseCampus(match.value);document.getElementById("results")?.scrollIntoView({behavior:"smooth"});};
  const mapOpen = query.get("view") === "map";
  const navigateOverlay = (mode: "map" | "discovery" | "close") => {
    const params = new URLSearchParams(location.search);
    params.delete("view"); params.delete("mode"); params.delete("discovery"); params.delete("group");
    if (mode === "map") params.set("view", "map");
    if (mode === "discovery") { if(filters.searchQuery.trim())params.set("ask",filters.searchQuery.trim());navigate({pathname:location.pathname,search:params.toString()?"?"+params.toString():"",hash:"#khanyisa-chat"},{preventScrollReset:true});document.getElementById("khanyisa-chat")?.scrollIntoView({behavior:"smooth",block:"start"});return; }
    navigate({ pathname: location.pathname, search: params.toString() ? `?${params}` : "" }, { replace: true, preventScrollReset: true });
  };

  const resetMapFilters = () => {
    updateFilter("searchQuery", ""); updateFilter("city","all"); updateFilter("campus", "all"); updateFilter("category", "all"); updateFilter("gender", "all");
    updateFilter("audience", "all"); updateFilter("institutionTag", undefined); updateFilter("priceMin", 0); updateFilter("priceMax", 10000);
    updateFilter("distanceMax", 20); updateFilter("roomTypes", []); updateFilter("sectionCategory", "all"); updateFilter("nsfasOnly", false);
    updateFilter("privatePayingOnly", false); updateFilter("tutOnly", false); updateFilter("singlesOnly", false);updateFilter("photoOnly",false);updateFilter("priceVerifiedOnly",false); updateFilter("furnishedOnly", false);
    updateFilter("wifiOnly", false); updateFilter("parkingOnly", false); updateFilter("availability", "all"); updateFilter("amenities", []); updateFilter("sortBy", "match");
  };

  return <>
    <FindMyResLocationPrompt />
    <div className="relative isolate border-b border-slate-200 bg-white text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100">
      <div className="relative mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-9 lg:px-8">
        <div className="mb-5 text-left">
          <div className="mb-3 flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"><Building2 className="h-3.5 w-3.5" />ResKonnect Living</span>
          </div>
          <h1 className="mb-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-4xl">Find your next home.</h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600 dark:text-slate-400 sm:text-base">Choose your campus or city, compare student accommodation and filter by budget, funding and room type.</p>
        </div>
        <div className="rk-glass-panel space-y-4 rounded-[24px] !border-slate-200 !bg-white p-4 text-slate-900 !shadow-sm dark:!border-slate-800 dark:!bg-slate-900 dark:text-slate-100 sm:p-5">
          <div id="campus-search" className="space-y-2 scroll-mt-24">
            <Label className="text-xs font-bold uppercase tracking-wider">Search accommodation or choose your campus</Label>
            <div className="flex flex-col gap-2 rounded-2xl border bg-background p-2 lg:flex-row">
              <div className="relative min-w-0 flex-1"><Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground"/><Input aria-label="Search residence, city or campus" placeholder="Try TUT Mbombela, TNC Arcadia, or a residence name…" className="h-12 border-0 bg-transparent pl-10 text-base text-foreground placeholder:text-muted-foreground caret-foreground shadow-none" value={filters.searchQuery} onChange={e=>updateFilter("searchQuery",e.target.value)} onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();submitSearch();}}}/></div>
              <Select value={filters.campus} onValueChange={chooseCampus}><SelectTrigger className="h-12 w-full lg:w-64" aria-label="Choose your campus"><SelectValue placeholder="Choose your campus"/></SelectTrigger><SelectContent className="max-h-[55vh]"><SelectItem value="all">All campuses / areas</SelectItem>{campusOptions.map(c=><SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}{filters.campus!=="all"&&!campusOptions.some(c=>c.value===filters.campus)&&<SelectItem value={filters.campus}>{filters.campus}</SelectItem>}</SelectContent></Select>
              <Button type="button" onClick={submitSearch} className="h-12 rounded-xl bg-[#2563eb] px-5 font-semibold text-white hover:bg-[#1d4ed8]"><Search className="mr-1.5 h-4 w-4"/>Search</Button>
            </div>
            {!!campusSuggestions.length&&<div className="flex flex-wrap items-center gap-2" aria-label="Matching campus suggestions"><span className="text-xs font-medium text-muted-foreground">Campuses:</span>{campusSuggestions.slice(0,8).map(c=><Button type="button" key={c.value} variant="outline" size="sm" className="rounded-full" onClick={()=>chooseCampus(c.value)}>{c.label}</Button>)}</div>}
            <div className="flex flex-wrap items-center gap-2"><Select value={filters.city} onValueChange={v=>{updateFilter("city",v);updateFilter("campus","all");}}><SelectTrigger className="h-10 w-full sm:w-48" aria-label="Filter by city"><SelectValue placeholder="All cities"/></SelectTrigger><SelectContent><SelectItem value="all">All cities</SelectItem>{cityOptions.map(city=><SelectItem key={city} value={city}>{city}</SelectItem>)}</SelectContent></Select></div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-2"><Label className="text-xs font-medium text-muted-foreground">Budget: R{filters.priceMin.toLocaleString()} – R{filters.priceMax.toLocaleString()}</Label><Slider min={0} max={10000} step={250} value={[filters.priceMax]} onValueChange={([val]) => updateFilter("priceMax", val)} /></div>
            <div className="space-y-2"><Label className="text-xs font-medium text-muted-foreground">Room Type</Label><Select value={filters.roomTypes[0] || "any"} onValueChange={(v) => updateFilter("roomTypes", v === "any" ? [] : [v])}><SelectTrigger><SelectValue placeholder="Any type" /></SelectTrigger><SelectContent><SelectItem value="any">Any Type</SelectItem><SelectItem value="single">Single Room</SelectItem><SelectItem value="sharing">Sharing Room</SelectItem><SelectItem value="bachelor">Bachelor</SelectItem><SelectItem value="studio">Studio</SelectItem></SelectContent></Select></div>
            <div className="flex items-end gap-3 pb-1"><div className="flex items-center gap-2"><Switch checked={filters.nsfasOnly} onCheckedChange={(v) => updateFilter("nsfasOnly", v)} /><Label className="text-sm font-medium">NSFAS funding context</Label></div></div>
          </div>
          <div className="flex flex-wrap items-center gap-3 rounded-lg border bg-muted/30 p-3 text-xs">
            <label className="flex items-center gap-2"><Switch checked={filters.availability==="available"} onCheckedChange={v=>updateFilter("availability",v?"available":"all")} /><span>Available beds only</span></label>
            <label className="flex items-center gap-2"><Switch checked={filters.photoOnly} onCheckedChange={v=>updateFilter("photoOnly",v)} /><span>Listings with real photos</span></label>
            <label className="flex items-center gap-2"><Switch checked={filters.priceVerifiedOnly} onCheckedChange={v=>updateFilter("priceVerifiedOnly",v)} /><span>Verified price only</span></label>
            <span className="text-muted-foreground">Unverified availability remains landlord-reported, not a guaranteed booking.</span>
          </div>
          {filters.nsfasOnly && <p className="text-xs leading-5 text-muted-foreground">This filter uses funding/accreditation context in listing data. It does not by itself prove current official accreditation; verify the status shown on the residence or NSFAS status page.</p>}
          <div className="flex flex-col gap-3 border-t border-border/50 pt-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">Explore selected residences{resultCount === 0 && totalCount > 0 ? " · Try Khanyisa AI for more options" : ""}</p>
            <div className="grid grid-cols-2 gap-2 sm:flex"><Button type="button" onClick={() => navigateOverlay("discovery")} variant="outline" className="rk-clay-action h-10 rounded-full px-4"><img src="/khanyra-app-icon.svg" alt="" className="mr-2 h-6 w-6 rounded-md"/>Khanyisa AI <span className="ml-1 text-[10px]">BETA</span></Button><Button type="button" onClick={() => navigateOverlay("map")} className="h-10 rounded-full bg-[#2563eb] hover:bg-[#1d4ed8] px-5 text-white"><MapPinned className="mr-2 h-4 w-4" />Map & 3D</Button></div>
          </div>
        </div>
      </div>
    </div>
    <Suspense fallback={<div role="status" className="fixed inset-0 z-[240] grid place-items-center bg-slate-950 text-sm font-semibold text-white">Opening ResKonnect Finder…</div>}>
      {mapOpen && <ResMapExperience filters={filters} updateFilter={updateFilter} resetFilters={resetMapFilters} onClose={() => navigateOverlay("close")} />}
    </Suspense>
  </>;
}
