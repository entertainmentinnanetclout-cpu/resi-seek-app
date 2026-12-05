import { useEffect,useRef,useState } from "react";
import { useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { SEMINAR_TITLE,SEMINAR_START,PARTICIPATION,TOPICS,downloadSeminarCalendar } from "@/features/opportunities/youthSeminar";

export default function YouthSeminarRegistration(){
 const location=useLocation();const anchor=useRef<HTMLElement>(null);const lock=useRef(false);const requestId=useRef(crypto.randomUUID());
 const [expanded,setExpanded]=useState(false),[busy,setBusy]=useState(false),[receipt,setReceipt]=useState(""),[error,setError]=useState("");
 const [name,setName]=useState(""),[email,setEmail]=useState(""),[phone,setPhone]=useState(""),[participation,setParticipation]=useState<string>(PARTICIPATION[0]),[topic,setTopic]=useState<string>(TOPICS[0]),[idea,setIdea]=useState(""),[consent,setConsent]=useState(false),[network,setNetwork]=useState(false);
 const closed=Date.now()>=Date.parse(SEMINAR_START);
 useEffect(()=>{if(location.hash==="#youth-seminar"){setExpanded(true);const frame=requestAnimationFrame(()=>anchor.current?.scrollIntoView({block:"start"}));return()=>cancelAnimationFrame(frame);}},[location.key,location.hash]);
 async function submit(e:React.FormEvent<HTMLFormElement>){
  e.preventDefault();if(lock.current||receipt)return;setError("");
  if(Date.now()>=Date.parse(SEMINAR_START)){setError("Registration has closed.");return;}
  if(!consent||name.trim().length<2||!/^[^\s@<>;,]+@[^\s@<>;,]+\.[^\s@<>;,]+$/.test(email.trim())){setError("Enter a valid name and email and confirm contact permission.");return;}
  lock.current=true;setBusy(true);
  try{
   const {error:err}=await (supabase as any).from("seminar_registrations").insert({id:requestId.current,full_name:name.trim(),email:email.trim().toLowerCase(),phone:phone.trim()||null,participation,topic,idea:idea.trim()||null,contact_consent:true,network_opt_in:network});
   if(err&&err.code!=="23505")throw err;
   setReceipt(requestId.current.split("-")[0].toUpperCase());
  }catch{setError("We could not confirm receipt. Retry this submission rather than opening a new form.");}finally{lock.current=false;setBusy(false);}
 }
 return <section ref={anchor} id="youth-seminar" className="mb-10 scroll-mt-28 overflow-hidden rounded-2xl border bg-card text-left">
  <div className="bg-[#071326] p-6 text-white sm:p-8"><p className="text-sm font-semibold text-[#F5B32F]">RESKONNECT × START TO UP INNOVATIONS</p><h2 className="mt-2 max-w-3xl text-2xl font-black sm:text-3xl">{SEMINAR_TITLE}</h2><p className="mt-3 text-sm font-semibold">Thursday, 10 December 2026 · 18:15–19:45 SAST · Online via Microsoft Teams</p><p className="mt-3 max-w-3xl text-sm leading-6 text-slate-200">Learn to use AI, identify gaps in traditional business systems, build websites, protect digital infrastructure, market new ventures and connect with an African youth innovation network for 2027.</p><Button className="mt-5" variant="hero" disabled={closed} onClick={()=>setExpanded(v=>!v)} aria-expanded={expanded} aria-controls="seminar-registration-form">{closed?"Registration closed":expanded?"Hide registration form":"Register or submit an idea"}</Button></div>
  <div id="seminar-registration-form" hidden={!expanded||closed}>
   {receipt?<div role="status" className="p-6 sm:p-8"><h3 className="text-xl font-bold">Submission received</h3><p className="mt-2 text-sm">Reference: {receipt}. The organising team can review your registration and contact you by email. This is not a confirmed speaking slot or Teams invitation.</p><Button className="mt-4" variant="outline" onClick={downloadSeminarCalendar}>Add to calendar</Button><p className="mt-3 text-sm"><a className="underline" href="#innovation-network">Optional: create your innovation network profile</a></p></div>:<form onSubmit={submit} className="space-y-5 p-6 sm:p-8">
   <p className="text-sm text-muted-foreground">Open to students, young entrepreneurs, innovators and interested collaborators. If you are under 18, please ask a parent or guardian to register on your behalf using their contact details.</p>
   <div className="grid gap-4 sm:grid-cols-2">
    <label className="space-y-1 text-sm font-semibold">Full name <Input required minLength={2} maxLength={120} autoComplete="name" value={name} onChange={e=>setName(e.target.value)}/></label>
    <label className="space-y-1 text-sm font-semibold">Email address <Input required type="email" maxLength={254} autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)}/></label>
    <label className="space-y-1 text-sm font-semibold">Phone / WhatsApp (optional) <Input type="tel" maxLength={30} autoComplete="tel" value={phone} onChange={e=>setPhone(e.target.value)}/></label>
    <label className="space-y-1 text-sm font-semibold">How would you like to participate?<select className="block min-h-11 w-full rounded-md border bg-background px-3" value={participation} onChange={e=>setParticipation(e.target.value)}>{PARTICIPATION.map(x=><option key={x}>{x}</option>)}</select></label>
    <label className="space-y-1 text-sm font-semibold sm:col-span-2">Main area of interest<select className="block min-h-11 w-full rounded-md border bg-background px-3" value={topic} onChange={e=>setTopic(e.target.value)}>{TOPICS.map(x=><option key={x}>{x}</option>)}</select></label>
   </div>
   <label className="block space-y-1 text-sm font-semibold">Idea, question or contribution (optional)<Textarea rows={4} maxLength={1500} value={idea} onChange={e=>setIdea(e.target.value)} placeholder="What problem would you like to solve or what would you like to learn? Do not include confidential or sensitive information."/></label>
   <label className="flex items-start gap-3 text-sm"><input className="mt-1" required type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/>I consent to ResKonnect processing these details to administer the seminar and contact me about my submission.</label>
   <label className="flex items-start gap-3 text-sm"><input className="mt-1" type="checkbox" checked={network} onChange={e=>setNetwork(e.target.checked)}/>I would also like to receive information about the proposed 2027 innovation network (optional).</label>
   {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
   <Button disabled={busy} type="submit">{busy?"Submitting…":"Submit registration"}</Button>
   </form>}
  </div>
 </section>;
}
