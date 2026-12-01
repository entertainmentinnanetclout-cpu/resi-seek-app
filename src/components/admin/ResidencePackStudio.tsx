import {useEffect,useRef,useState} from "react";
import {Link,useSearchParams} from "react-router-dom";
import {useAuth} from "@/contexts/AuthContext";
import {Button} from "@/components/ui/button";
import {supabase} from "@/integrations/supabase/client";
import {a4Pdf,a4VectorTextPdf,png300Dpi} from "@/lib/marketing/printPack";
import {packZip} from "@/lib/marketing/packZip";
import {BRAND} from "@/constants/brand";
import {FORMATS,FORMAT_COUNT,TEMPLATE_VERSION,bands,loadPackFonts,loadPackImage,readLocalImage,renderPoster,renderShowcase,renderSocialSafe,renderPrintSvg,packFontSources,type PrintText,DEFAULT_CROP,normalizeCrop,coverRect,type PhotoCrop,photoQuality,exportPng,type PackData,type PackFormat} from "@/lib/marketing/residencePack";

type Listing={id:string;name:string;city:string|null;canonical_city:string|null;campus:string|null;brand_accent_color:string|null;amenities:string[]|null;room_types:string[]|null;accepts_nsfas:boolean|null;accepts_private:boolean|null;reservations_2027_open:boolean|null;image_url:string|null;cover_image_url:string|null;images:unknown};
const photoUrl=(v:unknown)=>typeof v==="string"?v: v&&typeof v==="object"&&"url" in v&&typeof v.url==="string"?v.url:"";
const clean=(v:string)=>v.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"residence";
const initial={area:"",campus:"",accent:"#e6ab00",amenities:[] as string[],rooms:"",funding:"",reservationsOpen:false};
const field="w-full rounded-md border bg-background px-3 py-2 text-sm";

