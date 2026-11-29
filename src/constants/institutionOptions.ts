/**
 * SINGLE SOURCE OF TRUTH for institution type -> institutions -> campuses.
 *
 * Never hardcode campus lists in components again. The guide step, Find My Res
 * filters, the Applications readiness page and admin tooling must all read from
 * here so a "University" selection can never surface a TVET college option.
 */

export type InstitutionTypeKey = "university" | "tvet" | "private_college" | "other";

export interface CampusOption {
  value: string;
  label: string;
  /** Extra strings used for fuzzy matching against residence campus/address/tags. */
  aliases?: string[];
}

export interface InstitutionOption {
  value: string;
  label: string;
  /** Tag written to intent + matched against residences.institution_tags */
  tag: string;
  campuses: CampusOption[];
}

export const UNIVERSITIES: InstitutionOption[] = [
  {
    value: "TUT",
    label: "Tshwane University of Technology (TUT)",
    tag: "tut",
    campuses: [
      { value: "Pretoria West", label: "TUT Pretoria West", aliases: ["pretoria west", "pretoria (main campus)", "pretoria campus", "main campus"] },
      { value: "Arcadia", label: "TUT Arcadia", aliases: ["arcadia"] },
      { value: "Arts (Pretoria)", label: "TUT Arts (Pretoria)", aliases: ["arts campus"] },
      { value: "Soshanguve North", label: "TUT Soshanguve North", aliases: ["soshanguve north", "sosh north", "sosha north"] },
      { value: "Soshanguve South", label: "TUT Soshanguve South", aliases: ["soshanguve south", "sosh south", "sosha south"] },
      { value: "Ga-Rankuwa", label: "TUT Ga-Rankuwa", aliases: ["ga-rankuwa", "ga rankuwa", "garankuwa", "ga-rank"] },
      { value: "Polokwane", label: "TUT Polokwane", aliases: ["polokwane"] },
      { value: "Mbombela", label: "TUT Mbombela (Nelspruit)", aliases: ["mbombela", "nelspruit"] },
      { value: "eMalahleni", label: "TUT eMalahleni (Witbank)", aliases: ["emalahleni", "witbank", "emala"] },
    ],
  },
  {
    value: "UP",
    label: "University of Pretoria (UP)",
    tag: "up",
    campuses: [
      { value: "Hatfield", label: "UP Hatfield", aliases: ["hatfield"] },
      { value: "Hillcrest", label: "UP Hillcrest", aliases: ["hillcrest"] },
      { value: "Groenkloof", label: "UP Groenkloof", aliases: ["groenkloof"] },
      { value: "Prinshof", label: "UP Prinshof", aliases: ["prinshof"] },
      { value: "UP Mamelodi", label: "UP Mamelodi", aliases: ["mamelodi"] },
      { value: "Onderstepoort", label: "UP Onderstepoort", aliases: ["onderstepoort"] },
      { value: "UP GIBS", label: "UP Gordon Institute of Business Science (GIBS)", aliases: ["gibs", "illovo"] },
    ],
  },
  {
    value: "UNISA",
    label: "University of South Africa (UNISA)",
    tag: "unisa",
    campuses: [
      { value: "Muckleneuk", label: "UNISA Muckleneuk", aliases: ["muckleneuk", "sunnyside"] },
      { value: "Sunnyside", label: "UNISA Sunnyside", aliases: ["sunnyside"] },
    ],
  },
];

