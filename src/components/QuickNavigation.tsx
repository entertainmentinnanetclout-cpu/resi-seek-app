import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { CommandDialog, CommandInput, CommandList, CommandEmpty, CommandGroup, CommandItem, CommandShortcut } from "@/components/ui/command";
const destinations = [["Find accommodation","/find"],["TUT campus residences (ARLC)","/findmyres#tut-campus-residences"],["Applications","/applications"],["Bursaries","/bursaries"],["Career guidance with Tumelo","/career-education/tumelo"],["Living","/living"],["Opportunities","/opportunities"],["Home","/"]] as const;
export default function QuickNavigation(){
 const [open,setOpen]=useState(false);const navigate=useNavigate(),location=useLocation();
 const enabled=!/^\/(admin|auth|partner|recruit|residence\/|360-studio)(\/|$)/.test(location.pathname);
 useEffect(()=>{setOpen(false);},[location.pathname,location.hash]);
 useEffect(()=>{if(!enabled)return;const key=(e:KeyboardEvent)=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="k"){e.preventDefault();setOpen(v=>!v);}};const show=()=>setOpen(true);window.addEventListener("keydown",key);window.addEventListener("rk-open-command",show);return()=>{window.removeEventListener("keydown",key);window.removeEventListener("rk-open-command",show);};},[enabled]);
 if(!enabled||!open)return null;
 return <CommandDialog open={open} onOpenChange={setOpen}><CommandInput placeholder="Search pages and student resources…"/><CommandList><CommandEmpty>No matching destinations.</CommandEmpty><CommandGroup heading="Go to">{destinations.map(([name,path])=><CommandItem key={path} value={name} onSelect={()=>{setOpen(false);navigate(path);}}>{name}<CommandShortcut>↵</CommandShortcut></CommandItem>)}</CommandGroup></CommandList><p className="border-t px-3 py-2 text-xs text-muted-foreground">↑ ↓ Navigate · Enter Open · Esc Close</p></CommandDialog>;
}
