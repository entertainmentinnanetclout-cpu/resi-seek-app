import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
test("homepage directly mounts the admin-controlled partner marquee independently of Tumelo preview",()=>{const source=read("src/pages/Landing.tsx");assert.match(source,/import PartnerShowcase from/);assert.match(source,/<PartnerShowcase marqueeOnly\s*\/>/);const showcase=read("src/components/landing/PartnerShowcase.tsx");assert.match(showcase,/item\.show_in_marquee/);assert.match(showcase,/\.eq\("is_published", true\)/);assert.match(showcase,/id="featured-partners"/);assert.match(showcase,/setRetry/);assert.doesNotMatch(read("src/components/landing/TumeloCareerPreview.tsx"),/<PartnerShowcase showMovingPartners/);});