export const TVET_COLLEGES: InstitutionOption[] = [
  {
    value: "Tshwane South TVET College",
    label: "Tshwane South TVET College",
    tag: "tshwane-south",
    campuses: [
      { value: "Tshwane South Pretoria West", label: "TSC Pretoria West", aliases: ["pretoria west"] },
      { value: "Tshwane South Atteridgeville", label: "TSC Atteridgeville", aliases: ["atteridgeville"] },
      { value: "Tshwane South Centurion", label: "TSC Centurion", aliases: ["centurion"] },
      { value: "Tshwane South Odi", label: "TSC Odi", aliases: ["odi"] },
    ],
  },
  {
    value: "Tshwane North TVET College",
    label: "Tshwane North TVET College",
    tag: "tshwane-north",
    campuses: [
      { value: "Tshwane North Pretoria", label: "TNC Pretoria (Arcadia)", aliases: ["tnc arcadia", "tnc pretoria", "tshwane north arcadia", "arcadia", "pretoria cbd"] },
      { value: "Tshwane North Mamelodi", label: "TNC Mamelodi", aliases: ["mamelodi"] },
      { value: "Tshwane North Rosslyn", label: "TNC Rosslyn", aliases: ["rosslyn"] },
      { value: "Tshwane North Soshanguve North", label: "TNC Soshanguve North", aliases: ["soshanguve north", "sosh north", "sosha north"] },
      { value: "Tshwane North Soshanguve South", label: "TNC Soshanguve South", aliases: ["soshanguve south", "sosh south", "sosha south"] },
      { value: "Tshwane North Temba", label: "TNC Temba", aliases: ["temba"] },
    ],
  },
  {
    value: "Ekurhuleni West TVET College",
    label: "Ekurhuleni West TVET College",
    tag: "ekurhuleni-west",
    campuses: [{ value: "Ekurhuleni West Germiston", label: "Ekurhuleni West — Germiston", aliases: ["germiston"] }],
  },
  {
    value: "Sedibeng TVET College",
    label: "Sedibeng TVET College",
    tag: "sedibeng",
    campuses: [{ value: "Sedibeng Vanderbijlpark", label: "Sedibeng — Vanderbijlpark", aliases: ["vanderbijlpark"] }],
  },
];

export const PRIVATE_COLLEGES: InstitutionOption[] = [
  {
    value: "Boston City Campus",
    label: "Boston City Campus",
    tag: "boston",
    campuses: [{ value: "Boston Pretoria", label: "Boston — Pretoria", aliases: ["pretoria"] }],
  },
  {
    value: "Damelin",
    label: "Damelin",
    tag: "damelin",
    campuses: [{ value: "Damelin Pretoria", label: "Damelin — Pretoria", aliases: ["pretoria"] }],
  },
  {
    value: "Rosebank College",
    label: "Rosebank College",
    tag: "rosebank",
    campuses: [{ value: "Rosebank Pretoria", label: "Rosebank College — Pretoria", aliases: ["pretoria"] }],
  },
  {
    value: "Richfield",
    label: "Richfield",
    tag: "richfield",
    campuses: [{ value: "Richfield Pretoria", label: "Richfield — Pretoria", aliases: ["pretoria"] }],
  },
];

/** Generic areas — used for "Other" and for non-student private tenants. */
export const GENERIC_AREAS: CampusOption[] = [
  { value: "Pretoria CBD", label: "Pretoria CBD" },
  { value: "Pretoria West", label: "Pretoria West" },
  { value: "Hatfield", label: "Hatfield" },
  { value: "Sunnyside", label: "Sunnyside" },
  { value: "Arcadia", label: "Arcadia" },
  { value: "Atteridgeville", label: "Atteridgeville" },
  { value: "Soshanguve", label: "Soshanguve", aliases:["sosha","sosh"] },
  { value: "Ga-Rankuwa", label: "Ga-Rankuwa" },
  { value: "Mamelodi", label: "Mamelodi" },
  { value: "Centurion", label: "Centurion" },
  { value: "Midrand", label: "Midrand" },
  { value: "Mbombela", label: "Mbombela (Nelspruit)", aliases:["nelspruit"] },
  { value: "Polokwane", label: "Polokwane" },
  { value: "eMalahleni", label: "eMalahleni (Witbank)", aliases:["witbank","emala"] },
  { value: "Rosslyn", label: "Rosslyn" },
  { value: "Temba", label: "Temba" },
  { value: "Odi", label: "Odi" },
];

export const INSTITUTIONS_BY_TYPE: Record<Exclude<InstitutionTypeKey, "other">, InstitutionOption[]> = {
  university: UNIVERSITIES,
  tvet: TVET_COLLEGES,
  private_college: PRIVATE_COLLEGES,
};

export const INSTITUTION_TYPE_LABELS: Record<InstitutionTypeKey, string> = {
  university: "University",
  tvet: "TVET College",
  private_college: "Private College",
  other: "Other",
};

