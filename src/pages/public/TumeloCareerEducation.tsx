import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clipboard,
  ExternalLink,
  FileCheck2,
  GraduationCap,
  Info,
  Play,
  Search,
  Sparkles,
} from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import SEO from "@/components/SEO";
import SEOJsonLd from "@/components/SEOJsonLd";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import TumeloResourceLibrary from "@/components/tumelo/TumeloResourceLibrary";
import { Button } from "@/components/ui/button";
import {
  fallbackTumeloCareerContent,
  loadTumeloCareerContent,
  type TumeloCareerContent,
} from "@/features/tumelo/content";
import { TUMELO_PORTRAIT } from "@/features/tumelo/portrait";
import {
  getEmbeddableVideoUrl,
  loadProviderVideos,
  type PartnerVideo,
} from "@/features/careerEducation/data";

const topicIcons = [GraduationCap, BookOpen, CalendarDays, Search, FileCheck2];

const exploreLinks = [
  { title: "Application readiness", description: "Get your documents, choices and application plan in order.", to: "/applications/application-readiness" },
  { title: "APS checker", description: "Understand your admission point score before choosing programmes.", to: "/applications/aps-checker" },
  { title: "WIL placement support", description: "Prepare for workplace-integrated learning and opportunity pathways.", to: "/opportunities/wil-placement-support" },
  { title: "Student accommodation", description: "Continue your journey with verified accommodation options.", to: "/find" },
];

const degreeVideoTitle = "Academic or Professional Degree? How to Choose the Right Path in South Africa";
const degreeVideoSrc = "/" + encodeURIComponent("Academic or Professional Degree How to Choose the Right Path in South Africa  Tumelo Sithole - Tumelo Sithole (1080p, h264).mp4");
const degreeYoutubeSearch = "https://www.youtube.com/results?search_query=" + encodeURIComponent("Tumelo Sithole Academic or Professional Degree How to Choose the Right Path in South Africa");
const degreeLessons = [
  { title: "The qualification framework", description: "Understand the ten NQF levels, from Matric (level 4) to a doctorate (level 10)." },
  { title: "Academic vs professional degrees", description: "Compare broad theoretical and research-based study with qualifications designed for a specific professional pathway." },
  { title: "Professional registration and duration", description: "Explore medicine, law, engineering, accounting, pharmacy and teaching. Registration and supervised practice requirements depend on the role and regulator." },
  { title: "Matric, APS and admission", description: "Check your degree admission status, institution-specific APS and subject requirements. Some applicants may qualify for mature-age exemption.", to: "/applications/aps-checker", action: "Check your APS" },
  { title: "Funding and application planning", description: "Research NSFAS, Funza Lushaka, ISFAP and SAICA funding opportunities. Start early and confirm each provider's current deadlines.", to: "/bursaries", action: "Explore bursaries" },
  { title: "Verify before paying", description: "Check the institution's status with DHET and the qualification on the NQF. Be cautious of guaranteed-admission claims." },
];
const degreeComparison = [
  ["Focus", "Theory, research and transferable skills", "Preparation for a specific profession"],
  ["Typical duration", "Often 3 years", "Often 4–6 years; training may follow"],
  ["Career pathway", "Broad options and further study", "Defined professional route; registration may be required"],
  ["Examples", "BA, general BSc", "MBChB, LLB, BEng, BPharm, BEd; accredited accounting pathways"],
];
const degreeNextSteps = [
  { title: "Explore bursaries", description: "Find funding opportunities and review eligibility before applying.", to: "/bursaries", action: "Find bursaries" },
  { title: "Apply to an institution", description: "Explore university and college applications, requirements and preparation.", to: "/applications", action: "Explore applications" },
  { title: "Find your residence", description: "Plan where to live, compare accommodation near your campus and explore available options.", to: "/findmyres", action: "Find My Residence" },
];

