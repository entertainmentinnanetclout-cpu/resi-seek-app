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
