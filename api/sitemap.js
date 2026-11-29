const SITE_URL = "https://www.reskonnect.org";

// Canonical public URLs only. Query-string UI states are deliberately excluded.
// Dynamic managed URLs are added from seo_public_pages_v after passing database quality gates.
const STATIC_PAGE_PATHS = [
  "/",
  "/get-started",
  "/find",
  "/findmyres",
  "/directory/residences",
  "/living",
  "/living/student-accommodation",
  "/living/private-rentals",
  "/living/parents",
  "/housing-intelligence",
  "/applications",
  "/applications/tvet",
  "/applications/university",
  "/applications/private-college",
  "/applications/checker",
  "/applications/application-readiness",
  "/applications/tvet-application-readiness",
  "/applications/university-application-readiness",
  "/applications/aps-checker",
  "/opportunities",
  "/opportunities/wil",
  "/opportunities/wil-placement-support",
  "/opportunities/internships",
  "/opportunities/seta",
  "/partners",
  "/partners/landlords",
  "/accreditation-readiness",
  "/partners/institutions",
  "/bursaries",
  "/discounts",
  "/events",
  "/campus-news",
  "/roommates",
  "/affiliates",
  "/student-accommodation",
  "/student-accommodation/pretoria",
  "/student-accommodation/pretoria-west",
  "/student-accommodation/near-tut",
  "/student-accommodation/near-tut-pretoria-west",
  "/student-accommodation/tut",
  "/student-accommodation/soshanguve",
  "/student-accommodation/ga-rankuwa",
  "/student-accommodation/mbombela",
  "/student-accommodation/polokwane",
  "/student-accommodation/single-rooms",
  "/student-accommodation/nsfas-no-top-up",
  "/student-accommodation/r1500-to-budget",
  "/student-accommodation/private-paying",
  "/student-accommodation/room-types",
  "/student-accommodation/near-tshwane-south-tvet",
  "/student-accommodation/tvet",
  "/student-accommodation/university",
  "/student-accommodation/nsfas-accredited",
  "/private-rentals",
  "/private-rentals/pretoria-west",
  "/private-rentals/bachelor-rooms-pretoria",
  "/properties",
  "/property-auctions",
  "/student-accommodation-for-sale",
  "/development-opportunities",
  "/ai",
  "/guides/how-to-find-safe-student-accommodation",
  "/guides/student-accommodation-pretoria-west",
  "/guides/tvet-application-checklist",
  "/guides/university-application-checklist",
  "/guides/what-documents-do-you-need-for-student-accommodation",
  "/terms",
  "/privacy",
];

const escapeXml = (value = "") =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
const normalizePath = (path = "/") =>
  !path || path === "/" ? "/" : `/${String(path).replace(/^\/+|\/+$/g, "")}`;
const absoluteUrl = (path = "/") => {
  const normalized = normalizePath(path);
  return `${SITE_URL}${normalized === "/" ? "" : normalized}`;
};

