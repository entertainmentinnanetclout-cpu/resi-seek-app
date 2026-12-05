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


export type GuideLesson = { title: string; description: string; to?: string; action?: string };
export type FeaturedGuide = { enabled: boolean; title: string; videoSrc: string; youtubeUrl: string; bannerUrl: string; logoUrl: string; summary: string; advice: string; websiteUrl: string; lessons: GuideLesson[]; comparison: string[][]; nextSteps: GuideLesson[] };
export const defaultFeaturedGuide: FeaturedGuide = { enabled: true, title: degreeVideoTitle, videoSrc: degreeVideoSrc, youtubeUrl: "https://www.youtube.com/@tumelosithole10", bannerUrl: "/channels4_banner.jpg", logoUrl: "/logo.png", summary: "Choosing the right qualification can shape your career entry points and future study options. Tumelo explains academic and professional degrees in South Africa, the NQF, professional registration, admission requirements, funding opportunities and how to verify institutions before paying.", advice: "Choose for career fit, not prestige. Discuss options early with your family, check APS and subject requirements, prepare funding applications early and verify qualifications before paying. Application windows vary by institution and funding scheme; confirm current dates directly.", websiteUrl: "https://tumelosithole.co.za/", lessons: degreeLessons, comparison: degreeComparison, nextSteps: degreeNextSteps };
export const youtubeSearchFallback = degreeYoutubeSearch;
export function safePublicLink(value: string): string | null {
  const v = value.trim();
  if (/^\/(?![\/\\])/.test(v) && !/[\\\x00-\x1f]/.test(v)) return v;
  try { const u = new URL(v); return u.protocol === "https:" && !u.username && !u.password ? u.href : null; } catch { return null; }
}
export function safeYoutubeLink(value: string): string | null {
  const safe = safePublicLink(value);
  if (!safe || safe.startsWith("/")) return null;
  const u = new URL(safe);
  return ["youtube.com","www.youtube.com","m.youtube.com","youtu.be"].includes(u.hostname) ? safe : null;
}
export function normalizeFeaturedGuide(value: unknown): FeaturedGuide {
  const raw = value && typeof value === "object" ? value as Partial<FeaturedGuide> : {};
  const result = { ...defaultFeaturedGuide };
  for (const key of ["title","summary","advice"] as const) if (typeof raw[key] === "string" && raw[key].trim()) result[key] = raw[key];
  for (const key of ["videoSrc","bannerUrl","logoUrl","websiteUrl"] as const) if (typeof raw[key] === "string") result[key] = safePublicLink(raw[key]) || result[key];
  if (typeof raw.youtubeUrl === "string") result.youtubeUrl = safeYoutubeLink(raw.youtubeUrl) || "";
  if (typeof raw.enabled === "boolean") result.enabled = raw.enabled;
  const validLesson = (v: unknown): v is GuideLesson => !!v && typeof v === "object" && typeof (v as GuideLesson).title === "string" && typeof (v as GuideLesson).description === "string";
  for (const key of ["lessons","nextSteps"] as const) if (Array.isArray(raw[key])) result[key] = raw[key]!.filter(validLesson).map(v => ({ title: v.title, description: v.description, to: typeof v.to === "string" && safePublicLink(v.to)?.startsWith("/") ? v.to : undefined, action: typeof v.action === "string" ? v.action : undefined }));
  if (Array.isArray(raw.comparison)) result.comparison = raw.comparison.filter(row => Array.isArray(row) && row.length === 3 && row.every(x => typeof x === "string"));
  return result;
}
