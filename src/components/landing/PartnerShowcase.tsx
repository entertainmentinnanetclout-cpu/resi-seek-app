import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, ExternalLink, Handshake, ShieldCheck, Sparkles } from "lucide-react";
import { supabase, EXTERNAL_SUPABASE_URL, EXTERNAL_SUPABASE_ANON_KEY } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import "./partner-marquee.css";
import { Link } from "react-router-dom";
import { safePublicLink } from "@/features/tumelo/featuredGuide";

interface ShowcaseItem {
  id: string;
  slug: string;
  name: string;
  relationship_type: string;
  short_label: string | null;
  description: string | null;
  logo_url: string;
  website_url: string | null;
  compliance_note: string | null;
  is_featured: boolean;
  show_in_marquee: boolean;
  sort_order: number;
}

const relationshipLabel = (item: ShowcaseItem) => {
  if (item.short_label) return item.short_label;
  const labels: Record<string, string> = {
    founding_company: "Founding company & product developer",
    partner: "Partner",
    strategic_collaborator: "Strategic collaborator",
    client: "Client",
    institutional_ecosystem: "Institutional ecosystem",
    regulatory_reference: "Regulatory / compliance reference",
    technology_provider: "Technology provider",
  };
  return labels[item.relationship_type] || "Ecosystem";
};

const PartnerMark = ({ name, logo, href, duplicate = false }: { name: string; logo?: string; href?: string | null; duplicate?: boolean }) => {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [logo]);
  const body = <div className="rk-partner-mark">
    {logo && !failed ? <img src={logo} alt="" className="rk-partner-logo" decoding="async" onError={() => setFailed(true)} /> : <span className="rk-partner-name-only">{name}</span>}
    {logo && !failed && <span className="rk-partner-label">{name}</span>}
  </div>;
  const target = safePublicLink(href || "");
  if (!target) return body;
  const cls = "rk-partner-link focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary";
  return target.startsWith("/") ? <Link to={target} className={cls} aria-label={`Visit ${name}`} tabIndex={duplicate ? -1 : undefined}>{body}</Link> : <a href={target} target="_blank" rel="noopener noreferrer" className={cls} aria-label={`Visit ${name}`} tabIndex={duplicate ? -1 : undefined}>{body}</a>;
};

const MovingPartners = ({ items }: { items: ShowcaseItem[] }) => {
  const [paused, setPaused] = useState(false);
  const [geometry,setGeometry] = useState({overflow:false,width:0});
  const viewportRef=useRef<HTMLDivElement>(null);
  const groupRef=useRef<HTMLDivElement>(null);
  const marks = items.filter(item => item.show_in_marquee).sort((a,b) => a.sort_order-b.sort_order).map(item => ({ id: item.id, name: item.name, logo: item.logo_url, href: item.website_url }));
  const count=marks.length;
  useEffect(()=>{
    const viewport=viewportRef.current, group=groupRef.current;
    if(!viewport||!group)return;
    const measure=()=>{
      const width=Math.ceil(group.getBoundingClientRect().width);
      const overflow=width>viewport.clientWidth+1;
      setGeometry(prev=>prev.width===width&&prev.overflow===overflow?prev:{width,overflow});
    };
    measure();
    const observer=typeof ResizeObserver!=="undefined"?new ResizeObserver(measure):undefined;
    observer?.observe(viewport);observer?.observe(group);
    window.addEventListener("resize",measure);
    return()=>{observer?.disconnect();window.removeEventListener("resize",measure);};
  },[count]);
  if (!marks.length) return null;
  const moving=geometry.overflow&&!paused;
  return <section aria-label="Featured partners" className="rk-partner-band">
    <div className="rk-partner-heading">
      <h3 className="text-sm font-bold uppercase tracking-wider">Our featured partners</h3>
      {geometry.overflow&&<button type="button" aria-pressed={paused} onClick={() => setPaused((value) => !value)} className="rk-partner-pause rounded-md px-3 py-1.5 text-xs font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">{paused ? "Resume animation" : "Pause animation"}</button>}
    </div>
    <div ref={viewportRef} className="rk-partner-viewport" data-overflow={geometry.overflow} data-moving={moving}>
      <div className="rk-partner-track" style={{animationDuration:Math.max(15,geometry.width/45)+"s"}}>
        <div ref={groupRef} className="rk-partner-set">{marks.map((mark) => <PartnerMark key={mark.id} {...mark} />)}</div>
        {geometry.overflow&&<div className="rk-partner-set rk-partner-copy" aria-hidden="true">{marks.map((mark) => <PartnerMark key={mark.id} {...mark} duplicate />)}</div>}
      </div>
    </div>
  </section>;
};