function getSupabaseConfig() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  // Vercel Hub uses the modern public key. The legacy names remain supported
  // for the second Vercel project during its own migration.
  const key =
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key)
    throw new Error("Supabase server environment variables are not configured");
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(url))
    throw new Error("Invalid Supabase project URL for sitemap");
  if (!(key.startsWith("sb_publishable_") || /^eyJ[A-Za-z0-9_-]+\./.test(key)))
    throw new Error("A publishable or legacy anon key is required for public sitemaps");
  return { url: url.replace(/\/$/, ""), key };
}
async function rest(path) {
  const { url, key } = getSupabaseConfig();
  // New sb_publishable_ keys are NOT JWTs; only the legacy anon JWT may be
  // sent in Authorization. The Supabase API gateway authenticates publishable
  // keys via apikey and enforces the anon role's database/RLS permissions.
  const headers = {
    apikey: key,
    Accept: "application/json",
    ...(key.startsWith("sb_publishable_") ? {} : { Authorization: `Bearer ${key}` }),
  };
  const response = await fetch(`${url}/rest/v1/${path}`, {
    headers,
  });
  if (!response.ok)
    throw new Error(`sitemap-upstream-http-${response.status}`);
  return response.json();
}
function dedupeRows(rows) {
  const byLoc = new Map();
  for (const row of rows) {
    if (!row?.loc) continue;
    const existing = byLoc.get(row.loc);
    if (!existing || (!existing.lastmod && row.lastmod))
      byLoc.set(row.loc, row);
  }
  return [...byLoc.values()].sort((a, b) => a.loc.localeCompare(b.loc));
}
function urlset(rows) {
  const urls = dedupeRows(rows)
    .map(
      ({ loc, lastmod }) =>
        `<url><loc>${escapeXml(loc)}</loc>${lastmod ? `<lastmod>${escapeXml(new Date(lastmod).toISOString())}</lastmod>` : ""}</url>`,
    )
    .join("");
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`;
}
function sitemapIndex() {
  const entries = ["pages", "residences", "properties", "opportunities"]
    .map(
      (name) =>
        `<sitemap><loc>${SITE_URL}/sitemaps/${name}.xml</loc></sitemap>`,
    )
    .join("");
  return `<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries}</sitemapindex>`;
}
async function rowsFor(type) {
  if (type === "pages") {
    const staticRows = STATIC_PAGE_PATHS.map((path) => ({
      loc: absoluteUrl(path),
      lastmod: null,
    }));
    const rows = await rest(
      "seo_public_pages_v?select=path,updated_at&order=path.asc&limit=5000",
    );
    return dedupeRows([
      ...staticRows,
      ...rows.map((row) => ({
        loc: absoluteUrl(row.path),
        lastmod: row.updated_at,
      })),
    ]);
  }
  if (type === "residences") {
    const rows = await rest(
      "reskonnect_public_catalog_v?select=slug,updated_at&is_visible=eq.true&slug=not.is.null&order=updated_at.desc&limit=5000",
    );
    return rows
      .filter((row) => row.slug)
      .map((row) => ({
        loc: absoluteUrl(`/find-my-res/${encodeURIComponent(row.slug)}`),
        lastmod: row.updated_at,
      }));
  }
  if (type === "properties") {
    const rows = await rest(
      "property_opportunities?select=slug,updated_at&is_published=eq.true&slug=not.is.null&order=updated_at.desc&limit=5000",
    );
    return rows
      .filter((row) => row.slug)
      .map((row) => ({
        loc: absoluteUrl(`/properties/${encodeURIComponent(row.slug)}`),
        lastmod: row.updated_at,
      }));
  }
  if (type === "opportunities") {
    const rows = await rest(
      "public_opportunities?select=slug,updated_at&is_published=eq.true&slug=not.is.null&order=updated_at.desc&limit=5000",
    );
    return rows
      .filter((row) => row.slug)
      .map((row) => ({
        loc: absoluteUrl(`/opportunity/${encodeURIComponent(row.slug)}`),
        lastmod: row.updated_at,
      }));
  }
  return [];
}
export default async function handler(req, res) {
  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.setHeader(
    "Cache-Control",
    "public, max-age=300, s-maxage=1800, stale-while-revalidate=86400",
  );
  res.setHeader("X-Robots-Tag", "noindex");
  try {
    const type = typeof req.query?.type === "string" ? req.query.type : null;
    if (!type) return res.status(200).send(sitemapIndex());
    if (!["pages", "residences", "properties", "opportunities"].includes(type))
      return res
        .status(404)
        .send(
          '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>',
        );
    return res.status(200).send(urlset(await rowsFor(type)));
  } catch (error) {
    // Expose only a non-sensitive error category, never credentials, DB URLs,
    // query data or stack traces. This allows production diagnosis even when
    // runtime logging is unavailable from the connected Vercel account.
    const message = String(error?.message || "");
    const status = message.match(/^sitemap-upstream-http-(\\d{3})$/)?.[1];
    const reason = status ? `upstream-${status}`
      : message.includes("environment variables") ? "configuration"
      : /fetch failed|connect|network|timeout|ENOTFOUND|ECONNREFUSED/i.test(message) ? "network"
      : "unknown";
    res.setHeader("X-SEO-Sitemap-Source", reason);
    console.error("sitemap generation failed", reason);

    if (req.query?.type === "pages") {
      // Static public discovery URLs must remain crawlable during upstream
      // outages. Managed dynamic URLs will reappear when the source recovers.
      const staticRows = STATIC_PAGE_PATHS.map((path) => ({
        loc: absoluteUrl(path), lastmod: null,
      }));
      res.setHeader("Cache-Control", "public, max-age=60, s-maxage=60");
      return res.status(200).send(urlset(staticRows));
    }
    // A failed dynamic feed is temporarily unavailable, not an empty
    // permanent inventory. 503 encourages search engines to retry.
    res.setHeader("Cache-Control", "no-store");
    return res
      .status(503)
      .send(
        '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>',
      );
  }
}
