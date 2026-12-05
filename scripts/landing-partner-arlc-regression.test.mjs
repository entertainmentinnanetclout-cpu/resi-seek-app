import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import {test} from "node:test";
const read=p=>readFileSync(p,"utf8");
test("landing directly mounts the admin-controlled moving strip",()=>{
 const landing=read("src/pages/Landing.tsx");
 const partners=read("src/components/landing/PartnerShowcase.tsx");
 assert.match(landing,/<PartnerShowcase showMovingPartners marqueeOnly\s*\/>/);
 assert.match(partners,/is_published","eq.true"/);
 assert.match(partners,/filter\(item => item.show_in_marquee\)/);
 assert.match(partners,/if\(marqueeOnly\)/);
});
test("ARLC stays below external results and category rails, collapsed by default",()=>{
 const find=read("src/pages/FindMyRes.tsx");
 const directory=read("src/components/findmyres/TutArlcDirectory.tsx");
 assert.ok(find.indexOf("<TutArlcDirectory catalogueLoading={loading} />")>find.indexOf('sectionKey="category-rails"'));
 assert.match(directory,/const \[open,setOpen\]=useState\(false\)/);
 assert.match(directory,/aria-expanded=\{open\}/);
 assert.match(directory,/hidden=\{!open\}/);
 assert.match(directory,/location.hash==="#tut-campus-residences"/);
});
test("Tumelo default YouTube destination is the supplied channel",()=>{
 assert.match(read("src/features/tumelo/featuredGuide.ts"),/youtubeUrl: "https:\/\/www.youtube.com\/@tumelosithole10"/);
});

test("partner ribbon spans the landing width, centres short sets and animates overflow",()=>{
 const landing=read("src/pages/Landing.tsx");
 const component=read("src/components/landing/PartnerShowcase.tsx");
 const styles=read("src/components/landing/partner-marquee.css");
 const slot=landing.indexOf("<PartnerShowcase showMovingPartners marqueeOnly />");
 assert.ok(slot>landing.indexOf('sectionKey="top3"') && slot<landing.indexOf('sectionKey="vision"'));
 assert.match(component,/id="landing-partners" className="w-full min-w-0"/);
 assert.match(component,/width>viewport.clientWidth\+1/);
 assert.match(component,/ResizeObserver/);
 assert.match(component,/overflows && <div className="rk-partner-set rk-partner-copy"/);
 assert.match(styles,/margin-inline: auto/);
 assert.match(styles,/data-overflows="true"\]\[data-paused="false"/);
 assert.match(styles,/object-fit: contain/);
});

test("partner ribbon uses the primary blocks' actual CSS order rather than default zero",()=>{
 const landing=read("src/pages/Landing.tsx");
 const styles=read("src/components/landing/partner-marquee.css");
 assert.match(landing,/partnerRibbonOrder=Math\.max\(\.\.\.\["hero","search","spotlight","top3"\]\.map\(key=>byKey\[key\]\?\.position\|\|0\)\)/);
 assert.match(landing,/style=\{\{order:partnerRibbonOrder\}\}>\s*<PartnerShowcase showMovingPartners marqueeOnly/);
 assert.match(styles,/height: clamp\(36px, 3\.5vw, 48px\)/);
 assert.match(styles,/width: clamp\(84px, 10vw, 144px\)/);
});