export default function ResidencePackStudio(){
 const [params,setParams]=useSearchParams();
 const {isGodMode,adminDepartments}=useAuth();
 const requestedId=params.get("residence")||"";
 const requestedFormat=params.get("format")||"square";
 const [catalogueReady,setCatalogueReady]=useState(false);
 const [search,setSearch]=useState("");
 const [list,setList]=useState<Listing[]>([]);
 const [selected,setSelected]=useState("");
 const [draft,setDraft]=useState(initial);
 const [photos,setPhotos]=useState<HTMLImageElement[]>([]);
 const [partner,setPartner]=useState<HTMLImageElement|undefined>();
 const [logo,setLogo]=useState<HTMLImageElement|null>(null);
 const [format,setFormat]=useState<PackFormat>("square");
 const [approved,setApproved]=useState(false);
 const [reviewed,setReviewed]=useState<PackFormat[]>([]);
 const [safePreview,setSafePreview]=useState("");
 const safeFile=useRef<Blob|null>(null);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 const [notice,setNotice]=useState("");
 const [preview,setPreview]=useState<string>("");
 const [previewKind,setPreviewKind]=useState<"poster"|"showcase">("poster");
 const [posterPreviews,setPosterPreviews]=useState<Partial<Record<PackFormat,string>>>({});
 const [actualSize,setActualSize]=useState(false);
 const [safeGuide,setSafeGuide]=useState(false);
 const [golden,setGolden]=useState<{url:string;name:string;difference:number;exact:boolean;regions:{name:string;difference:number}[];changed:number}|null>(null);
 const goldenUrl=useRef("");
 const [crops,setCrops]=useState<Map<HTMLImageElement,PhotoCrop>>(new Map());
 const [activePhoto,setActivePhoto]=useState(0);
 const [layoutPassed,setLayoutPassed]=useState(false);
 const [showcaseIndex,setShowcaseIndex]=useState(0);
 const [enhance,setEnhance]=useState(false);
 const [fontsLoaded,setFontsLoaded]=useState(false);
 const posterFiles=useRef<Partial<Record<PackFormat,Blob>>>({});
 const posterUrls=useRef<string[]>([]);
 const [progress,setProgress]=useState("");
 const [photoPending,setPhotoPending]=useState(false);
 const runId=useRef(0);
 const previewUrl=useRef("");
 const row=list.find(r=>r.id===selected);
 useEffect(()=>{
  let active=true;
  async function load(){
   try{
    // Existing AdminOS route and RLS remain authoritative; no service credentials.
    const {data,error}=await (supabase as any).from("residences").select("id,name,city,canonical_city,campus,brand_accent_color,amenities,room_types,accepts_nsfas,accepts_private,reservations_2027_open,image_url,cover_image_url,images").eq("is_visible",true).order("name").limit(1000);
    if(error)throw error;
    if(active){setList(data||[]);setCatalogueReady(true);}
    await loadPackFonts();if(active)setFontsLoaded(true);
    const emblem=await loadPackImage(BRAND.logos.icon);
    if(active)setLogo(emblem);
   }catch(e){if(active)setError(e instanceof Error?e.message:"Unable to load catalogue or official logo.");}
  }
  void load();
  return()=>{active=false;runId.current++;if(previewUrl.current)URL.revokeObjectURL(previewUrl.current);posterUrls.current.forEach(URL.revokeObjectURL);if(goldenUrl.current)URL.revokeObjectURL(goldenUrl.current);};
 },[]);
 useEffect(()=>{
  if(!catalogueReady)return;
  if(requestedId&&!list.some(r=>r.id===requestedId)){void select("");setNotice("This residence is not in the published catalogue. Select a published residence to create a marketing pack.");return;}
  void select(requestedId);
  // Re-run only for an explicit URL selection or newly loaded catalogue.
 },[catalogueReady,list,requestedId]);
 useEffect(()=>{if(Object.prototype.hasOwnProperty.call(FORMATS,requestedFormat)){const next=requestedFormat as PackFormat;setFormat(next);setActualSize(false);setApproved(false);if(posterFiles.current[next]){setPreviewKind("poster");setPreview(posterPreviews[next]||"");}}},[requestedFormat]);
 function chooseResidence(id:string){setSearch("");setParams(old=>{const p=new URLSearchParams(old);if(id)p.set("residence",id);else p.delete("residence");return p;},{replace:true});}
 function clearGolden(){if(goldenUrl.current)URL.revokeObjectURL(goldenUrl.current);goldenUrl.current="";setGolden(null);}
 function invalidate(){setLayoutPassed(false);clearGolden();setReviewed([]);setSafePreview("");safeFile.current=null;posterUrls.current.forEach(URL.revokeObjectURL);posterUrls.current=[];posterFiles.current={};setPosterPreviews({});setActualSize(false);setApproved(false);setPreviewKind("poster");setPreview("");if(previewUrl.current){URL.revokeObjectURL(previewUrl.current);previewUrl.current="";}}
 function change<K extends keyof typeof initial>(key:K,value:typeof initial[K]){invalidate();setDraft(d=>({...d,[key]:value}));}
 async function select(id:string){
  const current=++runId.current;const r=list.find(x=>x.id===id);
  setSelected(id);setCrops(new Map());setActivePhoto(0);setEnhance(false);setPhotos([]);setPartner(undefined);setError("");setNotice("");invalidate();
  if(!r){setPhotoPending(false);setDraft(initial);return;}
  const amenities=Array.isArray(r.amenities)?Array.from(new Set(r.amenities.filter(a=>typeof a==="string").map(a=>a.trim()).filter(Boolean))):[];
  const roomNames:Record<string,string>={single:"Single",sharing:"Sharing",bachelor:"Bachelor"};
  const rooms=(r.room_types||[]).map(v=>roomNames[v.toLowerCase()]).filter(Boolean);
  setDraft({area:r.canonical_city||r.city||"",campus:r.campus||"",accent:/^#[0-9a-f]{6}$/i.test(r.brand_accent_color||"")?r.brand_accent_color!:"#e6ab00",amenities,rooms:rooms.length?rooms.join(" & ")+" rooms":"",funding:[r.accepts_nsfas?"NSFAS":null,r.accepts_private?"Private-paying":null].filter(Boolean).join(" / "),reservationsOpen:r.reservations_2027_open===true});
  setPhotoPending(true);
  const urls=Array.from(new Set([r.cover_image_url,r.image_url,...(Array.isArray(r.images)?r.images.map(photoUrl):[])].filter((v):v is string=>typeof v==="string"&&/^https?:\/\//i.test(v)))).slice(0,24);
  const results=await Promise.allSettled(urls.map(loadPackImage));
  if(current!==runId.current)return;
  setPhotos(results.flatMap(v=>v.status==="fulfilled"?[v.value]:[]));
  setPhotoPending(false);
  const failures=results.filter(v=>v.status==="rejected").length;
  if(failures||amenities.length>8)setNotice([failures?failures+" listing photo(s) could not load. Upload the originals before approval.":"",amenities.length>8?"Choose up to eight verified amenities; none were silently removed.":""].filter(Boolean).join(" "));
 }
 async function upload(files:FileList|null,kind:"photos"|"partner"){
  if(!files?.length)return;
  if(files.length>(kind==="photos"?24:1)){setError("Select at most "+(kind==="photos"?24:1)+" file(s); no images were silently dropped.");return;}
  const current=++runId.current;setPhotoPending(true);setError("");invalidate();
  try{
   const decoded:HTMLImageElement[]=[];for(const file of Array.from(files)){decoded.push(await readLocalImage(file));if(current!==runId.current)return;}
   if(current!==runId.current)return;
   if(kind==="partner")setPartner(decoded[0]);else{setPhotos(decoded);setCrops(new Map());setActivePhoto(0);}
  }catch(e){if(current===runId.current)setError(e instanceof Error?e.message:"Image upload failed");}
  finally{if(current===runId.current)setPhotoPending(false);}
 }
 function data():PackData{
  if(!row||!logo)throw new Error("Select a residence and load the official ResKonnect logo.");
  if(!fontsLoaded)throw new Error("Approved fonts are not ready.");
  return {name:row.name,...draft,logo,partner,photos,crops,enhance};
 }
 function move(i:number){invalidate();setPhotos(old=>[old[i],...old.filter((_,index)=>index!==i)]);setActivePhoto(0);}
 const selectedPhoto=photos[activePhoto],activeCrop=normalizeCrop(selectedPhoto?crops.get(selectedPhoto):undefined);
 function changeCrop(change:Partial<PhotoCrop>){if(!selectedPhoto)return;invalidate();setCrops(old=>new Map(old).set(selectedPhoto,normalizeCrop({...old.get(selectedPhoto),...change})));}
 const cropSpec=FORMATS[format],cropFrame=selectedPhoto?coverRect(selectedPhoto.naturalWidth,selectedPhoto.naturalHeight,0,0,1000,cropSpec.height/cropSpec.width*1000,activeCrop):null;
 const exportReady=approved&&layoutPassed&&reviewed.length===FORMAT_COUNT&&Object.keys(posterPreviews).length===FORMAT_COUNT;
 async function validateCanvas(c:HTMLCanvasElement,w:number,h:number){if(c.width!==w||c.height!==h)throw Error("Export dimensions do not match locked template");const ctx=c.getContext("2d");if(!ctx)throw Error("Canvas unavailable");const pixels=ctx.getImageData(0,0,w,h).data;for(let i=3;i<pixels.length;i+=4)if(pixels[i]!==255)throw Error("Unfilled or transparent artwork detected. Use an opaque original photo.");}

 async function showPreview(kind:"poster"|"showcase"="poster",index=0){
  setError("");setBusy(true);
  try{
   const d=data();setApproved(false);setActualSize(false);
   if(kind==="poster"){
    invalidate();const files:Partial<Record<PackFormat,Blob>>={},urls:Partial<Record<PackFormat,string>>={};
    for(const key of Object.keys(FORMATS) as PackFormat[]){const canvas=renderPoster(d,key);await validateCanvas(canvas,FORMATS[key].width,FORMATS[key].height);const png=await exportPng(canvas);files[key]=key==="a4"?await png300Dpi(png):png;if(key==="tiktok"){const safe=renderSocialSafe(canvas);try{safeFile.current=await exportPng(safe);}finally{safe.width=1;safe.height=1;}}canvas.width=1;canvas.height=1;}
    // Every downloadable showcase format must pass the same geometry and opacity checks.
    for(let i=0;i<d.photos.length;i++){setProgress("Checking showcase "+(i+1)+" / "+d.photos.length);for(const key of ["original",...Object.keys(FORMATS)] as ("original"|PackFormat)[]){const photo=d.photos[i],spec=key==="original"?{width:photo.naturalWidth,height:photo.naturalHeight}:FORMATS[key];const c=renderShowcase(d,photo,key);try{await validateCanvas(c,spec.width,spec.height);}finally{c.width=1;c.height=1;}}}
    for(const key of Object.keys(FORMATS) as PackFormat[]){const url=URL.createObjectURL(files[key]!);urls[key]=url;posterUrls.current.push(url);}
    if(safeFile.current){const url=URL.createObjectURL(safeFile.current);posterUrls.current.push(url);setSafePreview(url);}posterFiles.current=files;setLayoutPassed(true);setPosterPreviews(urls);setPreviewKind("poster");setPreview(urls[format]!);return;
   }
   const showcase=renderShowcase(d,d.photos[index],format);let blob:Blob;try{await validateCanvas(showcase,FORMATS[format].width,FORMATS[format].height);blob=await exportPng(showcase);}finally{showcase.width=1;showcase.height=1;}const url=URL.createObjectURL(blob);setShowcaseIndex(index);setPreviewKind(kind);
   if(previewUrl.current)URL.revokeObjectURL(previewUrl.current);
   previewUrl.current=url;setPreview(url);setApproved(false);
  }catch(e){setError(e instanceof Error?e.message:"Preview failed");}
  finally{setBusy(false);setProgress("");}
 }
 async function compareGolden(file:File|undefined){
  if(!file||!posterFiles.current[format])return;
  setBusy(true);setError("");clearGolden();
  try{
   const master=await readLocalImage(file);const spec=FORMATS[format];
   if(Math.abs(master.naturalWidth/master.naturalHeight-spec.width/spec.height)>.001)throw Error("Reference aspect ratio does not match the selected format.");
   const source=URL.createObjectURL(posterFiles.current[format]!);
   try{const current=await loadPackImage(source);const canvas=document.createElement("canvas");canvas.width=spec.width;canvas.height=spec.height;const ctx=canvas.getContext("2d",{willReadFrequently:true});if(!ctx)throw Error("Canvas unavailable");
    try{ctx.drawImage(master,0,0,spec.width,spec.height);const a=ctx.getImageData(0,0,spec.width,spec.height).data;ctx.clearRect(0,0,spec.width,spec.height);ctx.drawImage(current,0,0);const b=ctx.getImageData(0,0,spec.width,spec.height).data;
     let sum=0,changed=0;const rs=bands(format),labels=format==="tiktok"?["Header","Title","Hero photograph","Location and campus","Gallery","Amenities","Room options","Waiting list","Footer"]:["Header","Hero and title","Location and campus","Gallery","Amenities","Room options / waiting list","Footer"];
     const regionTotals=rs.map(()=>({sum:0,count:0}));let band=0;
     for(let y=0;y<spec.height;y++){while(band<rs.length-1&&y>=Math.round((rs[band].y+rs[band].h)*spec.width/1000))band++;
      for(let x=0;x<spec.width;x++){const i=(y*spec.width+x)*4;let diff=0,max=0;for(let ch=0;ch<4;ch++){const delta=Math.abs(a[i+ch]-b[i+ch]);diff+=delta;max=Math.max(max,delta);}sum+=diff;regionTotals[band].sum+=diff;regionTotals[band].count+=4;if(max>12)changed++;}
     }
     const difference=sum/(a.length*255)*100,regions=regionTotals.map((r,i)=>({name:labels[i],difference:r.count?r.sum/(r.count*255)*100:0}));
     const url=URL.createObjectURL(file);goldenUrl.current=url;setGolden({url,name:file.name,difference,exact:sum===0&&master.naturalWidth===spec.width&&master.naturalHeight===spec.height,regions,changed:changed/(spec.width*spec.height)*100});
    }finally{canvas.width=1;canvas.height=1;}
   }finally{URL.revokeObjectURL(source);}
  }catch(e){setError(e instanceof Error?e.message:"Reference comparison failed");}finally{setBusy(false);}
 }
 async function downloadPack(){
  if(!exportReady||!preview)return;
  setBusy(true);setError("");setProgress("Rendering all poster formats…");
  try{
   const d=data();const entries:{name:string;blob:Blob}[]=[];let bytes=0;
   const add=(name:string,blob:Blob)=>{bytes+=blob.size;if(bytes>180*1024*1024)throw new Error("Pack exceeds 180 MB. Export fewer photos or individual images.");entries.push({name,blob});};
   for(const key of Object.keys(FORMATS) as PackFormat[]){const blob=posterFiles.current[key];if(!blob)throw new Error("Generate and approve all four poster previews first.");add("posters/"+key+".png",blob);}
   add("print/a4.pdf",await printPdf());
   add("print/a4-embedded-text.pdf",await vectorPdf());
   add("print/a4-vector-text.svg",renderPrintSvg(d));
   if(!safeFile.current)throw Error("Generate social-safe preview first.");add("posters/tiktok-safe.png",safeFile.current);
   add("captions/social-caption.txt",new Blob([d.name+" | "+d.area+"\n"+d.campus+"\n"+d.amenities.join(" · ")+"\n"+d.rooms+" · Subject to availability\n"+(d.funding?d.funding+"\n":"")+(d.reservationsOpen?"2027 reservations open.\n":"View the listing.\n")+"Visit "+BRAND.contact.website+" or WhatsApp/call "+BRAND.contact.phone+".\nPrefer a single room? Join the ResKonnect platform-wide Single Room Waiting List."]));
   for(let i=0;i<d.photos.length;i++){setProgress("Rendering photo "+(i+1)+" of "+d.photos.length);for(const key of ["original",...Object.keys(FORMATS)] as ("original"|PackFormat)[]){const c=renderShowcase(d,d.photos[i],key);add("showcase/"+key+"/photo-"+String(i+1).padStart(2,"0")+".png",await exportPng(c));c.width=1;c.height=1;}}
   const fileChecks:{file:string;bytes:number;sha256:string}[]=[];for(const e of entries){fileChecks.push({file:e.name,bytes:e.blob.size,sha256:Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",await e.blob.arrayBuffer())),b=>b.toString(16).padStart(2,"0")).join("")});}
   add("manifest.json",new Blob([JSON.stringify({template:TEMPLATE_VERSION,residenceId:row?.id,name:d.name,area:d.area,campus:d.campus,amenities:d.amenities,rooms:d.rooms,reservationsOpen:d.reservationsOpen,formats:FORMATS,sourcePhotoSizes:d.photos.map(p=>[p.naturalWidth,p.naturalHeight]),crops:d.photos.map(p=>normalizeCrop(d.crops?.get(p))),layoutChecks:"Passed for every poster and showcase format",enhancement:d.enhance,review:"Administrator approved rendered previews",print:"A4 lossless raster PDF and embedded-text PDF, 300 DPI PNG, SVG with embedded vector typography and raster photo/artwork layer",photoQuality:Object.fromEntries((Object.keys(FORMATS) as PackFormat[]).map(key=>[key,photoQuality(d,key)])),socialSafe:"Optional conservative inset; original 9:16 master retained",reviewedFormats:reviewed,font:"Bundled Lato Regular/Bold/Black",goldenVisualParity:"Not certified",files:fileChecks,geometry:"Bounded render slots; no clipping accepted"},null,2)],{type:"application/json"}));
   const blob=await packZip(entries);const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=clean(d.name)+"-marketing-pack.zip";a.click();window.setTimeout(()=>URL.revokeObjectURL(url),3000);
  }catch(e){setError(e instanceof Error?e.message:"Pack export failed");}finally{setBusy(false);setProgress("");}
 }
 async function printPdf(){
  const png=posterFiles.current.a4;if(!png)throw Error("Generate the A4 preview first.");
  const url=URL.createObjectURL(png);try{const img=await loadPackImage(url);const canvas=document.createElement("canvas");canvas.width=2480;canvas.height=3508;const ctx=canvas.getContext("2d");if(!ctx)throw Error("Print canvas unavailable");ctx.drawImage(img,0,0);try{return await a4Pdf(canvas);}finally{canvas.width=1;canvas.height=1;}}finally{URL.revokeObjectURL(url);}
 }
 function saveBlob(blob:Blob,name:string){const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=clean(row?.name||"residence")+"-"+name;a.click();window.setTimeout(()=>URL.revokeObjectURL(url),3000);}
 async function vectorPdf(){const labels:PrintText[]=[];const canvas=renderPoster(data(),"a4",labels);try{return await a4VectorTextPdf(canvas,labels,packFontSources());}finally{canvas.width=1;canvas.height=1;}}
 async function downloadVectorPdf(){if(!exportReady||busy)return;setBusy(true);setError("");try{saveBlob(await vectorPdf(),"A4-embedded-text.pdf");}catch(e){setError(e instanceof Error?e.message:"Embedded-text PDF failed");}finally{setBusy(false);}}
 function downloadSvg(){if(!exportReady)return;try{saveBlob(renderPrintSvg(data()),"A4-vector-text.svg");}catch(e){setError(e instanceof Error?e.message:"SVG export failed");}}
 async function downloadPrint(){
  if(!exportReady||!posterFiles.current.a4)return;
  setBusy(true);setError("");try{const pdf=await printPdf();const url=URL.createObjectURL(pdf);const a=document.createElement("a");a.href=url;a.download=clean(row?.name||"residence")+"-A4-print.pdf";a.click();window.setTimeout(()=>URL.revokeObjectURL(url),3000);}catch(e){setError(e instanceof Error?e.message:"Print failed");}finally{setBusy(false);}
 }
 async function download(kind:"poster"|"showcase",index=0,showcaseFormat:"original"|PackFormat="original"){
  if(!exportReady||!preview)return;
  setError("");setBusy(true);
  try{
   const d=data();const blob=kind==="poster"?posterFiles.current[format]:await exportPng(renderShowcase(d,d.photos[index],showcaseFormat));if(!blob)throw new Error("Generate the poster preview first.");const url=URL.createObjectURL(blob);
   const a=document.createElement("a");a.href=url;a.download=clean(d.name)+"-"+(kind==="poster"?"poster-"+format:"showcase-"+(index+1)+"-"+showcaseFormat)+".png";a.click();window.setTimeout(()=>URL.revokeObjectURL(url),3000);
  }catch(e){setError(e instanceof Error?e.message:"Export failed");}
  finally{setBusy(false);}
 }
 return <section className="space-y-4 rounded-xl border p-4">
  <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-xl font-black">Residence Marketing Studio</h2><p className="text-sm text-muted-foreground">Locked {TEMPLATE_VERSION} · Original photographs · Official logo · No generative artwork</p>{row&&<p className="mt-2 text-sm font-semibold">Creating marketing exports for {row.name}</p>}</div>{(isGodMode||adminDepartments.includes("accommodation"))&&<Button asChild variant="outline" size="sm"><Link to="/admin/accommodation?tab=residences">Back to residences</Link></Button>}</div>
  <div className="grid gap-2 rounded-xl border bg-muted/30 p-3 text-xs sm:grid-cols-3"><div><strong>1. Select residence</strong><p className="text-muted-foreground">Verify details and photographs.</p></div><div><strong>2. Generate & review</strong><p className="text-muted-foreground">Inspect four master formats.</p></div><div><strong>3. Export</strong><p className="text-muted-foreground">Download ZIP, posters or showcase photos.</p></div></div>
  <fieldset disabled={busy||photoPending} className="space-y-4 disabled:opacity-70">
   <div className="grid gap-2 sm:grid-cols-2"><label className="block space-y-1"><span className="text-sm font-semibold">Find residence</span><input className={field} value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search name, city or campus"/></label><label className="block space-y-1"><span className="text-sm font-semibold">Residence</span><select className={field} value={selected} onChange={e=>chooseResidence(e.target.value)}><option value="">{catalogueReady?"Select published residence":"Loading catalogue…"}</option>{list.filter(r=>r.id===selected||[r.name,r.city,r.canonical_city,r.campus].some(v=>v?.toLowerCase().includes(search.trim().toLowerCase()))).map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label></div>
   {row&&<>
    <div className="grid gap-3 sm:grid-cols-2">
     <label className="space-y-1 text-sm">Public suburb / city<input className={field} value={draft.area} onChange={e=>change("area",e.target.value)}/></label>
     <label className="space-y-1 text-sm">Confirmed campus(es)<input className={field} value={draft.campus} onChange={e=>change("campus",e.target.value)}/></label>
     <label className="space-y-1 text-sm">Residence accent<input className={field} type="color" value={draft.accent} onChange={e=>change("accent",e.target.value)}/></label>
     <label className="space-y-1 text-sm">Verified amenities (one per line, max eight)<textarea className={field} rows={4} value={draft.amenities.join("\n")} onChange={e=>change("amenities",e.target.value.split("\n"))}/></label>
    </div>
    <p className="text-xs text-muted-foreground">Room categories, reservation status and funding are read from the listing; no vacancy or accreditation guarantee is added.</p>
    <p className="text-sm">{draft.rooms||"No verified room categories"} · {draft.funding||"Funding not recorded"} · {draft.reservationsOpen?"2027 reservations open":"View listing"}</p>
    <div className="grid gap-3 sm:grid-cols-2">
     <label className="space-y-1 text-sm">Replace with original residence photos<input type="file" className={field} accept="image/png,image/jpeg,image/webp" multiple onChange={e=>void upload(e.target.files,"photos")}/></label>
     <label className="space-y-1 text-sm">Optional official residence logo<input type="file" className={field} accept="image/png,image/jpeg,image/webp" onChange={e=>void upload(e.target.files,"partner")}/></label>
    </div>
    {partner&&<div className="flex items-center gap-3"><img src={partner.src} alt="Residence logo" className="max-h-20 max-w-32 object-contain"/><Button variant="outline" size="sm" onClick={()=>{invalidate();setPartner(undefined);}}>Use residence name instead</Button></div>}
    <p className="text-sm font-semibold">Photo editor · Select any photograph to adjust its crop</p>
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">{photos.map((p,i)=><button type="button" key={i} onClick={()=>setActivePhoto(i)} aria-pressed={i===activePhoto} className={"overflow-hidden rounded-md border text-xs "+(i===activePhoto?"ring-2 ring-primary":"")}><img src={p.src} alt={"Photo "+(i+1)} className="aspect-square w-full object-cover"/><span>{i===0?"Main photo":"Photo "+(i+1)} · {p.naturalWidth}×{p.naturalHeight}</span></button>)}</div>
    {selectedPhoto&&cropFrame&&<div className="grid gap-4 rounded-xl border p-3 md:grid-cols-2">
     <div className="space-y-2"><p className="text-sm font-semibold">Live crop · Photo {activePhoto+1} · {FORMATS[format].label}</p><div className="relative mx-auto max-w-[320px] overflow-hidden rounded border" style={{aspectRatio:cropSpec.width+"/"+cropSpec.height}}><img src={selectedPhoto.src} alt="Live edge to edge showcase crop" className="absolute max-w-none" style={{left:(cropFrame.x/10)+"%",top:(cropFrame.y/(cropSpec.height/cropSpec.width*10))+"%",width:(cropFrame.w/10)+"%",height:(cropFrame.h/(cropSpec.height/cropSpec.width*10))+"%"}}/></div><p className="text-xs text-muted-foreground">This is the showcase frame. Poster hero and gallery frames use the same crop settings with their own proportions.</p></div>
     <div className="space-y-3">
      <Button size="sm" variant="outline" disabled={activePhoto===0} onClick={()=>move(activePhoto)}>Make main photograph</Button>
      <label className="block space-y-1 text-sm">Zoom · {activeCrop.zoom.toFixed(2)}×<input className="w-full" type="range" min="1" max="2.5" step=".05" value={activeCrop.zoom} onChange={e=>changeCrop({zoom:Number(e.target.value)})}/></label>
      <label className="block space-y-1 text-sm">Horizontal focus · {Math.round(activeCrop.x*100)}%<input className="w-full" type="range" min="0" max="1" step=".01" value={activeCrop.x} onChange={e=>changeCrop({x:Number(e.target.value)})}/></label>
      <label className="block space-y-1 text-sm">Vertical focus · {Math.round(activeCrop.y*100)}%<input className="w-full" type="range" min="0" max="1" step=".01" value={activeCrop.y} onChange={e=>changeCrop({y:Number(e.target.value)})}/></label>
      <Button size="sm" variant="outline" onClick={()=>changeCrop(DEFAULT_CROP)}>Reset selected crop</Button>
      <label className="flex gap-2 text-sm"><input type="checkbox" checked={enhance} onChange={e=>{invalidate();setEnhance(e.target.checked);}}/>Optional subtle brightness and contrast correction</label>
      <Button size="sm" variant="outline" onClick={()=>{invalidate();setCrops(new Map());setEnhance(false);}}>Reset all photo crops</Button>
     </div>
    </div>}
    {photos.some(p=>Math.min(p.naturalWidth,p.naturalHeight)<1080)&&<p className="text-xs text-amber-700">Some original photos are below 1080 px on their short edge. Export sizing does not add native photographic detail.</p>}
    <label className="block space-y-1 text-sm">Export format<select className={field} value={format} onChange={e=>{const next=e.target.value as PackFormat;clearGolden();setFormat(next);setActualSize(false);setApproved(false);if(posterPreviews[next]){setPreviewKind("poster");setPreview(posterPreviews[next]!);}else setPreview("");}}>{Object.entries(FORMATS).map(([k,v])=><option key={k} value={k}>{v.label} — {v.width}×{v.height}</option>)}</select></label>
    <Button className="w-full sm:w-auto" onClick={()=>void showPreview()} disabled={!logo||!fontsLoaded||photos.length<3}>Generate marketing previews</Button>
    {photos.length<3&&<p className="text-xs text-muted-foreground">At least three original photos are needed. Upload missing photos above.</p>}
    {photos.length>0&&<div className="flex flex-wrap gap-2">{photos.map((_,i)=><Button key={i} size="sm" variant="outline" onClick={()=>void showPreview("showcase",i)}>Preview showcase {i+1}</Button>)}</div>}
    <p className="text-xs text-muted-foreground">Exports retain original photo detail; enlarging a low-resolution photo does not create native 4K detail. Every photo frame uses edge to edge cover fitting. Original proportions are preserved without stretching; cropped edges can be adjusted using the controls above.</p>
   </>}
  </fieldset>
  {photoPending&&<p role="status">Loading original images…</p>}{progress&&<p role="status">{progress}</p>}
  {notice&&<p className="text-sm text-amber-700">{notice}</p>}
  {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
  {preview&&<div className="space-y-3 min-w-0">
    {Object.keys(posterPreviews).length===FORMAT_COUNT&&<div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">{(Object.keys(FORMATS) as PackFormat[]).map(key=><button key={key} type="button" disabled={busy} onClick={()=>{clearGolden();setFormat(key);setPreviewKind("poster");setPreview(posterPreviews[key]!);setActualSize(false);setApproved(false);}} className="min-w-0 rounded-lg border p-2 text-left"><div className="flex h-[230px] items-end justify-center bg-muted/40 p-2"><img src={posterPreviews[key]} alt={FORMATS[key].label+" rendered export"} width={FORMATS[key].width} height={FORMATS[key].height} className="block h-auto w-auto max-h-full max-w-full object-contain" /></div><p className="mt-2 text-sm font-semibold">{FORMATS[key].label}</p><p className="text-xs text-muted-foreground">{FORMATS[key].width} × {FORMATS[key].height}</p><p className="mt-1 text-xs font-semibold">{reviewed.includes(key)?"Reviewed":"Needs review"}{format===key?" · Selected":""}</p></button>)}</div>}
    <div className="flex flex-wrap items-center gap-2"><Button variant="outline" size="sm" onClick={()=>setActualSize(v=>!v)}>{actualSize?"Fit to screen":"Inspect at 100% (actual pixels)"}</Button><span className="text-xs text-muted-foreground">{FORMATS[format].width} × {FORMATS[format].height} px · Exact rendered PNG</span>{format==="tiktok"&&<label className="flex gap-2 text-xs"><input type="checkbox" checked={safeGuide} onChange={e=>setSafeGuide(e.target.checked)}/>Show approximate TikTok interface zones</label>}</div>
    <div className="max-w-full overflow-auto rounded-lg border bg-muted/40 p-3" style={{maxHeight:actualSize?720:undefined}}><div className="relative mx-auto" style={{width:actualSize?FORMATS[format].width:"fit-content",maxWidth:actualSize?"none":"100%"}}><img alt={previewKind==="poster"?"Poster export preview":"Showcase export preview "+(showcaseIndex+1)} src={preview} width={FORMATS[format].width} height={FORMATS[format].height} style={actualSize?{width:FORMATS[format].width,height:FORMATS[format].height,maxWidth:"none",maxHeight:"none"}:{width:"auto",height:"auto",maxWidth:"100%",maxHeight:680,margin:"0 auto"}} className="block object-contain"/>{format==="tiktok"&&safeGuide&&<div className="pointer-events-none absolute inset-0" aria-hidden="true"><div className="absolute inset-x-0 top-0 h-[10%] border-b border-dashed border-white bg-black/25"/><div className="absolute inset-y-0 right-0 w-[18%] border-l border-dashed border-white bg-black/25"/><div className="absolute inset-x-0 bottom-0 h-[22%] border-t border-dashed border-white bg-black/25"/></div>}</div></div>
    {previewKind==="poster"&&<div className="rounded-lg border p-3 space-y-2"><h3 className="font-semibold">Golden reference comparison</h3><p className="text-xs text-muted-foreground">Compare the same residence and format to an original approved artwork. A different residence or photo naturally changes the pixels. The score is a diagnostic, not a certification.</p><input type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={e=>void compareGolden(e.target.files?.[0])}/>{golden&&<><div className="grid grid-cols-2 gap-2"><div><p className="text-xs font-semibold">Original reference</p><img className="w-full h-auto" src={golden.url} alt="Original golden reference"/></div><div><p className="text-xs font-semibold">Current export</p><img className="w-full h-auto" src={posterPreviews[format]} alt="Current rendered poster"/></div></div><p className="text-sm">{golden.name} · {golden.difference.toFixed(3)}% mean pixel-channel difference · {golden.exact?"Exact pixel match":"Not pixel-identical"}</p><p className="text-xs text-muted-foreground">{golden.changed.toFixed(2)}% of pixels differ by more than 12/255 in at least one channel. Compression, fonts and different photos may affect results.</p><div className="grid gap-1 sm:grid-cols-2">{golden.regions.map(r=><div key={r.name} className="flex justify-between gap-2 text-xs rounded border px-2 py-1"><span>{r.name}</span><span>{r.difference.toFixed(3)}%</span></div>)}</div></>}</div>}
    {previewKind==="poster"&&<div className="rounded-lg border p-3 space-y-2"><h3 className="font-semibold">Format quality review</h3><p className="text-xs text-muted-foreground">Inspect each actual export individually before approving. Photo resolution estimates reflect the cropped image slot, not just the output canvas.</p>{row&&logo&&photos.length>=3&&<div className="text-xs space-y-1">{photoQuality(data(),format).map(q=><p key={q.photo} className={q.upscale>1.25?"text-amber-700":""}>Photo {q.photo} · {q.source.join(" × ")} px · {q.upscale.toFixed(2)}× scaling{q.effectiveDpi!==null?" · ~"+q.effectiveDpi+" effective DPI":""}{q.upscale>1.25?" — original detail may be limited":""}</p>)}</div>}<Button size="sm" variant="outline" disabled={busy||!posterFiles.current[format]} onClick={()=>{setReviewed(old=>old.includes(format)?old:[...old,format]);setApproved(false);}}>Mark {FORMATS[format].label} reviewed</Button><p className="text-xs">{reviewed.length} / {FORMAT_COUNT} master formats reviewed</p></div>}
    {safePreview&&<details className="rounded-lg border p-3"><summary className="cursor-pointer font-semibold text-sm">Optional 9:16 interface-safe variant</summary><p className="text-xs text-muted-foreground mt-2">The full master is inset into a conservative viewing area. Platform interface layouts vary; the original master is unchanged.</p><img src={safePreview} alt="Actual social-safe export" className="mx-auto max-h-[600px] max-w-full object-contain mt-2"/><Button size="sm" variant="outline" disabled={!exportReady||busy} onClick={()=>safeFile.current&&saveBlob(safeFile.current,"tiktok-safe.png")}>Download safe variant</Button></details>}
    <p role="status" className="text-sm font-semibold">{layoutPassed?"Layout checks passed · all poster and showcase dimensions and opacity verified":"Export locked · generate all previews to complete automatic layout checks"}</p>
    <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={approved} disabled={busy||!layoutPassed||Object.keys(posterPreviews).length!==FORMAT_COUNT||reviewed.length!==FORMAT_COUNT} onChange={e=>setApproved(e.target.checked)}/>I reviewed all four poster previews and the showcase design, and verified logos, photos, area, campus and amenities. Approve this pack for export.</label>
    <div className="flex flex-wrap gap-2 rounded-xl border bg-muted/25 p-3" aria-label="Marketing export tools"><Button disabled={!exportReady||busy} onClick={()=>void downloadPack()}>Download complete marketing ZIP</Button><Button variant="outline" disabled={!exportReady||busy} onClick={()=>void download("poster")}>Download poster PNG</Button><Button variant="outline" disabled={!exportReady||busy} onClick={()=>void downloadPrint()}>A4 print PDF</Button><Button variant="outline" disabled={!exportReady||busy} onClick={downloadSvg}>A4 vector-text SVG</Button><Button variant="outline" disabled={!exportReady||busy} onClick={()=>void downloadVectorPdf()}>A4 embedded-text PDF</Button></div><p className="text-xs text-muted-foreground">The lossless PDF preserves the approved PNG pixels. The additional embedded-text PDF and SVG use scalable typography over the raster artwork; compare them before print. PNG contains 300 DPI metadata. The optional social-safe PNG is included separately.</p>
    <div className="space-y-2"><h3 className="font-semibold">Individual showcase exports</h3>{photos.map((_,i)=><div key={i} className="flex flex-wrap items-center gap-2"><span className="text-sm">Photo {i+1}</span><Button size="sm" variant="outline" disabled={!exportReady||busy} onClick={()=>void download("showcase",i)}>Original</Button><Button size="sm" variant="outline" disabled={!exportReady||busy} onClick={()=>void download("showcase",i,format)}>{FORMATS[format].label}</Button></div>)}</div>
  </div>}
 </section>;
}
