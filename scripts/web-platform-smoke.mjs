import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createServer } from "vite";

const origin = "http://127.0.0.1:8092";
const server = await createServer({ server: { host: "127.0.0.1", port: 8092 } });
await server.listen();

const residence = {
  id: "10000000-0000-4000-8000-000000000001",
  name: "Fixture Residence",
  address: "Pretoria",
  campus: "Pretoria West (Main Campus)",
  price: 3500,
  private_price: 3500,
  available_spots: 5,
  is_visible: true,
  latitude: -25.754,
  longitude: 28.188,
  room_type: "single",
  image_url: null,
};

const routes = ["/", "/find", "/opportunities", "/ai", "/partners", "/install", "/about"];
const failures = [];
fs.mkdirSync("artifacts", { recursive: true });

const profiles = [
  {
    name: "chromium-windows-desktop",
    engine: chromium,
    viewport: { width: 1440, height: 900 },
    isMobile: false,
    hasTouch: false,
    userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36",
  },
  {
    name: "chromium-windows-compact",
    engine: chromium,
    viewport: { width: 960, height: 720 },
    isMobile: false,
    hasTouch: false,
    userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36",
  },
  {
    name: "webkit-iphone",
    engine: webkit,
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Mobile/15E148 Safari/604.1",
  },
  {
    name: "webkit-ipad-portrait",
    engine: webkit,
    viewport: { width: 1024, height: 1366 },
    isMobile: true,
    hasTouch: true,
    userAgent: "Mozilla/5.0 (iPad; CPU OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Mobile/15E148 Safari/604.1",
  },
  {
    name: "webkit-ipad-landscape",
    engine: webkit,
    viewport: { width: 1366, height: 1024 },
    isMobile: true,
    hasTouch: true,
    userAgent: "Mozilla/5.0 (iPad; CPU OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Mobile/15E148 Safari/604.1",
  },
  {
    name: "webkit-ipad-split",
    engine: webkit,
    viewport: { width: 744, height: 1133 },
    isMobile: true,
    hasTouch: true,
    userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Safari/605.1.15",
  },
  {
    name: "webkit-mac",
    engine: webkit,
    viewport: { width: 1512, height: 982 },
    isMobile: false,
    hasTouch: false,
    userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Safari/605.1.15",
  },
];

async function fulfillSupabase(route, authUnavailable = false) {
  const url = new URL(route.request().url());
  const path = url.pathname;
  const origin = route.request().headers().origin || "http://127.0.0.1:8092";
  const corsHeaders = {
      "access-control-allow-origin": origin,
      "access-control-allow-headers": "apikey,authorization,x-client-info,content-type,prefer,accept-profile,content-profile,range",
      "access-control-allow-methods": "GET,POST,PATCH,PUT,DELETE,OPTIONS",
      "access-control-expose-headers": "content-range,range-unit",
      "access-control-allow-credentials": "true",
      "vary": "Origin"
  };
  if (route.request().method() === "OPTIONS") {
    return route.fulfill({ status: 204, headers: corsHeaders, body: "" });
  }
  if (authUnavailable && path.includes("/auth/v1/")) return route.fulfill({status:503,contentType:"application/json",headers:corsHeaders,body:JSON.stringify({message:"fixture authentication outage"})});
  let body = {};

  if (path.includes("/auth/v1/user")) {
    body = { user: null };
  } else if (path.includes("/auth/v1/token")) {
    body = { session: null, user: null };
  } else if (path.includes("/rest/v1/rpc/get_my_access_context")) {
    body = {};
  } else if (path.endsWith("/rest/v1/innovation_learning")) {
    body = [{id:"course-fixture",title:"Fixture AI course",track:"AI",kind:"lesson",summary:"A public learning resource",content:"Complete this exercise.",resource_url:"",starts_at:null,minutes:25,sort_order:1,published:true}];
  } else if (path.endsWith("/rest/v1/innovation_demo_events")) {
    // A failure in an unrelated programme service must not suppress free courses.
    return route.fulfill({status:503,contentType:"application/json",headers:corsHeaders,body:JSON.stringify({message:"fixture Demo Day outage"})});
  } else if (path.includes("/rest/v1/rpc/reskonnect_opportunity_feed")) {
    body = { items: [{ id: "opp-public-1", title: "Fixture Opportunity", organisation: "ResKonnect", to_path: "/opportunities", match_reason: "Public fixture" }] };
  } else if (path.includes("/rest/v1/rpc/virtual_tour_public_snapshot")) {
    body = {
      tour: { id: "30000000-0000-4000-8000-000000000001", title: "Fixture 360", workspace_type: "standalone" },
      workspace: { type: "standalone", label: "Fixture 360" },
      residence: null,
      scenes: [],
      hotspots: [],
      connections: [],
    };
  } else if ((path.includes("/rest/v1/residences") || path.includes("/rest/v1/reskonnect_public_catalog_v"))) {
    body = [residence];
  } else if (path.includes("/rest/v1/rk_visual_page_sections") && url.searchParams.get("page_key")==="eq.landing") {
    // Deliberately use nonzero positions; DOM order alone does not establish
    // visual order in the landing page's flex column.
    body = ["hero","search","spotlight","top3","vision","cities","pillars","gmail-privacy","student-care","intake","automation","resmap","audience","trusted","categories","accreditation","about","landlord","benefits","faq","contact","seo-links"].map((key,i)=>({page_key:"landing",section_key:key,title:key,position:(i+1)*10,visible:true,required:true,editable_copy:false,headline:"",subtitle:""}));
  } else if (path.includes("/rest/v1/partner_showcase")) {
    body = ["Start To Up","Campbites","Tumelo Sithole"].map((name,i)=>({id:"fixture-partner-"+i,slug:"fixture-"+i,name,relationship_type:"partner",logo_url:"/logo.png",website_url:"/career-education/tumelo",show_in_marquee:true,is_featured:true,is_published:true,sort_order:i}));
  } else if (path.includes("/rest/v1/residence_room_types")) {
    body = [];
  } else if (path.includes("/rest/v1/resmap_campuses")) {
    body = [{ id: "c1", campus_key: "pretoria-west", name: "Pretoria West (Main Campus)", latitude: -25.754, longitude: 28.188, is_active: true }];
  } else if (path.includes("/rest/v1/resmap_map_config")) {
    body = { google_maps_enabled: false, raster_primary_url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png", raster_fallback_url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png" };
  } else if (path.includes("/rest/v1/")) {
    body = path.includes("/rpc/") ? {} : [];
  }

  return route.fulfill({
    status: 200,
    contentType: "application/json",
    headers: corsHeaders,
    body: JSON.stringify(body),
  });
}

