import {readFileSync,mkdirSync,writeFileSync} from "node:fs";
import assert from "node:assert/strict";
import ts from "typescript";
import {chromium} from "playwright";
const source=readFileSync(new URL("../src/lib/marketing/residencePack.ts",import.meta.url),"utf8").replace('import { BRAND } from "@/constants/brand";','const BRAND={contact:{website:"www.reskonnect.org",phone:"063 732 3192"}};');
const moduleUrl="data:text/javascript;base64,"+Buffer.from(ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText).toString("base64");
const printSource=readFileSync(new URL("../src/lib/marketing/printPack.ts",import.meta.url),"utf8");
const printUrl="data:text/javascript;base64,"+Buffer.from(ts.transpileModule(printSource,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText).toString("base64");
const fonts=Object.fromEntries(["Regular","Bold","Black"].map(k=>[k,readFileSync(new URL("../public/marketing/fonts/Lato-"+k+".base64.txt",import.meta.url),"utf8")]));
const logoUrl="data:image/png;base64,"+readFileSync(new URL("../src/assets/reskonnect-icon-only-transparent-512.png",import.meta.url)).toString("base64");
mkdirSync("artifacts/residence-pack",{recursive:true});
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage({viewport:{width:390,height:844}});
 const results=await page.evaluate(async({moduleUrl,logoUrl,fonts,printUrl})=>{
  const {renderPoster,renderShowcase,coverRect,renderPrintSvg,renderSocialSafe,photoQuality,SOCIAL_SAFE,FORMATS,exportPng,loadPackImage,loadPackFonts}=await import(moduleUrl);
  await loadPackFonts(async name=>fonts[name]);
  const {png300Dpi,a4Pdf,a4VectorTextPdf}=await import(printUrl);
  const logo=await loadPackImage(logoUrl);
  // Synthetic flat QA panels test geometry only, never exported as marketing.
  const sample=async(w,h,color)=>{const c=document.createElement("canvas");c.width=w;c.height=h;const x=c.getContext("2d");x.fillStyle=color;x.fillRect(0,0,w,h);return loadPackImage(c.toDataURL());};
  const photos=await Promise.all([sample(1280,960,"#a0b5bd"),sample(960,1280,"#aabbaa"),sample(1280,960,"#c1ae9a"),sample(720,1280,"#d1c1b2")]);
  const fixtures=[
   {name:"Villa Ubuntu Student Accommodation",area:"Pretoria West",campus:"Pretoria West Campus",accent:"#008341",amenities:["Transport","WiFi 5G","Laundry","Internal Cafeteria","TV Room","Disability Friendly"],rooms:"Single & Sharing rooms",funding:"NSFAS / Private-paying"},
   {name:"Robin Villa",area:"Eersterust, Pretoria",campus:"Pretoria West, Arcadia & Atteridgeville",accent:"#aa352e",amenities:["Student transport","WiFi","Laundry","CCTV & Security"],rooms:"Single & Sharing rooms",funding:"NSFAS / Private-paying"},
   {name:"Tenoseven Court",area:"Soshanguve",campus:"Soshanguve North & South campuses",accent:"#e6ab00",amenities:["Transport","WiFi","Laundry","Security"],rooms:"Sharing rooms",funding:"Private-paying"}
  ];
  const out=[];let marks=[];
  const original=CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.fillText=function(value,x,y,...rest){
    const m=this.measureText(value),t=this.getTransform();
    marks.push({value,l:(x-m.actualBoundingBoxLeft)*t.a+t.e,r:(x+m.actualBoundingBoxRight)*t.a+t.e,t:(y-m.actualBoundingBoxAscent)*t.d+t.f,b:(y+m.actualBoundingBoxDescent)*t.d+t.f});
    return original.call(this,value,x,y,...rest);
  };
  function inspect(canvas,name){
   for(const a of marks){if(a.l<-.5||a.t<-.5||a.r>canvas.width+.5||a.b>canvas.height+.5)throw Error(name+" clipped "+a.value);}
   for(let i=0;i<marks.length;i++)for(let j=i+1;j<marks.length;j++){const a=marks[i],b=marks[j];if(Math.min(a.r,b.r)-Math.max(a.l,b.l)>1&&Math.min(a.b,b.b)-Math.max(a.t,b.t)>1)throw Error(name+" overlap: "+a.value+" / "+b.value);}
  }
  for(const fixture of fixtures){
   const data={...fixture,photos,logo,reservationsOpen:true};
   for(const key of Object.keys(FORMATS)){
    marks=[];const c=renderPoster(data,key);inspect(c,fixture.name+" "+key);
    const raw=await exportPng(c);const blob=key==="a4"?await png300Dpi(raw):raw;
    if(key==="a4"){const bytes=new Uint8Array(await blob.arrayBuffer());let i=8,found=false;while(i+12<=bytes.length){const view=new DataView(bytes.buffer);const len=view.getUint32(i);if(String.fromCharCode(...bytes.slice(i+4,i+8))==="pHYs"){if(view.getUint32(i+8)!==11811||view.getUint32(i+12)!==11811||bytes[i+16]!==1)throw Error("Wrong print DPI");found=true;}i+=len+12;}if(!found)throw Error("Missing print DPI");if(fixture.name==="Tenoseven Court"){const pdf=await a4Pdf(c);const b=new Uint8Array(await pdf.arrayBuffer());const start=new TextDecoder().decode(b.slice(0,800));if(!start.includes("%PDF-1.4")||!start.includes("/MediaBox [0 0 595.27559 841.88976]"))throw Error("Incorrect A4 PDF page");const pdf64=await new Promise(resolve=>{const fr=new FileReader();fr.onload=()=>resolve(String(fr.result).split(",")[1]);fr.readAsDataURL(pdf);});out.push({name:"Tenoseven-print-pdf",pdf:pdf64});}}const url=URL.createObjectURL(blob);const img=document.createElement("img");img.src=url;await img.decode();
    if(img.naturalWidth!==FORMATS[key].width||img.naturalHeight!==FORMATS[key].height)throw Error("Wrong exported dimensions");
    img.style.cssText="display:block;width:auto;height:auto;max-width:100%;max-height:680px;object-fit:contain";document.body.replaceChildren(img);
    const rect=img.getBoundingClientRect();if(Math.abs(rect.width/rect.height-img.naturalWidth/img.naturalHeight)>.01)throw Error("Preview aspect ratio distorted");
    URL.revokeObjectURL(url);out.push({name:fixture.name+"-"+key,png:c.toDataURL()});c.width=1;c.height=1;
   }
   // Repeat rendering must be pixel-identical within the controlled browser.
   const a=renderPoster(data,"square"),b=renderPoster(data,"square");
   if(a.toDataURL()!==b.toDataURL())throw Error("Non-deterministic poster render");
   a.width=b.width=1;a.height=b.height=1;
   const master=renderPoster(data,"tiktok"),safe=renderSocialSafe(master),ctx=safe.getContext("2d");
   if(safe.width!==master.width||safe.height!==master.height)throw Error("Wrong safe variant dimensions");
   const navy=[16,36,57,255];for(const [x,y] of [[0,0],[safe.width-1,Math.floor(safe.height/2)],[Math.floor(safe.width/2),safe.height-1]]){if([...ctx.getImageData(x,y,1,1).data].some((v,i)=>v!==navy[i]))throw Error("Safe margin was overwritten");}
   if(SOCIAL_SAFE.bottom<.20||SOCIAL_SAFE.right<.15)throw Error("Unsafe social inset");
   master.width=safe.width=1;master.height=safe.height=1;
   const q=photoQuality(data,"a4");if(q.length!==4||q.some(v=>!Number.isFinite(v.upscale)||v.effectiveDpi<=0))throw Error("Invalid effective photo resolution");
   if(fixture.name==="Tenoseven Court"){
    const labels=[],layer=renderPoster(data,"a4",labels);const pdf=await a4VectorTextPdf(layer,labels,{"400":fonts.Regular,"700":fonts.Bold,"900":fonts.Black});layer.width=layer.height=1;
    const raw=new TextDecoder().decode(await pdf.arrayBuffer());if(!raw.includes("/FontFile2")||!raw.includes("/CIDToGIDMap")||!raw.includes("/ToUnicode")||!raw.includes("/MediaBox [0 0 595.27559 841.88976]"))throw Error("Missing embedded PDF font resources");
    const pdf64=await new Promise(resolve=>{const fr=new FileReader();fr.onload=()=>resolve(String(fr.result).split(",")[1]);fr.readAsDataURL(pdf);});out.push({name:"Tenoseven-embedded-text-pdf",pdf:pdf64});
   }
   const svg=await renderPrintSvg(data).text();
   const xml=new DOMParser().parseFromString(svg,"image/svg+xml");
   if(xml.querySelector("parsererror")||xml.documentElement.getAttribute("width")!=="210mm"||xml.documentElement.getAttribute("height")!=="297mm"||xml.querySelectorAll("text").length<15||!svg.includes("data:font/ttf;base64,")||!svg.includes("data:image/png;base64,"))throw Error("Invalid scalable text print artwork");
   if(![...xml.querySelectorAll("text")].some(t=>t.textContent.includes("063 732 3192")))throw Error("Missing print contact");
   for(const key of ["original",...Object.keys(FORMATS)])for(const photo of [photos[0],photos[3]])for(const crop of [{x:.5,y:.5,zoom:1},{x:0,y:1,zoom:2.5}]){
    marks=[];const c=renderShowcase({...data,crops:new Map([[photo,crop]])},photo,key);inspect(c,fixture.name+" showcase "+key);
    const ctx=c.getContext("2d"),expected=photo===photos[0]?[160,181,189]:[209,193,178];
    // Sample immediately below header, above footer, and at the outer photo edges.
    for(const [x,y] of [[.05,.01],[.05,.16],[.05,.5],[.95,.5],[.05,.86],[.95,.86]]){const pixel=ctx.getImageData(Math.floor(c.width*x),Math.floor(c.height*y),1,1).data;if(expected.some((v,i)=>Math.abs(v-pixel[i])>2)||pixel[3]!==255)throw Error("Exposed background in "+key+" at "+x+","+y);}
    c.width=1;c.height=1;
   }
  }
  CanvasRenderingContext2D.prototype.fillText=original;
  return out;
 },{moduleUrl,logoUrl,fonts,printUrl});
 assert.equal(results.filter(r=>r.png).length,12);
 for(const r of results){const base="artifacts/residence-pack/"+r.name.replace(/[^a-z0-9-]/gi,"_");if(r.png)writeFileSync(base+".png",Buffer.from(r.png.split(",")[1],"base64"));else if(r.pdf)writeFileSync(base+".pdf",Buffer.from(r.pdf,"base64"));}
 console.log("12 Chromium poster renders, A4 DPI/PDF and SVG typography, 9 showcase geometry checks, deterministic re-renders, social-safe margins and effective photo resolution passed.");
}finally{await browser.close();}
