import {useEffect,useRef,useState} from "react";
import {Button} from "@/components/ui/button";
import {supabase} from "@/integrations/supabase/client";
import {packZip} from "@/lib/marketing/packZip";
import {BRAND} from "@/constants/brand";
import {FORMATS,TEMPLATE_VERSION,loadPackImage,readLocalImage,renderPoster,renderShowcase,exportPng,type PackData,type PackFormat} from "@/lib/marketing/residencePack";

type Listing={id:string;name:string;city:string|null;canonical_city:string|null;campus:string|null;brand_accent_color:string|null;amenities:string[]|null;room_types:string[]|null;accepts_nsfas:boolean|null;accepts_private:boolean|null;reservations_2027_open:boolean|null;image_url:string|null;cover_image_url:string|null;images:unknown};
const photoUrl=(v:unknown)=>typeof v==="string"?v: v&&typeof v==="object"&&"url" in v&&typeof v.url==="string"?v.url:"";
const clean=(v:string)=>v.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"residence";
const initial={area:"",campus:"",accent:"#e6ab00",amenities:[] as string[],rooms:"",funding:"",reservationsOpen:false};
const field="w-full rounded-md border bg-background px-3 py-2 text-sm";

export default function ResidencePackStudio(){
 const [list,setList]=useState<Listing[]>([]);
 const [selected,setSelected]=useState("");
 const [draft,setDraft]=useState(initial);
 const [photos,setPhotos]=useState<HTMLImageElement[]>([]);
 const [partner,setPartner]=useState<HTMLImageElement|undefined>();
 const [logo,setLogo]=useState<HTMLImageElement|null>(null);
 const [format,setFormat]=useState<PackFormat>("square");
 const [approved,setApproved]=useState(false);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 const [notice,setNotice]=useState("");
 const [preview,setPreview]=useState<string>("");
 const [previewKind,setPreviewKind]=useState<"poster"|"showcase">("poster");
 const [posterPreviews,setPosterPreviews]=useState<Partial<Record<PackFormat,string>>>({});
 const [actualSize,setActualSize]=useState(false);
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
    if(active)setList(data||[]);
    const emblem=await loadPackImage(BRAND.logos.icon);
    if(active)setLogo(emblem);
   }catch(e){if(active)setError(e instanceof Error?e.message:"Unable to load catalogue or official logo.");}
  }
  void load();
  return()=>{active=false;runId.current++;if(previewUrl.current)URL.revokeObjectURL(previewUrl.current);posterUrls.current.forEach(URL.revokeObjectURL);};
 },[]);
 function invalidate(){posterUrls.current.forEach(URL.revokeObjectURL);posterUrls.current=[];posterFiles.current={};setPosterPreviews({});setActualSize(false);setApproved(false);setPreviewKind("poster");setPreview("");if(previewUrl.current){URL.revokeObjectURL(previewUrl.current);previewUrl.current="";}}
 function change<K extends keyof typeof initial>(key:K,value:typeof initial[K]){invalidate();setDraft(d=>({...d,[key]:value}));}
 async function select(id:string){
  const current=++runId.current;const r=list.find(x=>x.id===id);
  setSelected(id);setPhotos([]);setPartner(undefined);setError("");setNotice("");invalidate();
  if(!r){setDraft(initial);return;}
  const amenities=Array.isArray(r.amenities)?r.amenities.filter(a=>typeof a==="string").slice(0,6):[];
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
  if(failures)setNotice(failures+" listing photo(s) could not load. Upload the originals before approval.");
 }
 async function upload(files:FileList|null,kind:"photos"|"partner"){
  if(!files?.length)return;
  const current=++runId.current;setPhotoPending(true);setError("");invalidate();
  try{
   const decoded=await Promise.all(Array.from(files).slice(0,24).map(readLocalImage));
   if(current!==runId.current)return;
   if(kind==="partner")setPartner(decoded[0]);else setPhotos(decoded);
  }catch(e){if(current===runId.current)setError(e instanceof Error?e.message:"Image upload failed");}
  finally{if(current===runId.current)setPhotoPending(false);}
 }
 function data():PackData{
  if(!row||!logo)throw new Error("Select a residence and load the official ResKonnect logo.");
  return {name:row.name,...draft,logo,partner,photos};
 }
 function move(i:number){invalidate();setPhotos(old=>[old[i],...old.filter((_,index)=>index!==i)]);}
 async function showPreview(kind:"poster"|"showcase"="poster",index=0){
  setError("");setBusy(true);
  try{
   const d=data();setApproved(false);setActualSize(false);
   if(kind==="poster"){
    invalidate();const files:Partial<Record<PackFormat,Blob>>={},urls:Partial<Record<PackFormat,string>>={};
    for(const key of Object.keys(FORMATS) as PackFormat[]){const canvas=renderPoster(d,key);files[key]=await exportPng(canvas);canvas.width=1;canvas.height=1;}
    for(const key of Object.keys(FORMATS) as PackFormat[]){const url=URL.createObjectURL(files[key]!);urls[key]=url;posterUrls.current.push(url);}
    posterFiles.current=files;setPosterPreviews(urls);setPreviewKind("poster");setPreview(urls[format]!);return;
   }
   const blob=await exportPng(renderShowcase(d,d.photos[index],format));const url=URL.createObjectURL(blob);setPreviewKind(kind);
   if(previewUrl.current)URL.revokeObjectURL(previewUrl.current);
   previewUrl.current=url;setPreview(url);setApproved(false);
  }catch(e){setError(e instanceof Error?e.message:"Preview failed");}
  finally{setBusy(false);}
 }
 async function downloadPack(){
  if(!approved||!preview)return;
  setBusy(true);setError("");setProgress("Rendering all poster formats…");
  try{
   const d=data();const entries:{name:string;blob:Blob}[]=[];let bytes=0;
   const add=(name:string,blob:Blob)=>{bytes+=blob.size;if(bytes>180*1024*1024)throw new Error("Pack exceeds 180 MB. Export fewer photos or individual images.");entries.push({name,blob});};
   for(const key of Object.keys(FORMATS) as PackFormat[]){const blob=posterFiles.current[key];if(!blob)throw new Error("Generate and approve all three poster previews first.");add("posters/"+key+".png",blob);}
   for(let i=0;i<d.photos.length;i++){setProgress("Rendering photo "+(i+1)+" of "+d.photos.length);for(const key of ["original","instagram","tiktok"] as const){const c=renderShowcase(d,d.photos[i],key);add("showcase/"+key+"/photo-"+String(i+1).padStart(2,"0")+".png",await exportPng(c));c.width=1;c.height=1;}}
   add("manifest.json",new Blob([JSON.stringify({template:TEMPLATE_VERSION,residenceId:row?.id,name:d.name,area:d.area,campus:d.campus,amenities:d.amenities,rooms:d.rooms,reservationsOpen:d.reservationsOpen,formats:FORMATS,sourcePhotoSizes:d.photos.map(p=>[p.naturalWidth,p.naturalHeight])},null,2)],{type:"application/json"}));
   const blob=await packZip(entries);const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=clean(d.name)+"-marketing-pack.zip";a.click();window.setTimeout(()=>URL.revokeObjectURL(url),3000);
  }catch(e){setError(e instanceof Error?e.message:"Pack export failed");}finally{setBusy(false);setProgress("");}
 }
 async function download(kind:"poster"|"showcase",index=0,showcaseFormat:"original"|PackFormat="original"){
  if(!approved||!preview)return;
  setError("");setBusy(true);
  try{
   const d=data();const blob=kind==="poster"?posterFiles.current[format]:await exportPng(renderShowcase(d,d.photos[index],showcaseFormat));if(!blob)throw new Error("Generate the poster preview first.");const url=URL.createObjectURL(blob);
   const a=document.createElement("a");a.href=url;a.download=clean(d.name)+"-"+(kind==="poster"?"poster-"+format:"showcase-"+(index+1)+"-"+showcaseFormat)+".png";a.click();window.setTimeout(()=>URL.revokeObjectURL(url),3000);
  }catch(e){setError(e instanceof Error?e.message:"Export failed");}
  finally{setBusy(false);}
 }
 return <section className="space-y-4 rounded-xl border p-4">
  <div><h2 className="text-xl font-black">Residence Marketing Studio</h2><p className="text-sm text-muted-foreground">Locked {TEMPLATE_VERSION} · Original photographs · Official logo · No generative artwork</p></div>
  <fieldset disabled={busy||photoPending} className="space-y-4 disabled:opacity-70">
   <label className="block space-y-1"><span className="text-sm font-semibold">Residence</span><select className={field} value={selected} onChange={e=>void select(e.target.value)}><option value="">Select published residence</option>{list.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label>
   {row&&<>
    <div className="grid gap-3 sm:grid-cols-2">
     <label className="space-y-1 text-sm">Public suburb / city<input className={field} value={draft.area} onChange={e=>change("area",e.target.value)}/></label>
     <label className="space-y-1 text-sm">Confirmed campus(es)<input className={field} value={draft.campus} onChange={e=>change("campus",e.target.value)}/></label>
     <label className="space-y-1 text-sm">Residence accent<input className={field} type="color" value={draft.accent} onChange={e=>change("accent",e.target.value)}/></label>
     <label className="space-y-1 text-sm">Verified amenities (one per line, max six)<textarea className={field} rows={4} value={draft.amenities.join("\n")} onChange={e=>change("amenities",e.target.value.split("\n"))}/></label>
    </div>
    <p className="text-xs text-muted-foreground">Room categories, reservation status and funding are read from the listing; no vacancy or accreditation guarantee is added.</p>
    <p className="text-sm">{draft.rooms||"No verified room categories"} · {draft.funding||"Funding not recorded"} · {draft.reservationsOpen?"2027 reservations open":"View listing"}</p>
    <div className="grid gap-3 sm:grid-cols-2">
     <label className="space-y-1 text-sm">Replace with original residence photos<input type="file" className={field} accept="image/png,image/jpeg,image/webp" multiple onChange={e=>void upload(e.target.files,"photos")}/></label>
     <label className="space-y-1 text-sm">Optional official residence logo<input type="file" className={field} accept="image/png,image/jpeg,image/webp" onChange={e=>void upload(e.target.files,"partner")}/></label>
    </div>
    {partner&&<div className="flex items-center gap-3"><img src={partner.src} alt="Residence logo" className="max-h-20 max-w-32 object-contain"/><Button variant="outline" size="sm" onClick={()=>{invalidate();setPartner(undefined);}}>Use residence name instead</Button></div>}
    <p className="text-sm font-semibold">Photo order · Select a photograph to make it the main visual</p>
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">{photos.map((p,i)=><button type="button" key={i} onClick={()=>move(i)} className="overflow-hidden rounded-md border text-xs"><img src={p.src} alt={"Photo "+(i+1)} className="aspect-square w-full object-cover"/><span>{i===0?"Main photo":"Photo "+(i+1)} · {p.naturalWidth}×{p.naturalHeight}</span></button>)}</div>
    <label className="block space-y-1 text-sm">Export format<select className={field} value={format} onChange={e=>{const next=e.target.value as PackFormat;setFormat(next);setActualSize(false);setApproved(false);if(posterPreviews[next]){setPreviewKind("poster");setPreview(posterPreviews[next]!);}else setPreview("");}}>{Object.entries(FORMATS).map(([k,v])=><option key={k} value={k}>{v.label} — {v.width}×{v.height}</option>)}</select></label>
    <Button onClick={()=>void showPreview()} disabled={!logo||photos.length<3}>Generate all three exact poster previews</Button>
    {photos.length>0&&<div className="flex flex-wrap gap-2">{photos.map((_,i)=><Button key={i} size="sm" variant="outline" onClick={()=>void showPreview("showcase",i)}>Preview showcase {i+1}</Button>)}</div>}
    <p className="text-xs text-muted-foreground">Exports retain original photo detail; enlarging a low-resolution photo does not create native 4K detail. Social showcase exports preserve the full frame with navy margins where needed.</p>
   </>}
  </fieldset>
  {photoPending&&<p role="status">Loading original images…</p>}{progress&&<p role="status">{progress}</p>}
  {notice&&<p className="text-sm text-amber-700">{notice}</p>}
  {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
  {preview&&<div className="space-y-3 min-w-0">
    {Object.keys(posterPreviews).length===3&&<div className="grid grid-cols-1 gap-3 sm:grid-cols-3">{(Object.keys(FORMATS) as PackFormat[]).map(key=><button key={key} type="button" disabled={busy} onClick={()=>{setFormat(key);setPreviewKind("poster");setPreview(posterPreviews[key]!);setActualSize(false);setApproved(false);}} className="min-w-0 rounded-lg border p-2 text-left"><div className="flex h-[230px] items-end justify-center bg-muted/40 p-2"><img src={posterPreviews[key]} alt={FORMATS[key].label+" rendered export"} width={FORMATS[key].width} height={FORMATS[key].height} className="block h-auto w-auto max-h-full max-w-full object-contain" /></div><p className="mt-2 text-sm font-semibold">{FORMATS[key].label}</p><p className="text-xs text-muted-foreground">{FORMATS[key].width} × {FORMATS[key].height}</p></button>)}</div>}
    <div className="flex flex-wrap items-center gap-2"><Button variant="outline" size="sm" onClick={()=>setActualSize(v=>!v)}>{actualSize?"Fit to screen":"Inspect at 100% (actual pixels)"}</Button><span className="text-xs text-muted-foreground">{FORMATS[format].width} × {FORMATS[format].height} px · Exact rendered PNG</span></div>
    <div className="max-w-full overflow-auto rounded-lg border bg-muted/40 p-3" style={{maxHeight:actualSize?720:undefined}}><img alt={previewKind==="poster"?"Poster export preview":"Showcase export preview"} src={preview} width={FORMATS[format].width} height={FORMATS[format].height} style={actualSize?{width:FORMATS[format].width,height:FORMATS[format].height,maxWidth:"none",maxHeight:"none"}:{width:"auto",height:"auto",maxWidth:"100%",maxHeight:680,margin:"0 auto"}} className="block object-contain"/></div>
    <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={approved} disabled={busy||Object.keys(posterPreviews).length!==3} onChange={e=>setApproved(e.target.checked)}/>I reviewed all three poster previews and the showcase design, and verified logos, photos, area, campus and amenities. Approve this pack for export.</label>
    <div className="flex flex-wrap gap-2"><Button disabled={!approved||busy} onClick={()=>void downloadPack()}>Download complete marketing ZIP</Button><Button variant="outline" disabled={!approved||busy} onClick={()=>void download("poster")}>Download poster PNG</Button></div>
    <div className="space-y-2"><h3 className="font-semibold">Individual showcase exports</h3>{photos.map((_,i)=><div key={i} className="flex flex-wrap items-center gap-2"><span className="text-sm">Photo {i+1}</span><Button size="sm" variant="outline" disabled={!approved||busy} onClick={()=>void download("showcase",i)}>Original</Button><Button size="sm" variant="outline" disabled={!approved||busy} onClick={()=>void download("showcase",i,format)}>{FORMATS[format].label}</Button></div>)}</div>
  </div>}
 </section>;
}