const PartnerShowcase = ({ showMovingPartners = false, marqueeOnly = false }: { showMovingPartners?: boolean; marqueeOnly?: boolean }) => {
  const [items, setItems] = useState<ShowcaseItem[]>([]);
  const [loadState,setLoadState] = useState<"loading"|"ready"|"error">("loading");
  const [retry,setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    let controller: AbortController | undefined;
    const load = async () => {
      controller?.abort();
      const request = new AbortController();
      controller = request;
      const timeout=window.setTimeout(()=>request.abort(),12000);
      try {
        const url=new URL("/rest/v1/partner_showcase",EXTERNAL_SUPABASE_URL);
        url.searchParams.set("select","id,slug,name,relationship_type,short_label,description,logo_url,website_url,compliance_note,is_featured,sort_order,show_in_marquee");
        url.searchParams.set("is_published","eq.true");
        url.searchParams.set("order","is_featured.desc,sort_order.asc,created_at.asc");
        const response=await fetch(url,{headers:{apikey:EXTERNAL_SUPABASE_ANON_KEY,Authorization:"Bearer "+EXTERNAL_SUPABASE_ANON_KEY,Accept:"application/json"},signal:request.signal,cache:"no-store"});
        if(!response.ok)throw Error("Partner catalogue HTTP "+response.status);
        const data=await response.json();
        if(!Array.isArray(data))throw Error("Unexpected partner catalogue response");
        if(active&&controller===request){setItems(data);setLoadState("ready");}
      } catch(error) {
        if(active&&controller===request){setLoadState("error");console.warn("[PartnerShowcase] Unable to load published identities",error);}
      } finally {window.clearTimeout(timeout);}
    };

    load();
    window.addEventListener("focus",load);
    const channel = supabase
      .channel("partner-showcase-public")
      .on("postgres_changes", { event: "*", schema: "public", table: "partner_showcase" }, load)
      .subscribe();

    return () => {
      active = false;
      controller?.abort();
      window.removeEventListener("focus",load);
      supabase.removeChannel(channel);
    };
  }, [retry]);

  if(marqueeOnly){
    if(loadState==="ready"&&!items.some(item=>item.show_in_marquee))return null;
    return <div id="landing-partners" className="w-full min-w-0">
      {items.some(item=>item.show_in_marquee)?<MovingPartners items={items}/>:<section aria-label="Featured partners" className="rk-partner-band"><h2 className="text-center text-sm font-bold uppercase tracking-wider">Our featured partners</h2>{loadState==="error"?<div className="mt-2 flex flex-wrap items-center justify-center gap-3 text-sm text-slate-600"><p>Partner logos could not load.</p><button type="button" className="font-semibold text-primary underline" onClick={()=>{setLoadState("loading");setRetry(n=>n+1)}}>Retry</button></div>:<div role="status" className="mt-3 flex justify-center gap-8 overflow-hidden">{[0,1,2].map(i=><div key={i} className="h-28 w-48 shrink-0 animate-pulse rounded-lg bg-slate-100 sm:h-36 sm:w-64"/>)}<span className="sr-only">Loading featured partners</span></div>}</section>}
    </div>;
  }
  if (!items.length) return null;

  const foundingCompany = items.find((item) => item.relationship_type === "founding_company");
  const ecosystemItems = items.filter((item) => item.relationship_type !== "founding_company");

  return (
    <section className="border-y border-border/70 bg-muted/25 py-10 md:py-14">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="mb-7 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-primary/5 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-primary">
                <Handshake className="h-3.5 w-3.5" /> Our ecosystem
              </div>
              <h2 className="mt-3 text-2xl font-black tracking-tight sm:text-3xl">Founding company, partners & institutional ecosystem</h2>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
                The organizations behind, working with, serving, or connected to the ResKonnect ecosystem — with each relationship shown using its configured public label.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <ShieldCheck className="h-4 w-4 text-primary" />
              Relationship labels are shown exactly as configured.
            </div>
          </div>

          {showMovingPartners && <MovingPartners items={items} />}

          {foundingCompany && (
            <div className="mb-5 overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/[0.07] via-background to-cyan-500/[0.06] shadow-sm">
              <div className="grid gap-5 p-5 sm:p-6 md:grid-cols-[220px_1fr_auto] md:items-center">
                <div className="flex min-h-[110px] items-center justify-center rounded-2xl bg-white p-5 ring-1 ring-black/5">
                  <img
                    src={foundingCompany.logo_url}
                    alt={`${foundingCompany.name} logo`}
                    className="max-h-20 max-w-full object-contain"
                    loading="eager"
                  />
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge className="gap-1"><Sparkles className="h-3 w-3" /> {relationshipLabel(foundingCompany)}</Badge>
                    <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-primary">ResKonnect origin</span>
                  </div>
                  <h3 className="mt-3 text-2xl font-black tracking-tight">ResKonnect is a {foundingCompany.name} product.</h3>
                  <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
                    {foundingCompany.description || `${foundingCompany.name} is the founding company and product developer behind ResKonnect.`}
                  </p>
                </div>

                {foundingCompany.website_url && (
                  <a
                    href={foundingCompany.website_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground transition hover:bg-primary/90"
                    aria-label={`Visit ${foundingCompany.name}`}
                  >
                    Visit {foundingCompany.name} <ArrowUpRight className="h-4 w-4" />
                  </a>
                )}
              </div>
            </div>
          )}

          {ecosystemItems.length > 0 && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
              {ecosystemItems.map((item) => {
                const body = (
                  <div className="group flex h-full min-h-[150px] flex-col items-center justify-center rounded-2xl border bg-background px-4 py-5 text-center shadow-sm transition hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md">
                    <div className="flex h-16 w-full items-center justify-center rounded-xl bg-white p-2.5 ring-1 ring-black/5 dark:bg-white">
                      {item.logo_url ? <img
                        src={item.logo_url}
                        alt={`${item.name} logo`}
                        className="max-h-11 max-w-full object-contain"
                        loading="lazy"
                      /> : <span className="text-xs font-semibold text-slate-900">{item.name}</span>}
                    </div>
                    <p className="mt-3 line-clamp-2 text-sm font-bold text-foreground">{item.name}</p>
                    <Badge variant="outline" className="mt-2 max-w-full truncate text-[10px] font-semibold">
                      {relationshipLabel(item)}
                    </Badge>
                    {item.website_url && <ExternalLink className="mt-2 h-3.5 w-3.5 text-muted-foreground transition group-hover:text-primary" />}
                  </div>
                );

                return safePublicLink(item.website_url || "") ? (
                  <a key={item.id} href={safePublicLink(item.website_url || "") || undefined} target="_blank" rel="noreferrer" aria-label={`Visit ${item.name}`}>
                    {body}
                  </a>
                ) : (
                  <div key={item.id}>{body}</div>
                );
              })}
            </div>
          )}

          {items.some((item) => item.compliance_note) && (
            <p className="mt-5 text-[11px] leading-5 text-muted-foreground/80">
              Logo inclusion does not automatically imply endorsement, accreditation or regulatory approval. Any compliance or relationship wording is limited to the published label and supporting context configured by ResKonnect.
            </p>
          )}
        </div>
      </div>
    </section>
  );
};

export default PartnerShowcase;
