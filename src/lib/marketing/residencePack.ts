import { BRAND } from "@/constants/brand";

export const TEMPLATE_VERSION = "residence-pack-v1";
export const FORMATS = {
 square:{width:2000,height:2000,label:"Square · 1:1"},
 instagram:{width:2160,height:2700,label:"Instagram feed · 4:5"},
 tiktok:{width:2160,height:3840,label:"TikTok / Reels / Status · 9:16"},
} as const;
export type PackFormat=keyof typeof FORMATS;
export type PackData={name:string;area:string;campus:string;accent:string;amenities:string[];rooms:string;reservationsOpen:boolean;funding:string;photos:HTMLImageElement[];logo:HTMLImageElement;partner?:HTMLImageElement};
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
function image(ctx:CanvasRenderingContext2D,img:HTMLImageElement,x:number,y:number,w:number,h:number,cover=false){
 const r=fitRect(img.naturalWidth,img.naturalHeight,x,y,w,h,cover);
 ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.drawImage(img,r.x,r.y,r.w,r.h);ctx.restore();
}
function box(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,color:string){c.fillStyle=color;c.fillRect(x,y,w,h);}
function poly(c:CanvasRenderingContext2D,points:number[][],color:string){c.fillStyle=color;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();}
function stripe(c:CanvasRenderingContext2D,w:number,y:number,h:number){
 STRIPES.forEach((color,i)=>{const x=w-h*1.2+i*h*.35;poly(c,[[x,y+h],[x+h,y],[x+h*1.3,y],[x+h*.3,y+h]],color);});
}
function label(c:CanvasRenderingContext2D,s:string,x:number,y:number,max:number,size:number,color=NAVY,weight=700,min=size*.7){
 if(!s)return;c.textBaseline="top";c.textAlign="left";
 let n=size;do{c.font=weight+" "+n+"px Arial, sans-serif";if(c.measureText(s).width<=max)break;n-=1;}while(n>=min);
 if(c.measureText(s).width>max)throw new Error("Text cannot fit: "+s);
 c.fillStyle=color;c.fillText(s,x,y);
}
function lines(c:CanvasRenderingContext2D,s:string,x:number,y:number,max:number,size:number,lineH:number,count:number,color=NAVY,weight=700){
 const words=s.trim().split(/\s+/);let line="",out:string[]=[];c.font=weight+" "+size+"px Arial, sans-serif";
 for(const word of words){const next=line?line+" "+word:word;if(line&&c.measureText(next).width>max){out.push(line);line=word;}else line=next;}if(line)out.push(line);
 if(out.length>count)throw new Error("Text exceeds locked layout: "+s);
 out.forEach((v,i)=>label(c,v,x,y+i*lineH,max,size,color,weight,size*.75));
}
function validate(d:PackData){
 if(!d.name.trim()||!d.area.trim()||!d.campus.trim()||!d.rooms.trim())throw new Error("Residence name, public area, campus and room categories are required.");
 if(/\d/.test(d.area)||/\b(street|road|avenue|drive|lane|str)\b/i.test(d.area))throw new Error("Use a suburb or city only, not a street address.");
 if(!/^#[0-9a-f]{6}$/i.test(d.accent))throw new Error("Invalid accent colour.");
 if(d.photos.length<3)throw new Error("Select at least three original photos for the poster.");
 if(d.amenities.some(a=>!a.trim())||d.amenities.length<1||d.amenities.length>6)throw new Error("Select one to six verified amenities.");
}
function canvas(w:number,h:number){const el=document.createElement("canvas");el.width=w;el.height=h;const c=el.getContext("2d");if(!c)throw new Error("Canvas unavailable");c.imageSmoothingQuality="high";return {el,c};}
function accentText(hex:string){const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return (rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722)>.179?NAVY:WHITE;}

function renderPortrait(d:PackData){
 const {el,c}=canvas(FORMATS.tiktok.width,FORMATS.tiktok.height);const w=1000,h=FORMATS.tiktok.height/FORMATS.tiktok.width*w;c.scale(FORMATS.tiktok.width/w,FORMATS.tiktok.height/h);
 const header=h*.067,title=h*.102,hero=h*.28,info=h*.067,gallery=h*.12,amen=h*.118,room=h*.055,wait=h*.092;
 box(c,0,0,w,h,WHITE);
 image(c,d.logo,28,header*.09,85,header*.82);label(c,"ResKonnect",125,header*.24,360,39,NAVY,900);label(c,"STUDENT ACCOMMODATION & OPPORTUNITIES",125,header*.64,360,12,NAVY,700);
 box(c,520,header*.12,1,header*.76,"#ccd2db");
 if(d.partner)image(c,d.partner,545,header*.1,300,header*.8);else{label(c,d.name.toUpperCase(),545,header*.28,300,25);label(c,"STUDENT ACCOMMODATION",545,header*.62,300,13);}stripe(c,w,0,105);
 let y=header;box(c,0,y,w,title,NAVY);box(c,32,y+14,115,5,d.accent);
 lines(c,d.name.toUpperCase(),32,y+31,520,49,52,2,WHITE,900);lines(c,"STUDENT ACCOMMODATION",580,y+title*.36,388,31,36,2,WHITE,700);
 y+=title;image(c,d.photos[0],0,y,w,hero,true);
 y+=hero;box(c,0,y,w,info,GRAY);lines(c,d.area,30,y+info*.16,255,28,31,2);box(c,295,y+info*.1,1,info*.8,"#c9d0d9");lines(c,d.campus,310,y+info*.16,335,24,27,3);box(c,660,y,340,info,d.accent);
 const ac=accentText(d.accent);
 label(c,d.reservationsOpen?"RESERVATIONS OPEN":"VIEW LISTING",680,y+info*.17,300,23,ac);label(c,d.reservationsOpen?"2027":"RESKONNECT",680,y+info*.46,300,44,ac,900);
 y+=info;const n=Math.min(3,d.photos.length-1);for(let i=0;i<n;i++)image(c,d.photos[i+1],i*w/n+2,y,w/n-4,gallery,true);
 y+=gallery;box(c,0,y,w,amen,GRAY);const cols=3,rows=Math.ceil(d.amenities.length/cols),ch=amen/rows,cw=w/cols;
 d.amenities.forEach((a,i)=>{const x=i%cols*cw,yy=y+Math.floor(i/cols)*ch;box(c,x+cw/2-12,yy+ch*.13,24,24,d.accent);label(c,"✓",x+cw/2-8,yy+ch*.13,20,21,ac,900);label(c,a,x+12,yy+ch*.52,cw-24,23);});
 y+=amen;box(c,0,y,w,room,d.accent);label(c,d.rooms,32,y+room*.12,936,32,ac,900);label(c,d.funding||"Enquire about availability.",32,y+room*.57,936,19,ac,500);
 y+=room;box(c,0,y,w,wait,WHITE);box(c,30,y+12,4,wait-24,d.accent);label(c,"RESKONNECT PLATFORM FEATURE",50,y+14,900,19,NAVY,700);label(c,"Single Room Waiting List",50,y+44,900,34,NAVY,900);lines(c,"Prefer a single room? Join ResKonnect’s waiting list for matching across residences. Subject to availability.",50,y+90,900,24,28,2,NAVY,500);
 y+=wait;const footer=h-y;box(c,0,y,w,footer,NAVY);label(c,d.reservationsOpen?"RESERVE ON RESKONNECT":"VIEW ON RESKONNECT",32,y+15,890,22,WHITE,700);label(c,BRAND.contact.website,32,y+47,890,42,WHITE,900);box(c,32,y+103,920,1,"#708093");label(c,BRAND.contact.phone,32,y+116,490,36,WHITE,900);label(c,"WhatsApp & calls",540,y+124,330,24,WHITE,500);stripe(c,w,h-100,100);
 return el;
}

export function renderPoster(d:PackData,format:PackFormat){
 validate(d);if(format==="tiktok")return renderPortrait(d);const spec=FORMATS[format],{el,c}=canvas(spec.width,spec.height);const w=1000,h=spec.height/spec.width*1000;c.scale(spec.width/w,spec.height/h);
 // Fixed proportions per format, not a scaled square. Only photo and approved data vary.
 const header=h*.115,hero=h*.318,info=h*.077,gallery=h*.20,amen=h*.075,rooms=h*.125,footer=h-header-hero-info-gallery-amen-rooms;
 box(c,0,0,w,h,WHITE);
 image(c,d.logo,28,header*.09,85,header*.82);
 label(c,"ResKonnect",125,header*.24,360,39,NAVY,900);
 label(c,"STUDENT ACCOMMODATION & OPPORTUNITIES",125,header*.64,360,12,NAVY,700);
 box(c,520,header*.12,1,header*.76,"#ccd2db");
 if(d.partner)image(c,d.partner,545,header*.1,300,header*.8);else{label(c,d.name.toUpperCase(),545,header*.28,300,25);label(c,"STUDENT ACCOMMODATION",545,header*.62,300,13);}
 stripe(c,w,0,Math.min(header,105));
 let y=header;image(c,d.photos[0],360,y,640,hero,true);
 poly(c,[[0,y],[545,y],[395,y+hero],[0,y+hero]],NAVY);
 lines(c,d.name.toUpperCase(),32,y+hero*.12,385,50,52,3,WHITE,900);
 label(c,"STUDENT ACCOMMODATION",32,y+hero*.70,340,25,d.accent,900);
 box(c,32,y+hero*.82,116,5,d.accent);
 label(c,"Student living in "+d.area,32,y+hero*.88,340,17,WHITE,500);
 y+=hero;box(c,0,y,w,info,GRAY);
 label(c,d.area.toUpperCase(),30,y+info*.2,250,25);label(c,"Location",30,y+info*.62,250,13,NAVY,500);
 box(c,295,y+info*.1,1,info*.8,"#c9d0d9");lines(c,d.campus.toUpperCase(),310,y+info*.16,338,23,25,2);
 box(c,660,y,340,info,d.accent);const ac=accentText(d.accent);
 label(c,d.reservationsOpen?"2027":"VIEW",680,y+info*.15,118,46,ac,900);
 lines(c,d.reservationsOpen?"RESERVATIONS OPEN":"ON RESKONNECT",810,y+info*.20,174,18,20,2,ac);
 y+=info;const galleryCount=Math.min(3,d.photos.length-1);for(let i=0;i<galleryCount;i++)image(c,d.photos[i+1],i*w/galleryCount+2,y,w/galleryCount-4,gallery,true);
 y+=gallery;box(c,0,y,w,amen,GRAY);
 const cell=w/d.amenities.length;d.amenities.forEach((a,i)=>{const x=i*cell; if(i)box(c,x,y+amen*.15,1,amen*.7,"#d5dce3");box(c,x+cell/2-11,y+amen*.13,22,22,d.accent);label(c,"✓",x+cell/2-8,y+amen*.13,20,20,accentText(d.accent),900);label(c,a,x+8,y+amen*.52,cell-16,18,NAVY,700);});
 y+=amen;box(c,0,y,418,rooms,d.accent);box(c,418,y,582,rooms,WHITE);
 label(c,"ROOM OPTIONS",30,y+rooms*.13,365,16,ac,700);lines(c,d.rooms,30,y+rooms*.32,365,30,33,2,ac,900);
 label(c,d.funding||"Enquire about availability.",30,y+rooms*.81,365,16,ac,500);
 label(c,"Single Room Waiting List",440,y+rooms*.12,530,29,NAVY,900);
 lines(c,"Prefer a single room? Join ResKonnect’s waiting list for matching across residences. Subject to availability.",440,y+rooms*.43,530,18,21,3,NAVY,500);
 y+=rooms;box(c,0,y,w,footer,NAVY);
 label(c,d.reservationsOpen?"RESERVE ON RESKONNECT":"VIEW ON RESKONNECT",30,y+footer*.15,450,17,WHITE,700);
 label(c,BRAND.contact.website,30,y+footer*.48,450,29,WHITE,900);
 box(c,475,y+footer*.15,1,footer*.7,"#708093");label(c,"WHATSAPP & CALLS",500,y+footer*.15,400,17,WHITE,700);label(c,BRAND.contact.phone,500,y+footer*.48,365,35,WHITE,900);stripe(c,w,y,Math.min(footer,100));
 return el;
}
export function renderShowcase(d:PackData,photo:HTMLImageElement,format:"original"|PackFormat="original"){
 const spec=format==="original"?{width:photo.naturalWidth,height:photo.naturalHeight}:FORMATS[format];
 const {el,c}=canvas(spec.width,spec.height);const w=1000,h=spec.height/spec.width*1000;c.scale(spec.width/w,spec.height/h);
 box(c,0,0,w,h,NAVY);
 // Original format is uncropped. Social formats letterbox rather than inventing missing image content.
 image(c,photo,0,0,w,h,false);
 const top=h*.029,head=Math.min(h*.08,130),left=w*.53;
 poly(c,[[left+head*.48,top],[w,top],[w,top+head],[left+head*.48,top+head],[left,top+head*.55]],WHITE);
 image(c,d.logo,left+head*.55,top+head*.08,head*.76,head*.84);
 const sep=left+head*1.45;box(c,sep,top+head*.17,1,head*.66,"#7a8692");
 if(d.partner)image(c,d.partner,sep+14,top+head*.08,w-sep-28,head*.84);else label(c,d.name,sep+14,top+head*.34,w-sep-28,22,NAVY,900);
 c.save();c.globalAlpha=.16;image(c,d.logo,w*.435,(h-w*.13)/2,w*.13,w*.13);c.restore();
 const foot=Math.min(h*.055,110),y=h-foot;box(c,0,y,w,foot,"rgba(13,29,45,.83)");
 box(c,30,y+foot*.24,4,foot*.52,d.accent);
 label(c,d.name,49,y+foot*.31,420,25,WHITE,900);
 box(c,485,y+foot*.2,1,foot*.6,"#bfc9d4");
 label(c,d.area,500,y+foot*.34,210,19,WHITE,500);
 label(c,"ResKonnect",730,y+foot*.34,155,19,WHITE,700);
 stripe(c,w,y,foot);
 return el;
}
export function exportPng(el:HTMLCanvasElement):Promise<Blob>{
 return new Promise((resolve,reject)=>{try{el.toBlob(b=>b?resolve(b):reject(new Error("PNG export failed")),"image/png");}catch(e){reject(e);}});
}
