import { BRAND } from "@/constants/brand";

export const TEMPLATE_VERSION = "residence-pack-v1.5";
export const FORMATS = {
 square:{width:2000,height:2000,label:"Square · 1:1"},
 instagram:{width:2160,height:2700,label:"Instagram feed · 4:5"},
 tiktok:{width:2160,height:3840,label:"TikTok / Reels / Status · 9:16"},
 a4:{width:2480,height:3508,label:"A4 print · 300 DPI"},
} as const;
export type PackFormat=keyof typeof FORMATS;
export const FORMAT_COUNT=Object.keys(FORMATS).length;
let fontReady:Promise<void>|undefined;
let packFontsLoaded=false;
const fontSources:Record<string,string>={};
export function packFontSources(){if(!packFontsLoaded)throw Error("Approved fonts not loaded");return {...fontSources};}
export async function loadPackFonts(read=(weight:string)=>fetch("/marketing/fonts/Lato-"+weight+".base64.txt").then(r=>{if(!r.ok)throw new Error("Official Lato font unavailable");return r.text();})){
 if(!fontReady)fontReady=(async()=>{for(const [name,weight] of [["Regular","400"],["Bold","700"],["Black","900"]]){const base64=(await read(name)).trim();const bytes=Uint8Array.from(atob(base64),ch=>ch.charCodeAt(0));fontSources[weight]=base64;const face=await new FontFace("RK Pack Lato",bytes,{weight}).load();document.fonts.add(face);}await document.fonts.ready;packFontsLoaded=true;})().catch(e=>{fontReady=undefined;packFontsLoaded=false;throw e;});
 return fontReady;
}
export type PhotoCrop={x:number;y:number;zoom:number};
export const DEFAULT_CROP:PhotoCrop={x:.5,y:.5,zoom:1};
export function normalizeCrop(crop?:Partial<PhotoCrop>):PhotoCrop{
 const bounded=(n:unknown,fallback:number,min:number,max:number)=>typeof n==="number"&&Number.isFinite(n)?Math.max(min,Math.min(max,n)):fallback;
 return {x:bounded(crop?.x,.5,0,1),y:bounded(crop?.y,.5,0,1),zoom:bounded(crop?.zoom,1,1,2.5)};
}
export type PackData={name:string;area:string;campus:string;accent:string;amenities:string[];rooms:string;reservationsOpen:boolean;funding:string;photos:HTMLImageElement[];logo:HTMLImageElement;partner?:HTMLImageElement;focus?:{x:number;y:number};crops?:ReadonlyMap<HTMLImageElement,PhotoCrop>;enhance?:boolean};
const NAVY="#102439",WHITE="#fff",GRAY="#f2f4f5";
const STRIPES=["#ffbf00","#009443","#ed1b24","#0066cb"] as const;
export function loadPackImage(src:string):Promise<HTMLImageElement>{
 return new Promise((resolve,reject)=>{
  const image=new Image(); image.crossOrigin="anonymous";
  const timeout=window.setTimeout(()=>{image.onload=null;image.onerror=null;reject(new Error("Image timed out. Upload the original file."));},15000);
  image.onload=()=>{window.clearTimeout(timeout); if(!image.naturalWidth||!image.naturalHeight)reject(new Error("Invalid image"));else resolve(image);};
  image.onerror=()=>{window.clearTimeout(timeout);reject(new Error("Image unavailable. Upload the original file."));};
  image.src=src;
 });
}
export async function readLocalImage(file:File){
 if(!/^image\/(png|jpeg|webp)$/.test(file.type)||file.size>30*1024*1024)throw new Error("Use a PNG, JPEG or WebP image under 30 MB.");
 const url=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(new Error("Cannot read original image"));reader.readAsDataURL(file);});return loadPackImage(url);
}
export function fitRect(iw:number,ih:number,x:number,y:number,w:number,h:number,cover=false){
 if([iw,ih,w,h].some(n=>!Number.isFinite(n)||n<=0))throw new Error("Invalid image dimensions");
 const scale=cover?Math.max(w/iw,h/ih):Math.min(w/iw,h/ih);
 return {x:x+(w-iw*scale)/2,y:y+(h-ih*scale)/2,w:iw*scale,h:ih*scale};
}
export function coverRect(iw:number,ih:number,x:number,y:number,w:number,h:number,crop?:Partial<PhotoCrop>){
 const f=normalizeCrop(crop),r=fitRect(iw,ih,x,y,w,h,true);r.w*=f.zoom;r.h*=f.zoom;
 r.x=x+(w-r.w)*f.x;r.y=y+(h-r.h)*f.y;
 if(r.x>x+1e-6||r.y>y+1e-6||r.x+r.w<x+w-1e-6||r.y+r.h<y+h-1e-6)throw Error("Photograph does not cover its frame");
 return r;
}
function cropFor(d:PackData,p:HTMLImageElement){return normalizeCrop(d.crops?.get(p)??(p===d.photos[0]?d.focus:undefined));}
function image(ctx:CanvasRenderingContext2D,img:HTMLImageElement,x:number,y:number,w:number,h:number,cover=false,focus?:Partial<PhotoCrop>,enhance=false){
 const r=cover?coverRect(img.naturalWidth,img.naturalHeight,x,y,w,h,focus):fitRect(img.naturalWidth,img.naturalHeight,x,y,w,h,false);
 ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();if(enhance)ctx.filter="contrast(1.035) brightness(1.025) saturate(1.025)";ctx.drawImage(img,r.x,r.y,r.w,r.h);ctx.restore();
}
function box(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,color:string){c.fillStyle=color;c.fillRect(x,y,w,h);}
function poly(c:CanvasRenderingContext2D,points:number[][],color:string){c.fillStyle=color;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();}
function validate(d:PackData){
 if(!d.name.trim()||!d.area.trim()||!d.campus.trim()||!d.rooms.trim())throw new Error("Residence name, public area, campus and room categories are required.");
 if(/\d/.test(d.area)||/\b(street|road|avenue|drive|lane|str)\b/i.test(d.area))throw new Error("Use a suburb or city only, not a street address.");
 if(!/^#[0-9a-f]{6}$/i.test(d.accent))throw new Error("Invalid accent colour.");
 if(d.photos.length<3)throw new Error("Select at least three original photos for the poster.");
 if(d.amenities.some(a=>!a.trim())||d.amenities.length<1||d.amenities.length>8)throw new Error("Select one to eight verified amenities.");
}
function canvas(w:number,h:number){const el=document.createElement("canvas");el.width=w;el.height=h;const c=el.getContext("2d");if(!c)throw new Error("Canvas unavailable");c.imageSmoothingQuality="high";return {el,c};}
function accentText(hex:string){const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return (rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722)>.179?NAVY:WHITE;}

// Coordinates are logical pixels on a 1000-unit-wide artboard. Every text/logo
// slot has both a width AND height; text is never drawn outside its allotted box.
type Rect={x:number;y:number;w:number;h:number};
export const LAYOUTS:Record<PackFormat,readonly number[]>={
 square:[104,250,70,181,105,150,140],
 instagram:[116,338,83,230,126,196,161],
 tiktok:[135,195,490,115,225,240,100,145,132.77777777777783],
 a4:[149,408,90,272,143,186,166.516129032258],
};
export function bands(format:PackFormat){
 const spec=FORMATS[format],height=spec.height/spec.width*1000;
 let y=0;const out=LAYOUTS[format].map((h,i,a)=>{const r={x:0,y,w:1000,h:i===a.length-1?height-y:h};y+=r.h;return r;});
 if(out.some(r=>r.h<=0)||Math.abs(y-height)>1e-6)throw new Error("Invalid locked artboard");
 return out;
}
function within(r:Rect,parent:Rect){
 if(r.w<=0||r.h<=0||r.x<parent.x-1e-6||r.y<parent.y-1e-6||r.x+r.w>parent.x+parent.w+1e-6||r.y+r.h>parent.y+parent.h+1e-6)throw new Error("Invalid template slot");
 return r;
}
function slot(parent:Rect,x:number,y:number,w:number,h:number){return within({x:parent.x+x,y:parent.y+y,w,h},parent);}
function put(c:CanvasRenderingContext2D,img:HTMLImageElement,r:Rect,cover=false,focus?:Partial<PhotoCrop>,enhance=false){image(c,img,r.x,r.y,r.w,r.h,cover,focus,enhance);}
export type PrintText={value:string;x:number;y:number;size:number;weight:number;color:string;positions:number[]};
const printText=new WeakMap<CanvasRenderingContext2D,PrintText[]>();
function text(c:CanvasRenderingContext2D,value:string,r:Rect,size:number,min:number,color=NAVY,weight=700,maxLines=1,align:"left"|"center"="left",lineSpacing=1.22){
 const s=value.trim();if(!s)return;
 c.textAlign="left";c.textBaseline="alphabetic";
 for(let n=size;n>=min;n--){
  c.font=(weight>=900?900:weight>=600?700:400)+" "+n+"px \"RK Pack Lato\", Arial, sans-serif";
  const width=(v:string)=>{const m=c.measureText(v);return Math.max(m.width,(m.actualBoundingBoxLeft||0)+(m.actualBoundingBoxRight||0));};
  const usable=r.w-4;
  const words=s.split(/\s+/);const ls:string[]=[];let line="";
  for(const word of words){const next=line?line+" "+word:word;if(line&&width(next)>usable&&maxLines>1){ls.push(line);line=word;}else line=next;}
  if(line)ls.push(line);
  const step=n*lineSpacing;
  if(ls.length>maxLines||ls.some(v=>width(v)>usable)||ls.length*step>r.h-2)continue;
  // Real glyph metrics, including overhang, are checked before drawing.
  const glyphs=ls.map((v,i)=>{const m=c.measureText(v),left=m.actualBoundingBoxLeft||0,right=m.actualBoundingBoxRight||m.width,ascent=m.actualBoundingBoxAscent||n*.78,descent=m.actualBoundingBoxDescent||n*.22;const x=r.x+2+left+(align==="center"?(usable-width(v))/2:0),y=r.y+(r.h-ls.length*step)/2+i*step+(step-ascent-descent)/2+ascent;return {v,x,y,left,right,ascent,descent};});
  if(glyphs.some(g=>g.x-g.left<r.x||g.x+g.right>r.x+r.w||g.y-g.ascent<r.y||g.y+g.descent>r.y+r.h))continue;
  c.fillStyle=color;const trace=printText.get(c);glyphs.forEach(g=>{if(trace)trace.push({value:g.v,x:g.x,y:g.y,size:n,weight:weight>=900?900:weight>=600?700:400,color,positions:Array.from(g.v).map((_,i,a)=>i===0?0:c.measureText(a.slice(0,i).join("")).width)});else c.fillText(g.v,g.x,g.y);});return;
 }
 throw new Error("Text cannot fit the approved layout: "+s);
}
function stripes(c:CanvasRenderingContext2D,r:Rect){
 c.save();c.beginPath();c.rect(r.x,r.y,r.w,r.h);c.clip();
 const slant=Math.min(r.h*1.12,r.w*.82),step=Math.max(13,(r.w-slant*.35)/4),gap=2;
 STRIPES.forEach((color,i)=>{const x=r.x+i*step;poly(c,[[x,r.y+r.h],[x+slant,r.y],[x+step-gap+slant,r.y],[x+step-gap,r.y+r.h]],color);});c.restore();
}
function fill(c:CanvasRenderingContext2D,r:Rect,color:string){box(c,r.x,r.y,r.w,r.h,color);}
function header(c:CanvasRenderingContext2D,d:PackData,r:Rect){
 fill(c,r,WHITE);put(c,d.logo,slot(r,18,5,100,r.h-10));
 text(c,"ResKonnect",slot(r,121,12,370,r.h*.49),42,32,NAVY,900);
 text(c,"STUDENT ACCOMMODATION & OPPORTUNITIES",slot(r,121,r.h*.60,370,r.h*.26),12,10,NAVY,700);
 box(c,520,r.y+12,1,r.h-24,"#cbd3dc");
 if(d.partner)put(c,d.partner,slot(r,543,10,300,r.h-20));else{
 text(c,d.name.toUpperCase(),slot(r,543,12,300,r.h*.48),25,16,NAVY,900,2);
 text(c,"STUDENT ACCOMMODATION",slot(r,543,r.h*.65,300,r.h*.22),13,10,NAVY,600);
 }
 stripes(c,slot(r,855,0,145,r.h));
}
function information(c:CanvasRenderingContext2D,d:PackData,r:Rect){
 fill(c,r,WHITE);
 const icon=Math.min(44,r.h*.62),iy=(r.h-icon)/2;
 amenityIcon(c,"",slot(r,27,iy,icon,icon),NAVY,"pin");
 text(c,d.area,slot(r,82,5,211,r.h-10),29,16,NAVY,900,2);
 box(c,306,r.y+9,1,r.h-18,NAVY);
 amenityIcon(c,"funding",slot(r,325,iy,icon,icon));
 text(c,d.campus,slot(r,382,5,255,r.h-10),25,14,NAVY,900,3);
 poly(c,[[690,r.y],[1000,r.y],[1000,r.y+r.h],[647,r.y+r.h]],d.accent);
 const ac=accentText(d.accent);amenityIcon(c,"",slot(r,700,iy,icon,icon),ac,"calendar");
 text(c,d.reservationsOpen?"RESERVATIONS OPEN":"VIEW ON",slot(r,759,4,220,r.h*.43),22,13,ac,900,2);
 text(c,d.reservationsOpen?"2027":"RESKONNECT",slot(r,759,r.h*.46,220,r.h*.50),42,19,ac,900);
}
function gallery(c:CanvasRenderingContext2D,d:PackData,r:Rect){
 const n=Math.min(3,d.photos.length-1),cw=r.w/n,slant=Math.min(42,r.h*.22);fill(c,r,WHITE);
 const edge=(i:number,top:boolean)=>i===0?0:i===n?r.w:i*cw+(top?slant/2:-slant/2);
 for(let i=0;i<n;i++){
  const p=d.photos[i+1],lt=edge(i,true),lb=edge(i,false),rt=edge(i+1,true),rb=edge(i+1,false),x=Math.min(lt,lb),right=Math.max(rt,rb);
  c.save();c.beginPath();c.moveTo(r.x+lt,r.y);c.lineTo(r.x+rt,r.y);c.lineTo(r.x+rb,r.y+r.h);c.lineTo(r.x+lb,r.y+r.h);c.closePath();c.clip();
  put(c,p,slot(r,x,0,right-x,r.h),true,cropFor(d,p),d.enhance);c.restore();
 }
 for(let i=1;i<n;i++){const top=r.x+edge(i,true),bottom=r.x+edge(i,false);poly(c,[[top-2,r.y],[top+2,r.y],[bottom+2,r.y+r.h],[bottom-2,r.y+r.h]],WHITE);}
}
// Fixed line-art icons drawn at a consistent 24-unit scale, never generated.
export function amenityKind(s:string){
 const v=s.toLowerCase();
 if(/transport|shuttle|bus/.test(v))return "bus";
 if(/wi[\s-]?fi|internet/.test(v))return "wifi";
 if(/laundry|washing/.test(v))return "laundry";
 if(/cafeteria|canteen|kitchen|meal/.test(v))return "food";
 if(/cctv|camera/.test(v))return "camera";
 if(/\btv\b|television/.test(v))return "tv";
 if(/security|access control/.test(v))return "shield";
 if(/disabil|wheelchair|accessib/.test(v))return "access";
 if(/sport|gym/.test(v))return "sport";
 if(/nsfas|funding|private.pay/.test(v))return "funding";
 if(/study|desk/.test(v))return "study";
 return "building";
}
const ICON_PATHS:Record<string,string>={
 pin:"M12 22S4 13 4 8A8 8 0 1 1 20 8C20 13 12 22 12 22ZM12 5A3 3 0 1 0 12 11A3 3 0 1 0 12 5",
 calendar:"M3 5H21V22H3ZM3 10H21M7 2V7M17 2V7M7 14H8M12 14H13M17 14H18M7 18H8M12 18H13M17 18H18",
 bed:"M3 20V8Q3 5 6 5H18Q21 5 21 8V20M3 15H21M3 11H21M12 5V11M1 18H23",
 phone:"M7 3L11 7L8 11Q10 15 14 16L17 13L21 17L18 21Q9 21 3 10L3 6Z",
 bus:"M5 17V5Q5 3 8 3H16Q19 3 19 5V17H5M5 10H19M7 17V21M17 17V21M8 14H9M15 14H16",
 wifi:"M2 8Q12 -1 22 8M5 12Q12 5 19 12M8 16Q12 12 16 16M12 20H12.1",
 laundry:"M4 3H20V21H4ZM4 7H20M8 5H9M12 5H13M12 10A4 4 0 1 0 12 18A4 4 0 1 0 12 10",
 food:"M3 18H21M5 16A7 7 0 0 1 19 16M12 6V9M2 21H22",
 tv:"M3 6H21V18H3ZM8 21H16M8 2L12 6L16 2M10 9L15 12L10 15Z",
 camera:"M3 7L17 3L20 12L6 16ZM18 7L22 6V13L20 12M9 16L7 21H3",
 shield:"M12 2L21 6V12Q21 18 12 22Q3 18 3 12V6ZM8 12L11 15L16 9",
 access:"M12 2A2 2 0 1 0 12 6A2 2 0 1 0 12 2M12 8V14H17L21 20M11 9A7 7 0 1 0 16 19M12 11H18",
 sport:"M12 2A10 10 0 1 0 12 22A10 10 0 1 0 12 2M2 12H22M12 2Q5 12 12 22M12 2Q19 12 12 22",
 funding:"M2 9L12 3L22 9L12 15ZM6 12V18Q12 22 18 18V12M22 9V17",
 study:"M3 4Q8 3 12 7Q16 3 21 4V20Q16 19 12 22Q8 19 3 20ZM12 7V22",
 building:"M4 22V6H14V22M14 10H20V22M2 22H22M7 10H10M7 14H10M7 18H10M17 14H18M17 18H18"
};
function amenityIcon(c:CanvasRenderingContext2D,name:string,r:Rect,color=NAVY,kind?:string){
 if(typeof Path2D==="undefined")return; // node geometry mock; real browser exercises paths
 c.save();c.translate(r.x,r.y);c.scale(r.w/24,r.h/24);c.strokeStyle=color;c.lineWidth=2.5;c.lineCap="round";c.lineJoin="round";c.stroke(new Path2D(ICON_PATHS[kind||amenityKind(name)]));c.restore();
}

function amenities(c:CanvasRenderingContext2D,d:PackData,r:Rect,portrait:boolean){
 fill(c,r,WHITE);
 const count=d.amenities.length,cols=portrait&&count>4?4:count,rows=Math.ceil(count/cols),ch=r.h/rows;
 d.amenities.forEach((a,i)=>{
  const row=Math.floor(i/cols),col=i%cols,items=Math.min(cols,count-row*cols),cw=r.w/items;
  const cell=slot(r,col*cw,row*ch,cw,ch);
  if(col)box(c,cell.x,cell.y+10,1.5,ch-20,d.accent);
  const icon=Math.min(portrait&&rows===1?82:54,ch*.44,cw*.42),labelH=Math.min(ch*.42,portrait?58:48),groupH=icon+5+labelH,iconTop=(ch-groupH)/2;
  amenityIcon(c,a,slot(cell,(cw-icon)/2,iconTop,icon,icon));
  const labelTop=iconTop+icon+5;
  text(c,a,slot(cell,7,labelTop,cw-14,labelH),portrait?24:21,14,NAVY,900,2,"center",1.06);
 });
 if(rows>1)box(c,r.x+20,r.y+ch,r.w-40,1,"#d5dce3");
}
const WAITING="Prefer a single room? Join ResKonnect’s waiting list for matching across residences. Subject to availability.";
function roomBand(c:CanvasRenderingContext2D,d:PackData,r:Rect,portrait=false){
 const ac=accentText(d.accent);
 if(portrait){fill(c,r,d.accent);text(c,d.rooms,slot(r,32,5,936,r.h*.52),33,22,ac,900,2);text(c,d.funding||"Enquire about availability.",slot(r,32,r.h*.60,936,r.h*.30),20,15,ac,500);return;}
 fill(c,r,WHITE);
 poly(c,[[0,r.y],[530,r.y],[468,r.y+r.h],[0,r.y+r.h]],d.accent);
 const icon=Math.min(80,r.h*.58);amenityIcon(c,"",slot(r,24,(r.h-icon)/2,icon,icon),ac,"bed");
 text(c,d.rooms,slot(r,120,8,335,r.h*.61),36,19,ac,900,3,"left",1.02);
 text(c,d.funding||"Enquire about availability.",slot(r,120,r.h*.72,332,r.h*.23),18,12,ac,700,2);
 const small=Math.min(58,r.h*.39);amenityIcon(c,"",slot(r,520,12,small,small),d.accent,"bed");
 box(c,590,r.y+11,2,r.h*.40,d.accent);
 text(c,"Single Room Waiting List",slot(r,606,6,374,r.h*.40),32,20,NAVY,900,2,"left",1.03);
 text(c,WAITING,slot(r,520,r.h*.48,460,r.h*.49),19,14,NAVY,500,4,"left",1.13);
}
function waitBand(c:CanvasRenderingContext2D,r:Rect,accent:string){
 fill(c,r,WHITE);box(c,30,r.y+10,4,r.h-20,accent);
 text(c,"RESKONNECT PLATFORM FEATURE",slot(r,50,7,915,r.h*.19),19,15);
 text(c,"Single Room Waiting List",slot(r,50,r.h*.23,915,r.h*.27),34,25,NAVY,900);
 text(c,WAITING,slot(r,50,r.h*.54,915,r.h*.42),24,18,NAVY,500,3);
}
function footer(c:CanvasRenderingContext2D,d:PackData,r:Rect,portrait=false){
 fill(c,r,NAVY);
 const call=d.reservationsOpen?"RESERVE ON RESKONNECT":"VIEW ON RESKONNECT";
 if(portrait){text(c,call,slot(r,32,6,800,r.h*.19),22,17,WHITE);
 text(c,BRAND.contact.website,slot(r,32,r.h*.23,800,r.h*.32),42,30,WHITE,900);
 box(c,32,r.y+r.h*.61,800,1,"#708093");
 text(c,BRAND.contact.phone,slot(r,32,r.h*.65,470,r.h*.29),36,27,WHITE,900);
 text(c,"WhatsApp & calls",slot(r,510,r.h*.65,300,r.h*.29),23,17,WHITE,500);
  }else{const left=slot(r,30,6,345,r.h-12),right=slot(r,400,6,425,r.h-12);
 text(c,d.reservationsOpen?"RESERVE ON":"VIEW ON",slot(left,0,0,left.w,left.h*.25),22,15,WHITE,700);
 text(c,"ResKonnect",slot(left,0,left.h*.25,left.w,left.h*.42),46,26,WHITE,900);
 box(c,left.x,left.y+left.h*.69,95,4,d.accent);
 text(c,BRAND.contact.website,slot(left,0,left.h*.76,left.w,left.h*.24),25,16,WHITE,700);
 box(c,385,r.y+9,1,r.h-18,WHITE);
 const icon=Math.min(58,right.h*.48);amenityIcon(c,"",slot(right,0,(right.h-icon)/2,icon,icon),WHITE,"phone");
 text(c,"WhatsApp & Calls",slot(right,70,right.h*.12,right.w-70,right.h*.32),23,16,WHITE,700);
 text(c,BRAND.contact.phone,slot(right,70,right.h*.48,right.w-70,right.h*.44),42,24,WHITE,900);}
 stripes(c,slot(r,855,0,145,r.h));
}
export function renderPoster(d:PackData,format:PackFormat,vectorText?:PrintText[]){
 if(typeof document.fonts!=="undefined"&&!packFontsLoaded)throw new Error("Load the approved typeface before rendering.");
 validate(d);const spec=FORMATS[format],{el,c}=canvas(spec.width,spec.height);const h=spec.height/spec.width*1000;c.scale(spec.width/1000,spec.height/h);
 if(vectorText)printText.set(c,vectorText);
 const b=bands(format);header(c,d,b[0]);
 if(format==="tiktok"){
 const t=b[1];fill(c,t,NAVY);box(c,32,t.y+14,115,5,d.accent);
 text(c,d.name.toUpperCase(),slot(t,32,26,520,t.h-36),64,32,WHITE,900,2);
 text(c,"STUDENT ACCOMMODATION",slot(t,580,12,385,t.h-24),32,24,WHITE,700,2);
 put(c,d.photos[0],b[2],true,cropFor(d,d.photos[0]),d.enhance);information(c,d,b[3]);gallery(c,d,b[4]);amenities(c,d,b[5],true);roomBand(c,d,b[6],true);waitBand(c,b[7],d.accent);footer(c,d,b[8],true);
 }else{
 const r=b[1];put(c,d.photos[0],slot(r,360,0,640,r.h),true,cropFor(d,d.photos[0]),d.enhance);poly(c,[[0,r.y],[545,r.y],[395,r.y+r.h],[0,r.y+r.h]],NAVY);
 // The entire text column is inside the NARROWEST part of the diagonal navy panel.
 const suffix=/\s+private\s*&\s*student\s+living$/i;
 const title=d.name.replace(suffix,"").replace(/\s+student accommodation$/i,""),subtitle=suffix.test(d.name)?"PRIVATE & STUDENT LIVING":"STUDENT ACCOMMODATION";
 text(c,title.toUpperCase(),slot(r,30,8,350,r.h*.43),76,26,WHITE,900,3,"left",1.02);
 text(c,subtitle,slot(r,30,r.h*.47,350,r.h*.29),35,20,d.accent,900,2,"left",1.04);
 box(c,32,r.y+r.h*.79,116,5,d.accent);
 text(c,"Student living in "+d.area,slot(r,30,r.h*.84,350,r.h*.14),21,13,WHITE,500,2);
 information(c,d,b[2]);gallery(c,d,b[3]);amenities(c,d,b[4],false);roomBand(c,d,b[5]);footer(c,d,b[6]);
 }
 printText.delete(c);return el;
}
export function renderShowcase(d:PackData,photo:HTMLImageElement,format:"original"|PackFormat="original"){
 if(typeof document.fonts!=="undefined"&&!packFontsLoaded)throw new Error("Load the approved typeface before rendering.");
 const spec=format==="original"?{width:photo.naturalWidth,height:photo.naturalHeight}:FORMATS[format];
 const {el,c}=canvas(spec.width,spec.height);const h=spec.height/spec.width*1000;c.scale(spec.width/1000,spec.height/h);
 const frame={x:0,y:0,w:1000,h};put(c,photo,frame,true,cropFor(d,photo),d.enhance);
 // Scale branding using BOTH dimensions, so landscape headers and footers remain legible.
 const head=Math.min(112,Math.max(65,h*.08)),top=Math.min(38,h*.029),left=530;
 const headerRect=slot(frame,left,top,470,head);
 poly(c,[[left+head*.48,top],[1000,top],[1000,top+head],[left+head*.48,top+head],[left,top+head*.55]],WHITE);
 const logoSize=head*.78,logoX=head*.55;
 put(c,d.logo,slot(headerRect,logoX,head*.10,logoSize,head*.80));
 const sep=logoX+logoSize+14;box(c,left+sep,top+head*.17,1,head*.66,"#7a8692");
 const partnerRect=slot(headerRect,sep+12,7,470-sep-24,head-14);
 if(d.partner)put(c,d.partner,partnerRect);else text(c,d.name,partnerRect,25,14,NAVY,900,2);
 const watermark=Math.min(130,h*.17);c.save();c.globalAlpha=.16;put(c,d.logo,slot(frame,(1000-watermark)/2,(h-watermark)/2,watermark,watermark));c.restore();
 const foot=Math.min(100,Math.max(52,h*.055)),r=slot(frame,0,h-foot,1000,foot);fill(c,r,"rgba(13,29,45,.83)");
 box(c,30,r.y+foot*.24,4,foot*.52,d.accent);
 text(c,d.name,slot(r,46,5,415,foot-10),27,16,WHITE,900,2);
 box(c,475,r.y+foot*.2,1,foot*.6,"#bfc9d4");
 text(c,d.area,slot(r,490,5,205,foot-10),21,14,WHITE,500,2);
 text(c,d.partner?"ResKonnect × "+d.name:"ResKonnect",slot(r,710,5,130,foot-10),19,11,WHITE,700,2);
 stripes(c,slot(r,855,0,145,foot));
 return el;
}
// Optional conservative social variant: keep all original artwork inside a protected inset.
export const SOCIAL_SAFE={left:.05,right:.18,top:.10,bottom:.22} as const;
export function renderSocialSafe(master:HTMLCanvasElement){
 if(master.width!==FORMATS.tiktok.width||master.height!==FORMATS.tiktok.height)throw Error("Expected 9:16 master");
 const {el,c}=canvas(master.width,master.height);const w=el.width,h=el.height;box(c,0,0,w,h,NAVY);
 const safe={x:w*SOCIAL_SAFE.left,y:h*SOCIAL_SAFE.top,w:w*(1-SOCIAL_SAFE.left-SOCIAL_SAFE.right),h:h*(1-SOCIAL_SAFE.top-SOCIAL_SAFE.bottom)};
 const r=fitRect(w,h,safe.x,safe.y,safe.w,safe.h);c.drawImage(master,r.x,r.y,r.w,r.h);return el;
}
export function photoQuality(d:PackData,format:PackFormat){
 const spec=FORMATS[format],scale=spec.width/1000,b=bands(format),hero=format==="tiktok"?b[2]:{...b[1],w:640},galleryBand=format==="tiktok"?b[4]:b[3],n=Math.min(3,d.photos.length-1);
 return d.photos.slice(0,n+1).map((p,i)=>{const target=i===0?hero:{w:galleryBand.w/n+Math.min(42,galleryBand.h*.22)*(i===1||i===n?.5:1),h:galleryBand.h};const upscale=Math.max(target.w*scale/p.naturalWidth,target.h*scale/p.naturalHeight)*cropFor(d,p).zoom;return {photo:i+1,source:[p.naturalWidth,p.naturalHeight],upscale:Number(upscale.toFixed(2)),effectiveDpi:format==="a4"?Math.round(300/upscale):null};});
}
export function exportPng(el:HTMLCanvasElement):Promise<Blob>{
 return new Promise((resolve,reject)=>{try{el.toBlob(b=>b?resolve(b):reject(new Error("PNG export failed")),"image/png");}catch(e){reject(e);}});
}

// A4 artwork retains the original photograph/shape layer, and embeds actual
// scalable Lato text at the same measured baseline coordinates as the PNG.
export function renderPrintSvg(d:PackData){
 const labels:PrintText[]=[];const master=renderPoster(d,"a4",labels);
 try{
 const esc=(s:string)=>s.replace(/[&<>"']/g,v=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[v]!));
 const fontCss=Object.entries(packFontSources()).map(([weight,data])=>'@font-face{font-family:RKPackLato;src:url(data:font/ttf;base64,'+data+') format("truetype");font-weight:'+weight+';}').join("");
 const height=FORMATS.a4.height/FORMATS.a4.width*1000;
 const textLayer=labels.map(t=>'<text x="'+t.x+'" y="'+t.y+'" font-family="RKPackLato" font-size="'+t.size+'" font-weight="'+t.weight+'" fill="'+esc(t.color)+'" xml:space="preserve">'+esc(t.value)+'</text>').join("");
 const markup='<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="210mm" height="297mm" viewBox="0 0 1000 '+height+'"><defs><style>'+fontCss+'</style></defs><image width="1000" height="'+height+'" xlink:href="'+master.toDataURL("image/png")+'" preserveAspectRatio="none"/>'+textLayer+'</svg>';
 return new Blob([markup],{type:"image/svg+xml"});
 }finally{master.width=1;master.height=1;}
}
