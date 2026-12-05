import {useEffect,useState,useRef} from "react";
import {useAuth} from "@/contexts/AuthContext";
import {Link} from "react-router-dom";
import {supabase} from "@/integrations/supabase/client";
import {Button} from "@/components/ui/button";
import {Textarea} from "@/components/ui/textarea";
import {TOPICS,SEMINAR_END} from "@/features/opportunities/youthSeminar";
export default function SeminarFeedback(){
 const {user}=useAuth();const [rating,setRating]=useState(5),[topic,setTopic]=useState<string>(TOPICS[0]),[feedback,setFeedback]=useState(""),[done,setDone]=useState(false),[error,setError]=useState(""),[busy,setBusy]=useState(false);const lock=useRef(false);
 useEffect(()=>{setDone(false);setFeedback("");if(user&&!user.is_anonymous&&Date.now()>=Date.parse(SEMINAR_END)){let live=true;(supabase as any).from("seminar_feedback").select("user_id").eq("user_id",user.id).maybeSingle().then(({data}:any)=>{if(live)setDone(Boolean(data));});return()=>{live=false;};}},[user?.id]);
 if(Date.now()<Date.parse(SEMINAR_END))return null;
 const submit=async(e:React.FormEvent)=>{e.preventDefault();if(!user||user.is_anonymous||lock.current)return;lock.current=true;setBusy(true);setError("");try{const {error}=await(supabase as any).from("seminar_feedback").insert({user_id:user.id,rating,useful_topic:topic,feedback:feedback.trim()});if(error&&error.code!=="23505")throw error;setDone(true);}catch{setError("Feedback could not be saved.");}finally{lock.current=false;setBusy(false);}};
 return <section className="mb-10 space-y-3 rounded-xl border bg-card p-5"><h2 className="font-bold text-xl">Seminar feedback</h2>{!user||user.is_anonymous?<p>Attended the event? <Link to="/auth" className="underline">Sign in</Link> to share your feedback.</p>:done?<p role="status">Thank you for sharing your feedback.</p>:<form onSubmit={submit} className="space-y-3"><label className="block text-sm">How useful was the seminar?<select className="block rounded border bg-background p-2" value={rating} onChange={e=>setRating(Number(e.target.value))}>{[5,4,3,2,1].map(n=><option key={n} value={n}>{n}/5</option>)}</select></label><label className="block text-sm">Most useful topic<select className="block rounded border bg-background p-2" value={topic} onChange={e=>setTopic(e.target.value)}>{TOPICS.map(t=><option key={t}>{t}</option>)}</select></label><Textarea aria-label="Feedback" maxLength={1500} value={feedback} onChange={e=>setFeedback(e.target.value)} placeholder="What should we improve or cover next?"/>{error&&<p role="alert">{error}</p>}<Button type="submit" disabled={busy}>Submit feedback</Button></form>}</section>;
}
