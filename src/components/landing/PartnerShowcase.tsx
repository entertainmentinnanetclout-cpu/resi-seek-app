import { useEffect, useState } from "react";
import { ArrowUpRight, ExternalLink, Handshake, ShieldCheck, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import "./partner-marquee.css";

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

const START_TO_UP_LOGO = "data:image/webp;base64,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";

const normalizePartner = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");
const PartnerMark = ({ name, logo }: { name: string; logo?: string }) => {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [logo]);
  return <div className="flex h-24 w-44 shrink-0 flex-col items-center justify-center gap-2 rounded-xl border bg-white px-4 py-3 text-slate-900 sm:w-52">
    {logo && !failed ? <img src={logo} alt="" className="h-12 w-full object-contain" decoding="async" onError={() => setFailed(true)} /> : null}
    <span className="text-center text-xs font-semibold">{name}</span>
  </div>;
};

const MovingPartners = ({ items }: { items: ShowcaseItem[] }) => {
  const [paused, setPaused] = useState(false);
  const camp = items.find((item) => [item.slug, item.name].some((value) => normalizePartner(value).includes("campbites")));
  const start = items.find((item) => [item.slug, item.name].some((value) => normalizePartner(value).startsWith("starttoup")));
  const marks = [
    { name: "Campbites", logo: camp?.logo_url },
    { name: "Start To Up Innovations", logo: start?.logo_url || START_TO_UP_LOGO },
    { name: "Tumelo Sithole", logo: "/logo.png" },
  ];
  return <section aria-label="Featured partners" className="mb-7 rounded-2xl border bg-card p-4 sm:p-5">
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
      <h3 className="text-sm font-bold uppercase tracking-wider text-primary">Our featured partners</h3>
      <button type="button" aria-pressed={paused} onClick={() => setPaused((value) => !value)} className="rk-partner-pause rounded-md border px-3 py-1.5 text-xs font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">{paused ? "Resume animation" : "Pause animation"}</button>
    </div>
    <div className="rk-partner-viewport" data-paused={paused}>
      <div className="rk-partner-track">
        <div className="rk-partner-set">{marks.map((mark) => <PartnerMark key={mark.name} {...mark} />)}</div>
        <div className="rk-partner-set rk-partner-copy" aria-hidden="true">{marks.map((mark) => <PartnerMark key={mark.name} {...mark} />)}</div>
      </div>
    </div>
  </section>;
};

const PartnerShowcase = ({ showMovingPartners = false }: { showMovingPartners?: boolean }) => {
  const [items, setItems] = useState<ShowcaseItem[]>([]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const { data, error } = await (supabase as any)
        .from("partner_showcase")
        .select("id, slug, name, relationship_type, short_label, description, logo_url, website_url, compliance_note, is_featured, sort_order")
        .eq("is_published", true)
        .order("is_featured", { ascending: false })
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true });

      if (error) {
        console.warn("[PartnerShowcase] Unable to load published identities", error);
        return;
      }
      if (active) setItems((data || []) as ShowcaseItem[]);
    };

    load();
    const channel = supabase
      .channel("partner-showcase-public")
      .on("postgres_changes", { event: "*", schema: "public", table: "partner_showcase" }, load)
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, []);

  if (!items.length && !showMovingPartners) return null;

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
                      <img
                        src={item.logo_url}
                        alt={`${item.name} logo`}
                        className="max-h-11 max-w-full object-contain"
                        loading="lazy"
                      />
                    </div>
                    <p className="mt-3 line-clamp-2 text-sm font-bold text-foreground">{item.name}</p>
                    <Badge variant="outline" className="mt-2 max-w-full truncate text-[10px] font-semibold">
                      {relationshipLabel(item)}
                    </Badge>
                    {item.website_url && <ExternalLink className="mt-2 h-3.5 w-3.5 text-muted-foreground transition group-hover:text-primary" />}
                  </div>
                );

                return item.website_url ? (
                  <a key={item.id} href={item.website_url} target="_blank" rel="noreferrer" aria-label={`Visit ${item.name}`}>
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