/** Institutions for a given type. "other" has none — use GENERIC_AREAS instead. */
export function getInstitutions(type?: InstitutionTypeKey): InstitutionOption[] {
  if (!type || type === "other") return [];
  return INSTITUTIONS_BY_TYPE[type] ?? [];
}

/**
 * Campus options for a given institution type (and optionally a specific
 * institution). Never mixes types — a university selection can never return a
 * TVET campus.
 */
export function getCampusOptions(type?: InstitutionTypeKey, institution?: string): CampusOption[] {
  if (!type || type === "other") return GENERIC_AREAS;
  const institutions = getInstitutions(type);
  const scoped = institution ? institutions.filter((i) => i.value === institution) : institutions;
  const seen = new Set<string>();
  const out: CampusOption[] = [];
  for (const inst of scoped) {
    for (const c of inst.campuses) {
      if (seen.has(c.value)) continue;
      seen.add(c.value);
      out.push(c);
    }
  }
  return out;
}

/** The finder exposes every supported campus when no institution is selected.
 * Keep getCampusOptions unchanged for the institution-specific onboarding guide.
 */
export function getDiscoveryCampusOptions(type?: InstitutionTypeKey): CampusOption[] {
  if(type) return getCampusOptions(type);
  const options=[...UNIVERSITIES,...TVET_COLLEGES,...PRIVATE_COLLEGES].flatMap(i=>i.campuses);
  return [...options,...GENERIC_AREAS.filter(a=>!options.some(c=>c.value===a.value))];
}
export function findCampusOption(type: InstitutionTypeKey | undefined, value: string): CampusOption | undefined {
  return getDiscoveryCampusOptions(type).find((c) => c.value === value)
    ?? getDiscoveryCampusOptions().find(c=>c.value===value);
}
export const campusSearchText=(value:unknown)=>String(value??"").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g," ").trim();
export function searchCampusOptions(query:string,type?:InstitutionTypeKey): CampusOption[]{
 const q=campusSearchText(query);
 if(!q)return [];
 return getDiscoveryCampusOptions(type).filter(c=>[c.value,c.label,...(c.aliases||[])].some(s=>campusSearchText(s).includes(q)));
}
export function exactCampusSearch(query:string,type?:InstitutionTypeKey):CampusOption|undefined{
 const q=campusSearchText(query);
 if(!q)return undefined;
 const options=getDiscoveryCampusOptions(type);
 const direct=options.filter(c=>[c.value,c.label,c.label.replace(/\s*\([^)]*\)\s*$/,"")].some(s=>campusSearchText(s)===q));
 if(direct.length===1)return direct[0];
 const aliases=options.filter(c=>c.aliases?.some(a=>campusSearchText(a)===q));
 return aliases.length===1?aliases[0]:undefined;
}

export function getInstitutionTag(type?: InstitutionTypeKey, institution?: string): string | undefined {
  if (!institution) return undefined;
  return getInstitutions(type).find((i) => i.value === institution)?.tag;
}

const norm = campusSearchText;

/**
 * Fuzzy campus match. Backend campus labels drift ("Pretoria West (Main Campus)"
 * vs "Pretoria West"), so we compare normalised substrings plus known aliases
 * across campus, address and institution tags.
 */
export function residenceMatchesCampus(residence: any, campusValue?: string, type?: InstitutionTypeKey): boolean {
  if (!campusValue) return true;
  const option = findCampusOption(type, campusValue);
  const needles = [campusValue, ...(option?.aliases ?? [])].map(norm).filter(Boolean);
  const haystack = [
    residence?.campus,
    residence?.address,
    residence?.city,
    residence?.canonical_city,
    residence?.section_category,
    ...(Array.isArray(residence?.institution_tags) ? residence.institution_tags : []),
    ...(Array.isArray(residence?.audience_tags) ? residence.audience_tags : []),
  ]
    .map(norm)
    .join(" | ");

  return needles.some(n=>n.length>=3&&(` ${haystack} `).includes(` ${n} `));
}

/** Budget chips used by the guide and Find My Res. */
export const BUDGET_OPTIONS = [1500, 2500, 3500, 5000, 8000] as const;