const TumeloCareerEducation = () => {
  const [degreeVideoError, setDegreeVideoError] = useState(false);
  const [content, setContent] = useState<TumeloCareerContent>(fallbackTumeloCareerContent);
  const [videos, setVideos] = useState<PartnerVideo[]>([]);

  useEffect(() => {
    let active = true;
    Promise.all([loadTumeloCareerContent(), loadProviderVideos("tumelo")]).then(([nextContent, nextVideos]) => {
      if (!active) return;
      setContent(nextContent);
      setVideos(nextVideos);
    });
    return () => {
      active = false;
    };
  }, []);

  const featuredVideo = videos.find((video) => video.is_featured) || videos[0] || null;
  const embedUrl = useMemo(() => getEmbeddableVideoUrl(featuredVideo), [featuredVideo]);
  const transcriptIntro = featuredVideo?.transcript || content.summary;
  const transcriptPoints = featuredVideo?.transcript_points?.length ? featuredVideo.transcript_points : content.bullet_points;
  const transcriptTags = featuredVideo?.tags?.length ? featuredVideo.tags : content.tags;
  const watchUrl = featuredVideo?.video_url || content.social_url;

  const copyVideoLink = async () => {
    try {
      await navigator.clipboard.writeText(watchUrl);
      toast.success("Video link copied.");
    } catch {
      toast.error("Could not copy the link.");
    }
  };

  const pageSchema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "Career & Education with Tumelo",
    url: "https://www.reskonnect.org/career-education/tumelo",
    description: "Career and education guidance with Tumelo on qualifications, applications, research, documents and student opportunity pathways through ResKonnect.",
    isPartOf: { "@type": "WebSite", name: "ResKonnect", url: "https://www.reskonnect.org" },
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <SEO
        title="Career & Education with Tumelo | ResKonnect"
        description="Explore Career & Education with Tumelo on ResKonnect: qualification research, TVET and university application guidance, application dates, required documents and practical student pathways."
        keywords="Tumelo career education, qualification advice South Africa, TVET guidance, university applications, application dates, career research, student opportunities, ResKonnect"
        canonicalPath="/career-education/tumelo"
      />
      <SEOJsonLd schema={pageSchema} />
      <SiteHeader />

      <main className="flex-1">
        <section className="relative overflow-hidden border-b border-primary/10 bg-gradient-to-b from-primary/[0.055] via-background to-background py-10 md:py-14">
          <div className="pointer-events-none absolute -left-28 top-24 h-72 w-72 rounded-full bg-blue-500/10 blur-3xl" />
          <div className="pointer-events-none absolute -right-24 top-8 h-80 w-80 rounded-full bg-amber-400/10 blur-3xl" />
          <div className="container relative mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-6xl text-center">
              <Link to="/career-education" className="mx-auto inline-flex items-center gap-2 rounded-lg border border-primary/20 bg-primary/5 px-3.5 py-2 text-xs font-semibold text-primary sm:text-sm">
                <Sparkles className="h-4 w-4" /> Career & Education / Tumelo
              </Link>
              <h1 className="mt-4 text-3xl font-black tracking-tight sm:text-4xl md:text-5xl">{content.section_title}</h1>
              <p className="mx-auto mt-3 max-w-3xl text-sm leading-6 text-muted-foreground sm:text-base md:text-lg">{content.subtitle}</p>
            </div>

            <section aria-labelledby="degree-guide-title" className="mx-auto mt-8 max-w-6xl overflow-hidden rounded-2xl border bg-card shadow-sm">
              <div className="bg-slate-950">
                <img src="/channels4_banner.jpg" alt="Tumelo Sithole channel banner" className="mx-auto block h-auto max-h-44 w-full object-contain" decoding="async" />
              </div>
              <div className="space-y-5 p-4 sm:p-6 lg:p-8">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Featured career guidance</p>
                  <h2 id="degree-guide-title" className="mt-2 text-xl font-bold tracking-tight sm:text-3xl">{degreeVideoTitle}</h2>
                  <div className="mt-3 flex flex-wrap items-center gap-3"><div className="flex h-14 w-24 items-center justify-center rounded-lg bg-white p-2 ring-1 ring-black/5"><img src="/logo.png" alt="Tumelo Sithole logo" className="max-h-full max-w-full object-contain" decoding="async" /></div><p className="text-sm text-muted-foreground">Presented by Tumelo Sithole · Career &amp; Education</p></div>
                </div>
                <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
                  <div className="min-w-0 space-y-3">
                    <video aria-label={degreeVideoTitle} className="aspect-video w-full rounded-xl bg-black object-contain" controls playsInline preload="none" onError={() => setDegreeVideoError(true)}>
                      <source src={degreeVideoSrc} type="video/mp4" onError={() => setDegreeVideoError(true)} />
                      Your browser does not support embedded video.
                    </video>
                    {degreeVideoError && <p role="status" className="rounded-lg bg-muted p-3 text-sm text-muted-foreground">The video could not load. Try refreshing the page or use the YouTube search below.</p>}
                    <Button variant="outline" asChild className="h-auto max-w-full gap-2 whitespace-normal py-2"><a href={degreeYoutubeSearch} target="_blank" rel="noopener noreferrer">Find Tumelo Sithole on YouTube <ExternalLink className="h-4 w-4 shrink-0" /></a></Button>
                    <p className="text-xs leading-5 text-muted-foreground">Video credit: Tumelo Sithole. The YouTube button opens a search for the original video.</p>
                  </div>
                  <article className="min-w-0 rounded-xl border bg-muted/20 p-4 sm:p-5">
                    <div className="flex items-center gap-2"><BookOpen className="h-5 w-5 shrink-0 text-primary" /><h3 className="text-lg font-bold">About this video</h3></div>
                    <p className="mt-3 text-sm leading-6 text-muted-foreground">Choosing the right qualification can shape your career entry points and future study options. Tumelo explains academic and professional degrees in South Africa, the NQF, professional registration, admission requirements, funding opportunities and how to verify institutions before paying.</p>
                    <h4 className="mt-5 text-sm font-bold">Key learning areas</h4>
                    <ul className="mt-3 space-y-3 text-sm leading-6">
                      {degreeLessons.map((lesson) => <li key={lesson.title} className="flex items-start gap-2"><CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-primary" /><span>{lesson.title}</span></li>)}
                    </ul>
                  </article>
                </div>
                <div className="space-y-4 border-t pt-5">
                  <h3 className="text-lg font-bold sm:text-xl">Video guide: what you will learn</h3>
                  <p className="text-sm text-muted-foreground">A summary of the lesson in its original topic order, not a verbatim transcript.</p>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{degreeLessons.map((lesson, index) => <article key={lesson.title} className="min-w-0 rounded-xl border bg-background p-4"><p className="text-xs font-semibold text-primary">Lesson {index + 1}</p><h4 className="mt-1 font-bold">{lesson.title}</h4><p className="mt-2 text-sm leading-6 text-muted-foreground">{lesson.description}</p>{lesson.to && <Link to={lesson.to} className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary">{lesson.action}<ArrowRight className="h-4 w-4" /></Link>}</article>)}</div>
                  <div className="rounded-xl border p-4 sm:p-5"><h4 className="font-bold">Academic or professional: compare your options</h4><div className="mt-3 overflow-x-auto"><table className="w-full min-w-[420px] text-left text-sm"><thead><tr className="border-b"><th scope="col" className="p-2">Feature</th><th scope="col" className="p-2">Academic</th><th scope="col" className="p-2">Professional</th></tr></thead><tbody>{degreeComparison.map(([feature, academic, professional]) => <tr key={feature} className="border-b last:border-0"><th scope="row" className="p-2 align-top font-medium">{feature}</th><td className="p-2 align-top text-muted-foreground">{academic}</td><td className="p-2 align-top text-muted-foreground">{professional}</td></tr>)}</tbody></table></div><p className="mt-3 text-xs text-muted-foreground">These are general patterns, not fixed rules. Check the specific programme and professional body's requirements.</p></div>
                  <div className="rounded-xl bg-muted/40 p-4"><h4 className="font-bold">Tumelo's practical advice</h4><p className="mt-2 text-sm leading-6 text-muted-foreground">Choose for career fit, not prestige. Discuss options early with your family, check APS and subject requirements, prepare funding applications early and verify qualifications before paying. Application windows vary by institution and funding scheme; confirm current dates directly.</p><div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm font-semibold text-primary"><a href="https://www.saqa.org.za/" target="_blank" rel="noopener noreferrer" className="underline">Verify qualifications (SAQA)</a><a href="https://www.dhet.gov.za/" target="_blank" rel="noopener noreferrer" className="underline">Check institutions (DHET)</a><a href="https://tumelosithole.co.za/" target="_blank" rel="noopener noreferrer" className="underline">Tumelo's guidance website</a></div></div>
                </div>
                <div className="border-t pt-5">
                  <h3 className="text-lg font-bold sm:text-xl">Put your career plans into action</h3>
                  <p className="mt-1 text-sm text-muted-foreground">Continue with these additional ResKonnect student resources.</p>
                  <div className="mt-4 grid gap-3 md:grid-cols-3">
                    {degreeNextSteps.map((item) => <Link key={item.to} to={item.to} className="group flex min-w-0 flex-col rounded-xl border bg-background p-4 transition hover:border-primary/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"><h4 className="font-bold group-hover:text-primary">{item.title}</h4><p className="mt-2 flex-1 text-sm leading-6 text-muted-foreground">{item.description}</p><span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-primary">{item.action}<ArrowRight className="h-4 w-4 shrink-0" /></span></Link>)}
                  </div>
                </div>
              </div>
            </section>

            <div className="mx-auto mt-10 max-w-6xl"><h2 className="text-xl font-bold sm:text-2xl">More career guidance from Tumelo</h2><p className="mt-1 text-sm text-muted-foreground">Explore additional guidance and resources from the existing Career &amp; Education library.</p></div>
            <div className="mx-auto mt-4 grid max-w-6xl gap-5 lg:grid-cols-[0.82fr_1.18fr]">
              <article className="overflow-hidden rounded-2xl border bg-card shadow-sm">
                <div className="relative aspect-[4/3] overflow-hidden bg-slate-950">
                  {embedUrl ? (
                    <iframe key={embedUrl} src={embedUrl} title={featuredVideo?.title || "Tumelo career and education video"} className="h-full w-full border-0" allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowFullScreen loading="lazy" />
                  ) : (
                    <>
                      <img src={TUMELO_PORTRAIT} alt="Tumelo, Career and Education collaborator" className="h-full w-full object-cover object-center" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/5 to-black/5" />
                      <a href={watchUrl} target="_blank" rel="noreferrer noopener" className="absolute inset-0 flex items-center justify-center" aria-label="Watch Tumelo on TikTok"><span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/95 text-primary shadow-xl transition hover:scale-105"><Play className="ml-1 h-7 w-7 fill-current" /></span></a>
                      <div className="absolute left-4 right-4 top-4 rounded-xl bg-white/95 px-4 py-2.5 text-center text-base font-bold leading-snug text-slate-950 shadow-sm sm:text-lg">{featuredVideo?.title || content.preview_text}</div>
                    </>
                  )}
                </div>

                <div className="space-y-3 p-4">
                  <div><p className="text-sm font-bold">Tumelo | Career & Education</p><p className="mt-0.5 text-xs text-muted-foreground">{content.social_handle}</p></div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <Button asChild className="gap-2"><a href={watchUrl} target="_blank" rel="noreferrer noopener">Watch on TikTok <ExternalLink className="h-4 w-4" /></a></Button>
                    <Button variant="outline" onClick={copyVideoLink} className="gap-2"><Clipboard className="h-4 w-4" /> Copy link</Button>
                  </div>
                  <div className="flex items-start gap-2 rounded-lg bg-muted/60 p-3 text-xs leading-5 text-muted-foreground"><Info className="mt-0.5 h-4 w-4 shrink-0" /><span>Videos remain attributed to Tumelo's original channel. When a specific TikTok video URL is published in the Media Hub, its native preview appears here automatically.</span></div>
                </div>
              </article>

              <article className="rounded-2xl border bg-card p-5 shadow-sm sm:p-7">
                <div className="flex items-center gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary"><BookOpen className="h-5 w-5" /></div><h2 className="text-lg font-bold sm:text-xl">Additional guidance / transcript</h2></div>
                <p className="mt-4 text-sm leading-6 text-muted-foreground">{transcriptIntro}</p>
                <ul className="mt-5 space-y-3">{transcriptPoints.map((point) => <li key={point} className="flex items-start gap-3 text-sm leading-6"><CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-primary" /><span>{point}</span></li>)}</ul>
                <div className="mt-6 border-t pt-4"><div className="flex flex-wrap gap-2">{transcriptTags.map((tag, index) => { const Icon = topicIcons[index % topicIcons.length]; return <span key={tag} className="inline-flex items-center gap-1.5 rounded-lg border border-primary/15 bg-primary/[0.035] px-3 py-2 text-xs font-semibold text-foreground"><Icon className="h-3.5 w-3.5 text-primary" /> {tag}</span>; })}</div></div>
              </article>
            </div>

            <div className="mx-auto mt-5 flex max-w-6xl flex-col gap-4 rounded-2xl border border-primary/15 bg-card p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <div><p className="font-semibold">Learn from Tumelo, then continue your ResKonnect journey.</p><p className="mt-1 text-sm text-muted-foreground">Move from guidance to applications, accommodation, WIL and other student opportunities in one connected platform.</p></div>
              <Button asChild size="lg" className="shrink-0 gap-2"><Link to={content.cta_url || "/get-started"}>{content.cta_label || "Continue on ResKonnect"} <ArrowRight className="h-4 w-4" /></Link></Button>
            </div>
          </div>
        </section>

        {videos.length > 1 && (
          <section className="border-b bg-muted/20 py-10"><div className="container mx-auto max-w-6xl px-4 sm:px-6 lg:px-8"><h2 className="text-2xl font-bold">More from Tumelo</h2><p className="mt-1 text-sm text-muted-foreground">New published videos appear here automatically.</p><div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{videos.filter((video) => video.id !== featuredVideo?.id).map((video) => <a key={video.id} href={video.video_url || content.social_url} target="_blank" rel="noreferrer noopener" className="group rounded-2xl border bg-card p-5 transition hover:border-primary/30 hover:shadow-md"><div className="flex items-start justify-between gap-4"><Play className="h-5 w-5 text-primary" /><ExternalLink className="h-4 w-4 text-muted-foreground" /></div><h3 className="mt-4 font-bold group-hover:text-primary">{video.title}</h3>{video.transcript && <p className="mt-2 line-clamp-3 text-sm leading-6 text-muted-foreground">{video.transcript}</p>}</a>)}</div></div></section>
        )}

        <section className="border-b bg-muted/20 py-12 md:py-16"><div className="container mx-auto max-w-6xl px-4 sm:px-6 lg:px-8"><TumeloResourceLibrary /></div></section>

        <section className="py-12 md:py-16">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8"><div className="mx-auto max-w-6xl">
            <div className="mb-7"><p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Explore more</p><h2 className="mt-2 text-2xl font-bold sm:text-3xl">Everything you need, all in one place.</h2></div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{exploreLinks.map((item) => <Link key={item.to} to={item.to} className="group rounded-2xl border bg-card p-5 transition hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md"><h3 className="font-bold group-hover:text-primary">{item.title}</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">{item.description}</p><span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary">Explore <ArrowRight className="h-3.5 w-3.5" /></span></Link>)}</div>
            <div className="mt-8 flex items-start gap-3 rounded-2xl border border-amber-300/40 bg-amber-50/70 p-4 text-sm leading-6 text-amber-950 dark:bg-amber-950/20 dark:text-amber-100"><Info className="mt-0.5 h-5 w-5 shrink-0" /><p>Career and education guidance is educational support, not a guarantee of admission, funding, accommodation, WIL, internship, learnership or employment. Institution-specific dates, entry requirements and programme information should be confirmed with the relevant official institution or provider.</p></div>
          </div></div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
};

export default TumeloCareerEducation;
