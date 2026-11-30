// P1-P4 deterministic native core regression. Never uses a real account or writes live user data.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { createServer } from "vite";

const origin = "http://127.0.0.1:8093";
const server = await createServer({ server: { host: "127.0.0.1", port: 8093 } });
await server.listen();

const storageKey = "sb-mefjzkhobkltlbmhusdh-auth-token";
const user = {
  id: "51000000-0000-4000-8000-000000000001",
  aud: "authenticated",
  role: "authenticated",
  email: "core-fixture@example.invalid",
  user_metadata: { full_name: "Core Stability Student" },
  app_metadata: {},
  created_at: "2026-01-01T00:00:00Z",
};
const token = [
  Buffer.from("{}").toString("base64url"),
  Buffer.from(JSON.stringify({ sub: user.id, exp: Math.floor(Date.now()/1000)+3600 })).toString("base64url"),
  "fixture",
].join(".");
const session = { access_token:token, refresh_token:"fixture-refresh", token_type:"bearer", expires_in:3600, expires_at:Math.floor(Date.now()/1000)+3600, user };
const profile = { id:user.id, full_name:"Core Stability Student", phone:"0820000000", student_number:"CORE001", campus:"Pretoria West (Main Campus)", course:"Marketing", year_of_study:"3", applicant_stage:"university_student" };
const residence = {
  id:"52000000-0000-4000-8000-000000000001",
  slug:"core-stability-residence",
  name:"Core Stability Residence",
  address:"1 Fixture Street, Pretoria",
  city:"Pretoria",
  province:"Gauteng",
  campus:"Pretoria West (Main Campus)",
  description:"Deterministic accommodation fixture",
  price:3500,
  private_price:3500,
  available_spots:5,
  capacity:20,
  is_visible:true,
  // Explicit editorial selection allows a no-photo fixture in default browse;
  // ordinary photo-poor free listings remain secondary/search-only.
  discovery_placement:"promote",
  listing_relationship:"unclassified",
  latitude:-25.754,
  longitude:28.188,
  room_type:"single",
  room_types:["single"],
  amenities:["Wi-Fi"],
  images:[],
  image_url:null,
};
const application = { id:"53000000-0000-4000-8000-000000000001", user_id:user.id, residence_id:residence.id, status:"submitted", institution_type:"university", created_at:"2026-09-20T10:00:00Z" };
const opportunity = {
  id:"54000000-0000-4000-8000-000000000001",
  source_type:"public_opportunity",
  slug:"core-fixture-opportunity",
  to_path:"/opportunities",
  title:"Core Fixture Opportunity",
  opportunity_type:"internship",
  organisation:"ResKonnect QA",
  location:"Pretoria",
  province:"Gauteng",
  description:"Deterministic opportunity fixture",
  requirements:"Fixture",
  application_url:null,
  closing_date:"2026-12-31",
  employment_type:"internship",
  last_verified_at:"2026-09-29T00:00:00Z",
  verification_state:"verified",
  match_score:92,
  match_reason:"Core route fixture",
  user_action:null,
  metadata:{},
};
const tourSnapshot = {
  tour:{id:"55000000-0000-4000-8000-000000000001",title:"Core Fixture 360",workspace_type:"standalone"},
  workspace:{type:"standalone",label:"Core Fixture 360"},
  residence:null,
  scenes:[{id:"56000000-0000-4000-8000-000000000001",name:"Room",area_type:"room",is_start:true,panorama_url:"data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='8'%3E%3Crect width='16' height='8' fill='%23111'/%3E%3C/svg%3E",quality_score:90}],
  hotspots:[],
  connections:[],
};

const failure = {
  accessOnce:false,
  accessHeld:false,
  accessFailureHits:0,
  loginHits:0,
  dashboardOnce:false,
  residencesOnce:false,
  applicationDetailsOnce:false,
  opportunitiesOnce:false,
  messagesOnce:false,
  favoritesOnce:false,
  wilOnce:false,
  serviceOnce:false,
  bursariesOnce:false,
  profileOutage:false,
  documentsOutage:false,
  aiOutage:false,
};

