import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import ts from "typescript";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const src=read("src/lib/marketing/residencePack.ts");
const transpile=source=>ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
const asModule=async source=>import("data:text/javascript;base64,"+Buffer.from(transpile(source)).toString("base64"));
const {fitRect,coverRect,normalizeCrop,FORMATS,renderPoster,renderShowcase,TEMPLATE_VERSION,bands,amenityKind}=await asModule(src.replace('import { BRAND } from "@/constants/brand";','const BRAND={contact:{website:"www.reskonnect.org",phone:"063 732 3192"}};'));
assert.deepEqual(FORMATS.square.width,FORMATS.square.height);
assert.equal(FORMATS.instagram.width/FORMATS.instagram.height,4/5);
assert.equal(FORMATS.tiktok.width/FORMATS.tiktok.height,9/16);
assert.deepEqual([FORMATS.a4.width,FORMATS.a4.height],[2480,3508]);
assert.equal(amenityKind("CCTV & Security"),"camera");assert.equal(amenityKind("WiFi 5G"),"wifi");assert.equal(amenityKind("Disability friendly"),"access");
assert.ok(src.includes("loadPackFonts")&&src.includes("packFontsLoaded"));
for(const [iw,ih] of [[1200,1600],[1280,960],[512,512],[250,90]])for(const cover of [false,true]){
 const r=fitRect(iw,ih,0,0,500,300,cover);assert.ok(Math.abs(r.w/r.h-iw/ih)<1e-9);
 assert.ok(cover?r.w>=500-1e-8&&r.h>=300-1e-8:r.w<=500+1e-8&&r.h<=300+1e-8);
}
assert.throws(()=>fitRect(0,512,0,0,500,300),/Invalid image/);
const mockContext=()=>({font:"",fillStyle:"",save(){},restore(){},beginPath(){},rect(){},clip(){},drawImage(){},moveTo(){},lineTo(){},closePath(){},fill(){},fillRect(){},scale(){},fillText(){},measureText(s){return {width:s.length*Number(this.font.match(/([\d.]+)px/)?.[1]||20)*.52}}});
globalThis.document={createElement(){return {width:0,height:0,getContext:mockContext}}};
const photo={naturalWidth:1280,naturalHeight:960},logo={naturalWidth:512,naturalHeight:512},partner={naturalWidth:250,naturalHeight:90};
const fixture={name:"Tenoseven Court",area:"Soshanguve",campus:"Soshanguve North & South campuses",accent:"#e6ab00",amenities:["Student transport","WiFi","Laundry","Security","Private-paying"],rooms:"Sharing rooms",reservationsOpen:true,funding:"Private-paying",photos:[photo,photo,photo,photo],logo,partner};
for(const [format,spec] of Object.entries(FORMATS)){
 const rows=bands(format);assert.equal(rows[0].y,0);assert.ok(rows.every((r,i)=>r.h>0&&(!i||Math.abs(rows[i-1].y+rows[i-1].h-r.y)<1e-6)));assert.ok(Math.abs(rows.at(-1).y+rows.at(-1).h-spec.height/spec.width*1000)<1e-6);assert.ok(rows.at(-1).h>=90,"Footer must retain its full safe height");
 const canvas=renderPoster(fixture,format);assert.equal(canvas.width,spec.width);assert.equal(canvas.height,spec.height);
 const show=renderShowcase(fixture,photo,format);assert.equal(show.width,spec.width);assert.equal(show.height,spec.height);
}
const original=renderShowcase(fixture,photo);assert.equal(original.width,1280);assert.equal(original.height,960);
assert.throws(()=>renderPoster({...fixture,area:"155 Kraai Street"},"square"),/suburb or city/);
assert.throws(()=>renderPoster({...fixture,photos:[photo]},"square"),/original photos/);
assert.throws(()=>renderPoster({...fixture,amenities:[""]},"square"),/verified amenities/);
assert.ok(renderPoster({...fixture,photos:[photo,photo,photo],partner:undefined},"square"));
const masters=JSON.parse(read("scripts/fixtures/residence-pack-approved-references.json"));
for(const m of masters.masters){const actual=bands(m.format);const positions=[0,...actual.map(r=>r.y+r.h)];assert.equal(positions.length,m.boundaries.length);positions.forEach((y,i)=>assert.ok(Math.abs(y-m.boundaries[i])<=5,m.name+" reference band drift at "+i));}
const {packZip}=await asModule(read("src/lib/marketing/packZip.ts"));
const zip=new Uint8Array(await (await packZip([{name:"manifest.json",blob:new Blob(["{}"])}])).arrayBuffer());
const dv=new DataView(zip.buffer);
assert.equal(dv.getUint32(0,true),0x04034b50);
assert.equal(dv.getUint32(zip.length-22,true),0x06054b50);
assert.equal(dv.getUint16(zip.length-12,true),1);
await assert.rejects(()=>packZip([{name:"../bad",blob:new Blob(["x"])}]),/Invalid pack filename/);
const ui=read("src/components/admin/ResidencePackStudio.tsx");
assert.ok(ui.includes("BRAND.logos.icon")&&ui.includes("renderPoster")&&ui.includes("renderShowcase")&&ui.includes("packZip"));
assert.ok(ui.includes("if(!exportReady||!preview)return;"));
assert.ok(ui.includes("posterFiles.current[format]")&&ui.includes("posterFiles.current[key]")&&ui.includes("Inspect at 100% (actual pixels)"));
assert.ok(src.includes("actualBoundingBoxAscent")&&src.includes("actualBoundingBoxDescent")&&src.includes("Invalid template slot"));
assert.ok(read("src/pages/admin/AdminMediaHub.tsx").includes('<TabsContent value="residence-packs"><ResidencePackStudio'));
assert.ok(TEMPLATE_VERSION);
console.log("Residence pack geometry, data safeguards, export dimensions and ZIP checks passed. Real browser golden-image review remains required.");

