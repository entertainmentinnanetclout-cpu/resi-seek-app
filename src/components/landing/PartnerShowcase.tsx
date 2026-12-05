import { useEffect, useState } from "react";
import { ArrowUpRight, ExternalLink, Handshake, ShieldCheck, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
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
  const body = <div className="flex h-24 w-44 shrink-0 flex-col items-center justify-center gap-2 rounded-xl border bg-white px-4 py-3 text-slate-900 sm:w-52">
    {logo && !failed ? <img src={logo} alt="" className="h-12 w-full object-contain" decoding="async" onError={() => setFailed(true)} /> : null}
    <span className="text-center text-xs font-semibold">{name}</span>
  </div>;
  const target = safePublicLink(href || "");
  if (!target) return body;
  const cls = "shrink-0 rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary";
  return target.startsWith("/") ? <Link to={target} className={cls} tabIndex={duplicate ? -1 : undefined}>{body}</Link> : <a href={target} target="_blank" rel="noopener noreferrer" className={cls} tabIndex={duplicate ? -1 : undefined}>{body}</a>;
};

const MovingPartners = ({ items }: { items: ShowcaseItem[] }) => {
  const [paused, setPaused] = useState(false);
  const marks = items.filter(item => item.show_in_marquee).sort((a,b) => a.sort_order-b.sort_order).map(item => ({ id: item.id, name: item.name, logo: item.logo_url, href: item.website_url }));
  if (!marks.length) return null;
  return <section aria-label="Featured partners" className="mb-5 rounded-2xl border bg-background p-4 sm:p-5">
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-sm font-bold uppercase tracking-wider text-primary">Our featured partners</h2>
      <button type="button" aria-pressed={paused} onClick={() => setPaused((value) => !value)} className="rk-partner-pause rounded-md border px-3 py-1.5 text-xs font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">{paused ? "Resume animation" : "Pause animation"}</button>
    </div>
    <div className="rk-partner-viewport" data-paused={paused}>
      <div className="rk-partner-track">
        <div className="rk-partner-set">{marks.map((mark) => <PartnerMark key={mark.id} {...mark} />)}</div>
        <div className="rk-partner-set rk-partner-copy" aria-hidden="true">{marks.map((mark) => <PartnerMark key={mark.id} {...mark} duplicate />)}</div>
      </div>
    </div>
  </section>;
};

const PartnerShowcase = ({ showMovingPartners = false, marqueeOnly = false }: { showMovingPartners?: boolean; marqueeOnly?: boolean }) => {
  const [items, setItems] = useState<ShowcaseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const { data, error } = await (supabase as any)
        .from("partner_showcase")
        .select("id, slug, name, relationship_type, short_label, description, logo_url, website_url, compliance_note, is_featured, sort_order, show_in_marquee")
        .eq("is_published", true)
        .order("is_featured", { ascending: false })
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true });

      if (error) {
        console.warn("[PartnerShowcase] Unable to load published identities", error);
        if (active) { setFailed(true); setLoading(false); }
        return;
      }
      if (active) { setItems((data || []) as ShowcaseItem[]); setFailed(false); setLoading(false); }
    };

    setLoading(true);
    setFailed(false);
    load();
    const onFocus = () => { void load(); };
    window.addEventListener("focus", onFocus);
    window.addEventListener("online", onFocus);
    const channel = supabase
      .channel("partner-showcase-public")
      .on("postgres_changes", { event: "*", schema: "public", table: "partner_showcase" }, load)
      .subscribe();

    return () => {
      active = false;
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("online", onFocus);
      supabase.removeChannel(channel);
    };
  }, [retry]);

  if (marqueeOnly) {
    if (items.some(item => item.show_in_marquee)) return <div id="featured-partners" className="mx-auto w-full max-w-7xl scroll-mt-28 px-4 pt-5 sm:px-6 lg:px-8"><MovingPartners items={items} /></div>;
    if (loading || failed) return <section id="featured-partners" aria-label="Featured partners" className="mx-auto w-full max-w-7xl px-4 py-4 sm:px-6 lg:px-8"><div className="rounded-xl border p-4"><h2 className="text-sm font-bold">Our featured partners</h2>{failed ? <div role="status" className="mt-2 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">Partner logos temporarily unavailable.<button type="button" className="min-h-11 rounded-md border px-3 font-semibold text-foreground" onClick={() => setRetry(v=>v+1)}>Retry</button></div> : <div role="status" aria-label="Loading partner logos" className="mt-3 flex gap-3 overflow-hidden">{[1,2,3].map(i=><div key={i} className="h-24 w-44 shrink-0 animate-pulse rounded-xl bg-muted"/>)}</div>}</div></section>;
    return null;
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