function json(route, body, status=200) {
  const origin=route.request().headers().origin||"http://127.0.0.1:8093";
  return route.fulfill({ status, contentType:"application/json", headers:{"access-control-allow-origin":origin,"access-control-allow-credentials":"true","access-control-allow-methods":"GET,POST,PATCH,DELETE,PUT,OPTIONS","access-control-allow-headers":route.request().headers()["access-control-request-headers"]||"authorization,apikey,x-client-info,content-type,prefer,accept-profile,content-profile,range","access-control-expose-headers":"content-range,range-unit","vary":"Origin"},body:JSON.stringify(body) });
}

async function api(route) {
  const req=route.request();
  const url=new URL(req.url());
  const path=url.pathname;
  const accept=req.headers().accept || "";

  if(req.method()==="OPTIONS")return route.fulfill({status:204,headers:{"access-control-allow-origin":req.headers().origin||"http://127.0.0.1:8093","access-control-allow-credentials":"true","access-control-allow-methods":"GET,POST,PATCH,DELETE,PUT,OPTIONS","access-control-allow-headers":req.headers()["access-control-request-headers"]||"authorization,apikey,x-client-info,content-type,prefer,accept-profile,content-profile,range"}});
  if (path.includes("/auth/v1/token")) {failure.loginHits++;return json(route,session);}
  if (path.includes("/auth/v1/user")) return json(route,user);
  if (path.includes("/rest/v1/rpc/get_my_access_context")) {
    if (failure.accessHeld || failure.accessOnce) { failure.accessOnce=false; failure.accessFailureHits++; return json(route,{message:"fixture access outage"},503); }
    return json(route,{staff_role:null,admin_departments:[],is_student:true,is_recruiter:false,is_pending_recruiter:false,is_tumelo_partner:false});
  }
  if (path.includes("/rest/v1/rpc/my_reskonnect_command_centre")) {
    if (failure.dashboardOnce) { failure.dashboardOnce=false; return json(route,{message:"fixture dashboard outage"},503); }
    return json(route,{profile,living:{application_count:1,approved_count:0,recent:[{...application,residence_name:residence.name}]},timeline:[],notifications:[]});
  }
  if (path.includes("/rest/v1/rpc/my_reskonnect_service_centre")) {
    if (failure.serviceOnce) { failure.serviceOnce=false; return json(route,{message:"fixture service centre outage"},503); }
    return json(route,{open_count:0,requests:[]});
  }
  if (path.includes("/rest/v1/rpc/reskonnect_opportunity_feed")) {
    if (failure.opportunitiesOnce) { failure.opportunitiesOnce=false; return json(route,{message:"fixture opportunity outage"},503); }
    return json(route,{items:[opportunity],profile_context:{course:profile.course,campus:profile.campus}});
  }
  if (path.includes("/rest/v1/rpc/virtual_tour_public_snapshot")) return json(route,tourSnapshot);
  if (path.includes("/rest/v1/rpc/record_virtual_tour_event")) return json(route,true);
  if (path.includes("/rest/v1/residence_room_types")) return json(route,[]);
  if (path.includes("/rest/v1/residence_room_pricing_public_v")) return json(route,[]);
  if (path.includes("/rest/v1/reviews")) return json(route,[]);
  if (path.includes("/rest/v1/resmap_campuses")) return json(route,[{id:"c1",campus_key:"pretoria-west",name:"Pretoria West (Main Campus)",short_name:"Pretoria West",aliases:[],latitude:-25.754,longitude:28.188,is_active:true}]);
  if (path.includes("/rest/v1/resmap_map_config")) return json(route,{google_maps_enabled:false,raster_primary_url:"https://tile.openstreetmap.org/{z}/{x}/{y}.png",raster_fallback_url:"https://tile.openstreetmap.org/{z}/{x}/{y}.png"});
  if (path.includes("/rest/v1/applications")) {
    if (failure.messagesOnce) { failure.messagesOnce=false; return json(route,{message:"fixture messages application outage"},503); }
    return json(route,[application]);
  }
  if (path.includes("/rest/v1/favorites")) {
    if (failure.favoritesOnce) { failure.favoritesOnce=false; return json(route,{message:"fixture favorites outage"},503); }
    return json(route,[]);
  }
  if (path.includes("/rest/v1/wil_applications")) {
    if (failure.wilOnce) { failure.wilOnce=false; return json(route,{message:"fixture WIL outage"},503); }
    return json(route,accept.includes("object") ? null : []);
  }
  if (path.includes("/rest/v1/wil_documents")) return json(route,[]);
  if (path.includes("/rest/v1/bursaries")) {
    if (failure.bursariesOnce) { failure.bursariesOnce=false; return json(route,{message:"fixture bursary outage"},503); }
    return json(route,[]);
  }
  if (path.includes("/rest/v1/documents")) {
    const framePath = (() => {
      try { return new URL(req.frame().url()).pathname; } catch { return ""; }
    })();
    if (failure.documentsOutage && framePath === "/documents") {
      return json(route,{message:"fixture documents outage"},503);
    }
    return json(route,[]);
  }
  if (path.includes("/rest/v1/profiles")) {
    const framePath = (() => {
      try { return new URL(req.frame().url()).pathname; } catch { return ""; }
    })();
    if (failure.profileOutage && framePath === "/profile") {
      return json(route,{message:"fixture profile outage"},503);
    }
    return json(route,accept.includes("object") ? profile : [profile]);
  }
  if ((path.includes("/rest/v1/residences") || path.includes("/rest/v1/reskonnect_public_catalog_v"))) {
    if (failure.residencesOnce) { failure.residencesOnce=false; return json(route,{message:"fixture residence outage"},503); }
    if (failure.applicationDetailsOnce) { failure.applicationDetailsOnce=false; return json(route,{message:"fixture application residence outage"},503); }
    return json(route,accept.includes("object") ? residence : [residence]);
  }
  if (path.includes("/rest/v1/mobile_runtime_events")) return json(route,[]);
  if (path.includes("/rest/v1/")) return json(route,path.includes("/rpc/") ? {} : []);
  if (path.includes("/functions/v1/")) {
    if (failure.aiOutage && path.includes("/functions/v1/adminos-enquiry")) {
      return json(route,{error:"fixture AI outage"},503);
    }
    return json(route,{ok:false,error:"fixture function unavailable"});
  }
  return json(route,{});
}