const nav=await asModule(read("src/lib/marketing/studioNavigation.ts"));
const id="10000000-0000-4000-8000-000000000001";
for(const format of nav.MARKETING_FORMATS){
 const url=new URL(nav.marketingStudioUrl(id,format),"https://www.reskonnect.org");
 assert.equal(url.pathname,"/admin/corporate-affairs");
 assert.equal(url.searchParams.get("tab"),"residence-packs");
 assert.equal(url.searchParams.get("residence"),id);
 assert.equal(url.searchParams.get("format"),format);
 assert.equal(nav.corporateAffairsSection(url.searchParams),"public-content");
}
assert.equal(nav.corporateAffairsSection(new URLSearchParams()),"social");
assert.equal(nav.corporateAffairsSection(new URLSearchParams("section=reputation")),"reputation");
assert.equal(nav.canOpenMarketingStudio(true,[]),true);
assert.equal(nav.canOpenMarketingStudio(false,["marketing_corporate_affairs"]),true);
assert.equal(nav.canOpenMarketingStudio(false,["accommodation"]),false);
assert.equal(nav.canOpenMarketingStudio(false,[]),false);
const quick=read("src/components/admin/ResidenceMarketingQuickTools.tsx");
assert.ok(quick.includes("canOpenMarketingStudio")&&quick.includes("Complete marketing ZIP")&&quick.includes('marketingStudioUrl(residenceId,"a4")'));
for(const file of ["src/pages/admin/AdminResidences.tsx","src/components/admin/ResidenceFillVisualTabs.tsx"])assert.ok(read(file).includes("<ResidenceMarketingQuickTools"));
assert.ok(read("src/components/admin/AdminLayout.tsx").includes("MARKETING_STUDIO_PATH"));
assert.ok(read("src/components/admin/AdminOSCommandBar.tsx").includes("MARKETING_STUDIO_PATH"));
assert.ok(read("src/pages/admin/AdminCorporateAffairs.tsx").includes("corporateAffairsSection(params)"));
assert.ok(ui.includes('params.get("residence")')&&ui.includes('params.get("format")')&&ui.includes("void select(requestedId)")&&ui.includes("reviewed.length!==FORMAT_COUNT"));
console.log("Marketing Studio deep links, four formats, role boundaries, residence actions and approval safeguards passed.");

for(const [iw,ih] of [[1600,900],[900,1600],[100,2000],[2000,100],[512,512]])for(const spec of Object.values(FORMATS))for(const zoom of [1,1.5,2.5])for(const x of [0,.5,1])for(const y of [0,.5,1]){
 const r=coverRect(iw,ih,0,0,spec.width,spec.height,{x,y,zoom});
 assert.ok(r.x<=1e-6&&r.y<=1e-6&&r.x+r.w>=spec.width-1e-6&&r.y+r.h>=spec.height-1e-6,"Crop must cover every frame at all zoom/focus extremes");
 assert.ok(Math.abs(r.w/r.h-iw/ih)<1e-8,"Photo aspect ratio must be preserved");
}
assert.deepEqual(normalizeCrop({x:NaN,y:99,zoom:-1}),{x:.5,y:1,zoom:1});
assert.ok(ui.includes("setCrops(old=>new Map(old)")&&ui.includes("layoutPassed&&reviewed.length===FORMAT_COUNT")&&ui.includes("await validateCanvas(c,spec.width,spec.height)")&&ui.includes("!layoutPassed||Object.keys(posterPreviews)"));
console.log("540 cover crop geometries, original aspect ratio, independent image controls and export gate passed.");
