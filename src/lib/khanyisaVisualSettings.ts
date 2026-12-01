import type {VisualPageSection} from "@/hooks/useVisualPageSections";
export const KHANYISA_SLOTS = [
 ["city-gems","City Gems",55,false,true,"City Gems","Explore accommodation in cities and areas with published ResKonnect listings."],
 ["khanyisa","Khanyisa AI · inline conversation",81,false,true,"Find your next spot.","Tell me your campus, budget or room preferences. I'll search more published accommodation, even beyond the listings above."],
 ["khanyisa-composer","Khanyisa · message composer",82,true,true,"Ask Khanyisa AI for accommodation…","Accommodation search"],
 ["khanyisa-prompts","Khanyisa · suggestion chips (one per line)",83,false,true,"Try a search","Single rooms under R3,500\nNSFAS rooms near TUT Pretoria West\nFirst-year accommodation near TUT Soshanguve South\nRooms with Wi-Fi and laundry"],
 ["khanyisa-travel","Khanyisa · campus travel tool",84,false,true,"Campus for travel estimates","Check driving, walking and cycling routes using Geoapify."],
 ["khanyisa-map","Khanyisa · map and 3D tool",85,false,true,"Map & 3D explorer","Explore published accommodation on the map."],
 ["khanyisa-actions","Khanyisa · copy results",86,false,true,"Copy results",""],
 ["khanyisa-thinking","Khanyisa · loading and empty results",87,true,true,"Searching accommodation…","I couldn't find a published listing matching all those criteria. Try changing the budget, campus or room preferences."],
] as const;
export const KHANYISA_DEFAULTS:VisualPageSection[]=KHANYISA_SLOTS.map(([section_key,title,position,required,editable_copy,headline,subtitle])=>({page_key:"findmyres",section_key,title,position,required,editable_copy,headline,subtitle,visible:true}));
export function withKhanyisaSlots(rows:VisualPageSection[],page:string){
 if(page!=="findmyres")return rows;
 const keys=new Set(rows.map(r=>r.section_key));
 return [...rows,...KHANYISA_DEFAULTS.filter(r=>!keys.has(r.section_key))].sort((a,b)=>a.position-b.position);
}
export function khanyisaSettings(slots:Record<string,VisualPageSection>={}){
 const get=(key:string)=>slots[key]??KHANYISA_DEFAULTS.find(r=>r.section_key===key)!;
 const text=(key:string,field:"headline"|"subtitle")=>get(key)[field]?.trim()||KHANYISA_DEFAULTS.find(r=>r.section_key===key)![field];
 return {enabled:get("khanyisa").visible,heading:text("khanyisa","headline"),description:text("khanyisa","subtitle"),placeholder:text("khanyisa-composer","headline"),composerLabel:text("khanyisa-composer","subtitle"),promptHeading:text("khanyisa-prompts","headline"),prompts:get("khanyisa-prompts").visible?text("khanyisa-prompts","subtitle").split("\n").map(x=>x.trim().slice(0,100)).filter(Boolean).slice(0,6):[],travel:get("khanyisa-travel").visible,travelLabel:text("khanyisa-travel","headline"),travelDescription:text("khanyisa-travel","subtitle"),map:get("khanyisa-map").visible,mapLabel:text("khanyisa-map","headline"),mapDescription:text("khanyisa-map","subtitle"),copy:get("khanyisa-actions").visible,copyLabel:text("khanyisa-actions","headline"),copyDescription:text("khanyisa-actions","subtitle"),thinking:text("khanyisa-thinking","headline"),empty:text("khanyisa-thinking","subtitle")};
}