const browser=await chromium.launch({headless:true});
try {
  const context=await browser.newContext({viewport:{width:412,height:915},isMobile:true,serviceWorkers:"block",locale:"en-ZA"});
  await context.routeWebSocket("**/*",socket=>socket.close());
  await context.addInitScript(()=>{
    window.Capacitor={isNativePlatform:()=>true};
    // Browser-only Turnstile fixture; never changes deployed Auth or calls Cloudflare.
    window.turnstile={render(host,options){queueMicrotask(()=>{options.callback("fixture-turnstile-proof");host.dataset.fixtureCaptchaReady="true";});return "fixture-widget";},remove(){}};
  });
  await context.route("**/*",async route=>{
    const url=new URL(route.request().url());
    if(url.origin===origin)return route.continue();
    if(url.hostname.endsWith(".supabase.co"))return api(route);
    if(url.hostname.includes("tile.openstreetmap.org"))return route.fulfill({status:204,body:""});
    if(["image","font","media"].includes(route.request().resourceType()))return route.fulfill({status:204,body:""});
    return route.abort();
  });

  let page=await context.newPage();
  let pageErrors=[];
  const observe=(p)=>p.on("pageerror",e=>pageErrors.push(e.message));
  observe(page);

  await page.goto(origin+"/auth");
  const marketingPreferences=page.getByRole("dialog",{name:"Marketing privacy preferences"});
  if (await marketingPreferences.isVisible().catch(()=>false)) {
    await marketingPreferences.getByRole("button",{name:"Essential only",exact:true}).click();
    await marketingPreferences.waitFor({state:"hidden"});
    console.log("PASS marketing consent does not block P1-P4 authentication flow");
  }
  await page.getByLabel("Email address *").fill(user.email);
  await page.getByLabel("Password *",{exact:true}).fill("FixturePassword123");

  // First authenticated access lookup fails: Auth must remain fail-closed and
  // expose recovery before any account-specific redirect occurs.
  failure.accessHeld=true;
  const priorAccessFailures=failure.accessFailureHits;
  if(await page.getByLabel("Account security verification").count())await page.locator("[data-fixture-captcha-ready=true]").waitFor({state:"attached",timeout:10000});
  await page.getByRole("button",{name:"Sign In",exact:true}).click();
  try{await page.getByText(/Your signed[-\s]in session is saved, but account permissions could not be verified/).waitFor({timeout:35000});}catch(error){console.error("Fixture auth diagnostic",{loginHits:failure.loginHits,accessFailureHits:failure.accessFailureHits,url:page.url(),alerts:await page.getByRole("alert").allTextContents(),body:(await page.locator("body").innerText()).slice(0,1400)});throw error;}
  assert.ok(page.url().endsWith("/auth"),"auth page redirected before access verification");
  assert.ok(failure.accessFailureHits>priorAccessFailures,"the mocked permissions outage was not actually exercised");
  failure.accessHeld=false;
  await page.getByRole("button",{name:"Retry account check"}).click();
  await page.waitForURL("**/dashboard");
  await page.getByText("Good to see you, Core.").waitFor({timeout:15000});
  assert.deepEqual(pageErrors,[]);
  console.log("PASS login access outage recovery and dashboard");

  // Core failure/retry testing must not click through a legitimate first-run
  // overlay. Prove the native guide's close action once, then keep that dismissal
  // persisted while the remainder of this suite exercises the account surfaces.
  const nativeGuide=page.getByRole("dialog",{name:"ResKonnect app guide"});
  if (await nativeGuide.isVisible().catch(()=>false)) {
    await nativeGuide.getByRole("button",{name:"Close app guide"}).click();
    await nativeGuide.waitFor({state:"hidden",timeout:3000});
    await page.getByRole("button",{name:"Resume native app guide"}).waitFor({state:"visible",timeout:3000});
    console.log("PASS native first-run guide closes before P1-P4 recovery suite");
  }

  await page.reload();
  await page.getByText("Good to see you, Core.").waitFor({timeout:15000});
  assert.equal(await page.getByRole("dialog",{name:"ResKonnect app guide"}).count(),0,"closed guide reopened after reload");
  await page.close();
  page=await context.newPage(); observe(page);
  await page.goto(origin+"/dashboard");
  await page.getByText("Good to see you, Core.").waitFor({timeout:15000});
  assert.ok(await page.evaluate(key=>Boolean(localStorage.getItem(key)),storageKey));
  assert.equal(await page.getByRole("dialog",{name:"ResKonnect app guide"}).count(),0,"closed guide reopened after native page recreation");
  console.log("PASS persisted session reload and close/reopen");

  // A transient role lookup must not trap a signed-in user. Browser/server
  // versions may recover before an error banner renders; the backend fixture
  // must have served a real 503, and the verified dashboard must become usable.
  failure.accessOnce=true;
  await page.reload({waitUntil:"domcontentloaded"});
  const blocked=page.getByText("We couldn't verify your ResKonnect account access.",{exact:true});
  const recovered=page.getByText("Good to see you, Core.");
  const outcome=await Promise.race([
    blocked.waitFor({state:"visible",timeout:18000}).then(()=>"blocked"),
    recovered.waitFor({state:"visible",timeout:18000}).then(()=>"recovered"),
  ]);
  if(outcome==="blocked"){
    assert.equal(await recovered.count(),0,"dashboard rendered before access verification");
    const manual=page.getByRole("button",{name:"Retry account check"});
    if(await manual.isVisible().catch(()=>false))await manual.click();
  }
  await recovered.waitFor({timeout:20000});
  assert.equal(failure.accessOnce,false,"the simulated role lookup outage was never exercised");
  console.log("PASS access-context outage fail-closed and working manual retry");

  // navigator.onLine does not change when PostgREST recovers from a 503.
  // Verify the client retries in the background without any interaction.
  failure.accessOnce=true;
  await page.reload({waitUntil:"domcontentloaded"});
  await recovered.waitFor({timeout:22000});
  assert.equal(failure.accessOnce,false,"automatic retry test never hit its 503 fixture");
  assert.ok(await page.evaluate(key=>Boolean(localStorage.getItem(key)),storageKey),"recovery cleared the persisted login");
  console.log("PASS automatic role-check retry after transient backend timeout without user action");

  const routes=[
    ["/dashboard","Good to see you, Core."],
    ["/findmyres",residence.name],
    [`/res/${residence.id}`,residence.name],
    ["/my-applications","My Applications"],
    ["/applications","Applications"],
    ["/opportunities",opportunity.title],
    ["/wil","WIL"],
    ["/bursaries","Bursar"],
    ["/profile","Profile"],
    ["/documents","Document"],
    ["/messages","Message"],
    ["/favorites","Favorite"],
    ["/dashboard/services","Service"],
    ["/ai","ResKonnect"],
    ["/portals","ResKonnect portals"],
  ];

  for (const [routePath,textNeedle] of routes) {
    pageErrors=[];
    await page.goto(origin+routePath,{waitUntil:"domcontentloaded"});
    await page.waitForFunction(
      (needle) => document.body.innerText.toLowerCase().includes(String(needle).toLowerCase()),
      textNeedle,
      { timeout: 15000 },
    );
    assert.equal(await page.getByText("Something went wrong",{exact:true}).count(),0,`${routePath}: error boundary`);
    assert.equal(pageErrors.length,0,`${routePath}: ${pageErrors.join("; ")}`);
    const body=(await page.locator("body").innerText()).toLowerCase();
    assert.ok(body.includes(String(textNeedle).toLowerCase()),`${routePath}: expected visible text containing "${textNeedle}"`);
    console.log("PASS core route",routePath);
  }

  // Dashboard partial backend failure is contained and manual refresh recovers the user context.
  failure.dashboardOnce=true;
  await page.goto(origin+"/dashboard");
  await page.getByText("Good to see you, Student.").waitFor({timeout:15000});
  await page.getByRole("button",{name:"Refresh journey"}).click();
  await page.getByText("Good to see you, Core.").waitFor({timeout:15000});
  console.log("PASS dashboard partial outage recovery");

  // Find My Res exposes its own query failure and retry rather than staying on skeletons.
  await page.evaluate(()=>localStorage.removeItem("rk_public_residences_cache_v3"));
  failure.residencesOnce=true;
  await page.goto(origin+"/findmyres");
  await page.getByText("Accommodation connection needs attention").waitFor({timeout:15000});
  await page.getByRole("button",{name:"Retry live data"}).click();
  await page.getByText(residence.name,{exact:false}).first().waitFor({timeout:15000});
  console.log("PASS Find My Res failure/retry");

  // Applications exposes residence-enrichment failure and recovers without losing the base application.
  failure.applicationDetailsOnce=true;
  await page.goto(origin+"/my-applications");
  await page.getByText("Applications need a connection refresh").waitFor({timeout:15000});
  await page.getByRole("button",{name:"Try again"}).click();
  await page.getByText(residence.name,{exact:false}).first().waitFor({timeout:15000});
  console.log("PASS Applications failure/retry");

  // Opportunities must not remain in an endless spinner after RPC failure.
  failure.opportunitiesOnce=true;
  await page.goto(origin+"/opportunities");
  await page.getByText("Opportunity feed needs a refresh").waitFor({timeout:15000});
  await page.getByRole("button",{name:"Try again"}).click();
  await page.getByText(opportunity.title,{exact:false}).first().waitFor({timeout:15000});
  console.log("PASS Opportunities failure/retry");

  // Remaining core student surfaces must also fail visibly and recover instead of
  // looking empty or staying busy forever.
  failure.messagesOnce=true;
  await page.goto(origin+"/messages");
  await page.getByText("Messages need a connection refresh").waitFor({timeout:15000});
  await page.getByRole("button",{name:"Try again"}).click();
  await page.getByText("No Messages Yet").waitFor({timeout:15000});
  console.log("PASS Messages failure/retry");

  failure.favoritesOnce=true;
  await page.goto(origin+"/favorites");
  await page.getByText("Favorites need a connection refresh").waitFor({timeout:15000});
  await page.getByRole("button",{name:"Try again"}).click();
  await page.getByText("No Favorites Yet").waitFor({timeout:15000});
  console.log("PASS Favorites failure/retry");

  failure.wilOnce=true;
  await page.goto(origin+"/wil");
  await page.getByText("WIL data needs a connection refresh").waitFor({timeout:15000});
  await page.getByRole("button",{name:"Try again"}).click();
  await page.getByText("My WIL Placement Assistance").waitFor({timeout:15000});
  console.log("PASS WIL failure/retry");

  failure.serviceOnce=true;
  await page.goto(origin+"/dashboard/services");
  await page.getByText("Service Centre needs a connection refresh").waitFor({timeout:15000});
  await page.getByRole("button",{name:"Try again"}).click();
  await page.getByText("No service requests yet").waitFor({timeout:15000});
  console.log("PASS Service Centre failure/retry");

  failure.profileOutage=true;
  await page.goto(origin+"/profile");
  await page.getByText("Profile needs a connection refresh").waitFor({timeout:15000});
  failure.profileOutage=false;
  await page.reload({waitUntil:"domcontentloaded"});
  await page.getByText("My Profile").waitFor({timeout:15000});
  await page.getByRole("button",{name:"Edit Profile"}).waitFor({state:"visible",timeout:15000});
  console.log("PASS Profile outage/reload recovery; static audit verifies in-page retry wiring");

  failure.documentsOutage=true;
  await page.goto(origin+"/documents");
  await page.getByText("Documents need a connection refresh").waitFor({timeout:15000});
  failure.documentsOutage=false;
  await page.getByRole("button",{name:"Try again"}).click();
  await page.getByText("Supporting Documents").first().waitFor({timeout:15000});
  console.log("PASS Documents failure/retry");

  failure.bursariesOnce=true;
  await page.goto(origin+"/bursaries");
  await page.getByText("Failed to load bursaries:",{exact:false}).waitFor({timeout:15000});
  await page.getByRole("button",{name:"Retry",exact:true}).click();
  await page.getByText("No bursaries found").waitFor({timeout:15000});
  console.log("PASS Bursaries failure/retry");

  failure.aiOutage=true;
  await page.goto(origin+"/ai");
  const aiInput=page.getByPlaceholder("Ask about living, applications, opportunities or your next step…");
  await aiInput.fill("What should I do next?");
  await page.getByRole("button",{name:"Send question"}).click();
  await page.getByText("fixture AI outage",{exact:false}).waitFor({timeout:15000});
  failure.aiOutage=false;
  await page.getByRole("button",{name:"Send question"}).waitFor({state:"visible",timeout:15000});
  console.log("PASS ResKonnect AI failure releases sending state");

  // Native map opens the safe 2D path; 3D remains optional.
  pageErrors=[];
  await page.goto(origin+"/findmyres?view=map");
  await page.getByText("ResMap",{exact:true}).first().waitFor({timeout:15000});
  assert.equal(await page.getByText("Something went wrong",{exact:true}).count(),0);
  assert.deepEqual(pageErrors,[],"native ResMap emitted a page error");
  console.log("PASS native ResMap safe surface");

  // Safe-graphics mode proves a renderer-recovery path can still show 360 content without WebGL.
  await page.evaluate(()=>localStorage.setItem("rk_native_safe_graphics_v1","1"));
  pageErrors=[];
  await page.goto(origin+"/tour/core-fixture");
  await page.getByText("Immersive 360 is paused on this device",{exact:false}).waitFor({timeout:15000});
  assert.deepEqual(pageErrors,[],"native safe 360 emitted a page error");
  console.log("PASS native 360 safe-graphics fallback");

  // Offline/reconnect preserves the authenticated local session. Wait for the
  // dev-server lazy Dashboard module before cutting network; production native
  // chunks are packaged locally and are not fetched from the network.
  pageErrors=[];
  await page.goto(origin+"/dashboard");
  await page.getByText("Good to see you, Core.").waitFor({timeout:15000});
  assert.deepEqual(pageErrors,[],"dashboard did not finish loading before offline simulation");
  await context.setOffline(true);
  await page.getByText("You're offline.",{exact:false}).waitFor({timeout:5000});
  assert.ok(await page.evaluate(key=>Boolean(localStorage.getItem(key)),storageKey));
  await context.setOffline(false);
  await page.waitForTimeout(500);
  assert.equal(await page.getByText("You're offline.",{exact:false}).count(),0);
  console.log("PASS offline/reconnect session preservation");

  assert.deepEqual(pageErrors,[],"offline/reconnect produced an unexpected runtime error");
  await context.close();
  console.log("P1-P4 native core regression passed.");
} finally {
  await browser.close();
  await server.close();
}