async function mockNetwork(context, network) {
  await context.route("**/*", async route => {
    const req = route.request();
    const url = new URL(req.url());

    if (url.origin === origin) return route.continue();
    if (url.hostname.endsWith(".supabase.co")) return fulfillSupabase(route, network.authUnavailable);

    if (
      url.hostname.includes("tile.openstreetmap.org") ||
      url.hostname.includes("openstreetmap.fr") ||
      ["image", "font", "media"].includes(req.resourceType())
    ) {
      return route.fulfill({ status: 204, headers: { "access-control-allow-origin": "*" }, body: "" });
    }

    // Optional third-party scripts/styles are neutralized rather than networked.
    // The script stub must be valid in both classic and module contexts. Using
    // `export {};` breaks classic script execution in Chromium and WebKit.
    if (req.resourceType() === "script") {
      return route.fulfill({ status: 200, contentType: "application/javascript", headers: { "access-control-allow-origin": "*" }, body: "/* rk external script stub */" });
    }
    if (req.resourceType() === "stylesheet") {
      return route.fulfill({ status: 200, contentType: "text/css", headers: { "access-control-allow-origin": "*" }, body: "" });
    }
    return route.fulfill({ status: 204, headers: { "access-control-allow-origin": "*" }, body: "" });
  });
}

