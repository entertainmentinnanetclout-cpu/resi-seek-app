import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import ImageInput from "@/components/ImageInput";
import { defaultFeaturedGuide, normalizeFeaturedGuide, safePublicLink, safeYoutubeLink, type FeaturedGuide, type GuideLesson } from "@/features/tumelo/featuredGuide";

export default function AdminFeaturedGuide() {
 const [guide,setGuide] = useState<FeaturedGuide>(defaultFeaturedGuide);
 const [ready,setReady] = useState(false), [saving,setSaving] = useState(false);
 const [id,setId] = useState<string | null>(null);
 useEffect(() => { let active = true; (async () => {
   const {data,error} = await (supabase as any).from("partner_content").select("id,featured_guide").eq("slug","tumelo-career-education").maybeSingle();
   if (!active) return;
   if(error || !data) { toast.error("Could not load featured guide settings."); return; }
   setGuide(normalizeFeaturedGuide(data.featured_guide));setId(data.id);setReady(true);
 })(); return () => {active=false;}; },[]);
 const set = <K extends keyof FeaturedGuide,>(key:K,value:FeaturedGuide[K]) => setGuide(prev=>({...prev,[key]:value}));
 const save=async()=>{
  if(!id || !ready) return;
  if(!guide.title.trim() || !guide.summary.trim() || !guide.advice.trim()) return toast.error("Enter the guide title, summary and advice.");
  if(guide.youtubeUrl.trim() && !safeYoutubeLink(guide.youtubeUrl)) return toast.error("Enter a valid YouTube video or channel URL.");
  if([guide.videoSrc,guide.logoUrl,guide.bannerUrl,guide.websiteUrl].some(v=>!safePublicLink(v))) return toast.error("Enter valid HTTPS URLs or local asset paths.");
  if([...guide.lessons,...guide.nextSteps].some(v=>!v.title.trim() || !v.description.trim() || (v.to && !safePublicLink(v.to)?.startsWith("/")))) return toast.error("Add titles, descriptions and valid internal resource paths.");
  setSaving(true);
  try {
   const {data,error}=await (supabase as any).from("partner_content").update({featured_guide:normalizeFeaturedGuide(guide),updated_at:new Date().toISOString()}).eq("id",id).select("id").maybeSingle();
   if(error || !data) throw Error(error?.message || "Settings were not saved.");
   toast.success("Featured guide saved.");
  } catch(e) {toast.error(e instanceof Error?e.message:"Could not save guide.");} finally {setSaving(false);}
 };
 const fields = (key:"lessons"|"nextSteps",label:string) => <div className="space-y-3"><div className="flex items-center justify-between"><h4 className="font-bold">{label}</h4><Button variant="outline" size="sm" onClick={()=>set(key,[...guide[key],{title:"",description:"",to:"",action:""}])}>Add item</Button></div>{guide[key].map((item,i)=>{
   const change=(patch:Partial<GuideLesson>)=>set(key,guide[key].map((x,j)=>i===j?{...x,...patch}:x));
   return <div key={i} className="grid gap-2 rounded-lg border p-3 sm:grid-cols-2"><Input aria-label="Title" placeholder="Title" value={item.title} onChange={e=>change({title:e.target.value})}/><Input aria-label="Internal resource path" placeholder="/applications (optional)" value={item.to||""} onChange={e=>change({to:e.target.value})}/><Textarea aria-label="Description" placeholder="Description" value={item.description} onChange={e=>change({description:e.target.value})}/><div className="space-y-2"><Input aria-label="Link label" placeholder="Link label" value={item.action||""} onChange={e=>change({action:e.target.value})}/><Button variant="outline" size="sm" onClick={()=>set(key,guide[key].filter((_,j)=>i!==j))}>Remove</Button></div></div>;
 })}</div>;
 return <Card><CardHeader><CardTitle>Featured Tumelo video & resources</CardTitle><p className="text-sm text-muted-foreground">Manage the full video, original YouTube destination and featured lesson content independently of the existing media library.</p></CardHeader><CardContent className="space-y-4">
 {!ready ? <p className="text-sm text-muted-foreground">Loading featured guide settings…</p> : <>
 <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={guide.enabled} onChange={e=>set("enabled",e.target.checked)}/> Show featured guide</label>
 <div><Label>Video title</Label><Input value={guide.title} onChange={e=>set("title",e.target.value)}/></div>
 <div><Label>Original YouTube video or channel URL</Label><Input placeholder="https://www.youtube.com/watch?v=…" value={guide.youtubeUrl} onChange={e=>set("youtubeUrl",e.target.value)}/><p className="text-xs text-muted-foreground">Leave blank to use the clearly labeled YouTube search.</p></div>
 <div><Label>Full video MP4 URL or local path</Label><Input value={guide.videoSrc} onChange={e=>set("videoSrc",e.target.value)}/></div>
 <div className="grid gap-4 sm:grid-cols-2"><ImageInput label="Channel banner" value={guide.bannerUrl} onChange={v=>set("bannerUrl",v)} pathPrefix="tumelo-guide"/><ImageInput label="Page logo" value={guide.logoUrl} onChange={v=>set("logoUrl",v)} pathPrefix="tumelo-guide"/></div>
 <div><Label>Video summary</Label><Textarea rows={4} value={guide.summary} onChange={e=>set("summary",e.target.value)}/></div>
 {fields("lessons","Lesson topics")}
 <div className="space-y-2"><div className="flex items-center justify-between"><h4 className="font-bold">Degree comparison</h4><Button size="sm" variant="outline" onClick={()=>set("comparison",[...guide.comparison,["","",""]])}>Add row</Button></div>{guide.comparison.map((row,i)=><div key={i} className="grid gap-2 sm:grid-cols-4">{row.map((v,j)=><Input key={j} aria-label={["Feature","Academic","Professional"][j]} placeholder={["Feature","Academic","Professional"][j]} value={v} onChange={e=>set("comparison",guide.comparison.map((r,k)=>k===i?r.map((x,m)=>m===j?e.target.value:x):r))}/>)}<Button variant="outline" onClick={()=>set("comparison",guide.comparison.filter((_,j)=>j!==i))}>Remove</Button></div>)}</div>
 <div><Label>Practical advice</Label><Textarea rows={4} value={guide.advice} onChange={e=>set("advice",e.target.value)}/></div>
 <div><Label>Tumelo personal website</Label><Input value={guide.websiteUrl} onChange={e=>set("websiteUrl",e.target.value)}/></div>
 {fields("nextSteps","Student action links")}
 <Button disabled={saving} onClick={save}>{saving?"Saving…":"Save featured guide"}</Button>
 </>}
 </CardContent></Card>;
}