try {
  for (const profile of profiles) {
    const browser = await profile.engine.launch({ headless: true });
    try {
      const context = await browser.newContext({
        viewport: profile.viewport,
        isMobile: profile.isMobile,
        hasTouch: profile.hasTouch,
        userAgent: profile.userAgent,
        serviceWorkers: "block",
        locale: "en-ZA",
      });
      const network={authUnavailable:false};
      await mockNetwork(context,network);

      // Use an isolated page per route. WebKit can report aborted dynamic imports
      // from a previous SPA navigation as page errors when the next route begins,
      // even though the destination route itself is healthy. Fresh pages make this
      // a deterministic route-render test instead of a navigation-race test.
      for (const routePath of routes) {
        const page = await context.newPage();
        const errors = [];
        page.on("pageerror", error => errors.push(error.message));
        try {
          await page.goto(origin + routePath, { waitUntil: "domcontentloaded", timeout: 30_000 });
          await page.waitForTimeout(700);

          assert.equal(
            await page.getByText("Something went wrong", { exact: true }).count(),
            0,
            `${profile.name} ${routePath}: error boundary rendered`,
          );
          assert.deepEqual(errors, [], `${profile.name} ${routePath}: ${errors.join("; ")}`);

          const overflow = await page.evaluate(() => ({
            viewport: document.documentElement.clientWidth,
            html: document.documentElement.scrollWidth,
            body: document.body.scrollWidth,
            path: location.pathname,
          }));
          assert.ok(overflow.html <= overflow.viewport + 4, `${profile.name} ${routePath}: html horizontal overflow ${JSON.stringify(overflow)}`);
          assert.ok(overflow.body <= overflow.viewport + 4, `${profile.name} ${routePath}: body horizontal overflow ${JSON.stringify(overflow)}`);
          if(routePath==="/opportunities"){
            await page.getByRole("heading",{name:"Free courses & Innovation Build Lab"}).waitFor({timeout:15000});
            await page.getByText("Fixture AI course",{exact:false}).first().waitFor({state:"visible",timeout:15000});
            assert.equal(await page.getByTestId("innovation-course-count").innerText(),"1 published learning items");
            assert.equal(await page.getByRole("link",{name:"Browse free courses"}).count(),1);
            console.log("PASS",profile.name,"public course visible without expanding despite unrelated Demo Day failure");
          }
          if(routePath==="/"){
            await page.locator("#landing-partners .rk-partner-logo").first().waitFor({timeout:15000});
            await page.waitForFunction(()=>getComputedStyle(document.querySelector('[data-rk-visual-section="hero"]')).order==="10",null,{timeout:15000});
            const ribbon=await page.evaluate(()=>{
              const hero=document.querySelector('[data-rk-visual-section="hero"]');
              const top=document.querySelector('[data-rk-visual-section="top3"]');
              const band=document.querySelector("#landing-partners");
              const logo=band.querySelector(".rk-partner-logo");
              return {heroBottom:hero.getBoundingClientRect().bottom,topBottom:top.getBoundingClientRect().bottom,ribbonTop:band.getBoundingClientRect().top,ribbonWidth:band.getBoundingClientRect().width,ribbonHeight:band.getBoundingClientRect().height,logoHeight:logo.getBoundingClientRect().height,viewport:document.documentElement.clientWidth};
            });
            assert.ok(ribbon.ribbonTop>=Math.max(ribbon.heroBottom,ribbon.topBottom)-1,`Partner ribbon above primary residences: ${JSON.stringify(ribbon)}`);
            assert.ok(ribbon.ribbonWidth>=ribbon.viewport-4,`Partner ribbon not full width: ${JSON.stringify(ribbon)}`);
            assert.ok(ribbon.logoHeight<=49&&ribbon.ribbonHeight<=110,`Partner ribbon too large: ${JSON.stringify(ribbon)}`);
            console.log("PASS",profile.name,"partner ribbon visual order and compact dimensions",JSON.stringify(ribbon));
          }
          console.log("PASS", profile.name, routePath);
        } catch (error) {
          const message = error instanceof Error ? error.stack || error.message : String(error);
          failures.push({ profile: profile.name, route: routePath, message, pageErrors: [...errors], url: page.url() });
          console.error("FAIL", profile.name, routePath, message);
        } finally {
          await page.close();
        }
      }

      // A real Chromium/WebKit iframe smoke for the editor's public canvas.
      // Anonymous visitors must see content but never receive edit controls.
      // The production-only X-Frame-Options / CSP policy is checked separately
      // by admin-visual-studio-regression.test.mjs.
      if (["chromium-windows-desktop","webkit-iphone"].includes(profile.name)) {
        const previewPage = await context.newPage();
        try {
          await previewPage.goto(origin + "/about", { waitUntil: "domcontentloaded", timeout: 30_000 });
          for (const path of ["/?rk_visual_preview=1", "/findmyres?rk_visual_preview=1"]) {
            await previewPage.evaluate(src => {
              const f = document.createElement("iframe");
              f.setAttribute("data-rk-preview-test", "true");
              f.src = src;
              f.style.width = "390px";
              f.style.height = "500px";
              document.body.appendChild(f);
            }, origin + path);
            await previewPage.waitForFunction(() => {
              const f = document.querySelector("iframe[data-rk-preview-test]");
              return Boolean(f?.contentDocument?.querySelector("[data-rk-visual-section]"));
            }, null, { timeout: 18_000 });
            const unauthorizedEditors = await previewPage.evaluate(() => {
              const f = document.querySelector("iframe[data-rk-preview-test]");
              return f?.contentDocument?.querySelectorAll("[data-rk-visual-edit]").length || 0;
            });
            assert.equal(unauthorizedEditors, 0, "Anonymous public iframe must not gain God Mode edit tools");
            await previewPage.evaluate(() => document.querySelector("iframe[data-rk-preview-test]")?.remove());
            console.log("PASS", profile.name, "same-origin visual iframe", path);
          }
        } catch (error) {
          failures.push({ profile: profile.name, route: "visual-preview", message: String(error), url: previewPage.url() });
          console.error("FAIL", profile.name, "visual-preview", error);
        } finally {
          await previewPage.close();
        }
      }

      const installPage = await context.newPage();
      await installPage.goto(origin + "/install", { waitUntil: "domcontentloaded" });
      await installPage.getByRole("heading", { name: "Install ResKonnect" }).waitFor({ timeout: 10_000 });
      await installPage.keyboard.press("Tab");
      const focusTag = await installPage.evaluate(() => document.activeElement?.tagName || "");
      assert.notEqual(focusTag, "BODY", `${profile.name}: keyboard navigation did not move focus`);
      await installPage.close();

      const connectivityPage = await context.newPage();
      await connectivityPage.goto(origin + "/about", { waitUntil: "domcontentloaded" });
      // Wait for the real listener, not merely the HTML shell or deferred React bundle.
      await connectivityPage.waitForFunction(() => document.documentElement.dataset.rkConnectivityReady === "true", null, { timeout: 12_000 });
      await connectivityPage.evaluate(() => window.dispatchEvent(new Event("offline")));
      await connectivityPage.getByText(/You're offline/).waitFor({ timeout: 5_000 });
      await connectivityPage.evaluate(() => window.dispatchEvent(new Event("online")));
      await connectivityPage.getByText(/You're offline/).waitFor({ state: "detached", timeout: 5_000 });
      await connectivityPage.evaluate(() => window.dispatchEvent(new CustomEvent("rk-network-degraded")));
      await connectivityPage.getByText(/live service is not responding/).waitFor({ timeout: 5_000 });
      await connectivityPage.evaluate(() => window.dispatchEvent(new CustomEvent("rk-network-recovered")));
      await connectivityPage.getByText(/live service is not responding/).waitFor({ state: "detached", timeout: 5_000 });
      // Keep the mocked Auth endpoint down throughout the unrelated REST recovery.
      // A genuine recovery of Auth itself would correctly clear the warning.
      network.authUnavailable=true;
      const authStatus = await connectivityPage.evaluate(async () => {
        const {resilientSupabaseFetch,EXTERNAL_SUPABASE_URL}=await import("/src/integrations/supabase/client.ts");
        return (await resilientSupabaseFetch(EXTERNAL_SUPABASE_URL+"/auth/v1/user")).status;
      });
      assert.equal(authStatus,503,"real transport did not receive mocked Auth outage");
      await connectivityPage.getByText(/sign[-\s]in is temporarily unavailable on the server/).waitFor({ timeout: 5_000 });
      // A successful unrelated REST response must not hide an Auth outage.
      await connectivityPage.evaluate(() => window.dispatchEvent(new CustomEvent("rk-network-recovered")));
      await connectivityPage.getByText(/sign[-\s]in is temporarily unavailable on the server/).waitFor({ timeout: 5_000 });
      network.authUnavailable=false;
      const recoveredStatus=await connectivityPage.evaluate(async () => {
        const {resilientSupabaseFetch,EXTERNAL_SUPABASE_URL}=await import("/src/integrations/supabase/client.ts");
        return (await resilientSupabaseFetch(EXTERNAL_SUPABASE_URL+"/auth/v1/user")).status;
      });
      assert.equal(recoveredStatus,200,"real transport did not receive mocked Auth recovery");
      await connectivityPage.getByText(/sign[-\s]in is temporarily unavailable on the server/).waitFor({ state: "detached", timeout: 5_000 });
      await connectivityPage.close();

      await context.close();
    } finally {
      await browser.close();
    }
  }

  fs.writeFileSync("artifacts/web-platform-smoke.json", JSON.stringify({ failures }, null, 2));
  if (failures.length) {
    throw new Error(`Cross-browser public smoke failed with ${failures.length} failure(s). See artifacts/web-platform-smoke.json.`);
  }
  console.log(`Cross-browser responsive public smoke passed (${profiles.length} profiles × ${routes.length} routes).`);
} finally {
  if (!fs.existsSync("artifacts/web-platform-smoke.json")) {
    fs.writeFileSync("artifacts/web-platform-smoke.json", JSON.stringify({ failures }, null, 2));
  }
  await server.close();
}
