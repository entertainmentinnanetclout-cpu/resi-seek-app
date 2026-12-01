import type {TravelMode} from "./khanyisaTravel";
export const campuses=[
 ["tut-pretoria","TUT Pretoria West","pretoria west","pretoria main","main campus"],
 ["tut-arcadia","TUT Arcadia","arcadia"],["tut-arts","TUT Arts","arts campus","arts"],
 ["tut-ga-rankuwa","TUT Ga-Rankuwa","ga rankuwa","garankuwa"],
 ["tut-sosh-north","TUT Soshanguve North","soshanguve north","sosh north"],
 ["tut-sosh-south","TUT Soshanguve South","soshanguve south","sosh south"],
 ["tut-emalahleni","TUT eMalahleni","emalahleni","witbank"],
 ["tut-mbombela","TUT Mbombela","mbombela","nelspruit"],["tut-polokwane","TUT Polokwane","polokwane"],
 ["tnc-pretoria","TNC Pretoria / Arcadia","pretoria","arcadia"],
 ["tnc-mamelodi","TNC Mamelodi","mamelodi"],["tnc-rosslyn","TNC Rosslyn","rosslyn"],
 ["tnc-sosh-north","TNC Soshanguve North","soshanguve north","sosh north"],
 ["tnc-sosh-south","TNC Soshanguve South","soshanguve south","sosh south"],
 ["tnc-temba","TNC Temba","temba","hammanskraal"],
 ["tsc-pretoria-west","TSC Pretoria West","pretoria west"],["tsc-atteridgeville","TSC Atteridgeville","atteridgeville"],
 ["tsc-centurion","TSC Centurion","centurion"],["tsc-odi","TSC Odi","odi","mabopane"]
] as const;
export function travelIntent(raw:string,selected:string){
 const normalized=raw.toLowerCase().replace(/-/g," ").replace(/\s+/g," ");
 const institution=/\b(tnc|tshwane north)\b/.test(normalized)?"tnc":/\b(tsc|tshwane south)\b/.test(normalized)?"tsc":/\b(tut|tshwane university of technology)\b/.test(normalized)?"tut":"";
 // An unqualified place remains a location search, not an inferred institution.
 const auto=institution?campuses.filter(c=>c[0].startsWith(institution+"-")).flatMap(c=>c.slice(2).map(a=>({key:c[0],alias:a}))).sort((a,b)=>b.alias.length-a.alias.length).find(a=>normalized.includes(a.alias)):undefined;
 const key=auto?.key||selected||"";
 const campus=campuses.find(c=>c[0]===key);
 const mode:TravelMode=/\b(cycling|bicycle|bike|e scooter)\b/.test(normalized)?"bike":/\b(shuttle|taxi|drive|driving|car|transport|e hailing)\b/.test(normalized)?"drive":"walk";
 const km=normalized.match(/\b(?:within|under|below|up to|less than|max(?:imum)?)\s*(\d+(?:\.\d+)?)\s*(?:km|kilometres?|kilometers?)\b/);
 const mins=normalized.match(/\b(?:within|under|below|up to|less than|max(?:imum)?)\s*(\d+)\s*(?:min(?:ute)?s?)\b/);
 let rest=raw.replace(/\b(?:within|under|below|up to|less than|max(?:imum)?)\s*\d+(?:\.\d+)?\s*(?:km|kilometres?|kilometers?|min(?:ute)?s?)\b/gi," ");
 if(campus){
  for(const a of [...campus.slice(2)].sort((a,b)=>b.length-a.length))rest=rest.replace(new RegExp("\\b"+a.replace(/ /g,"[ -]+")+"\\b","gi")," ");
  rest=rest.replace(/\b(tut|tnc|tsc|tshwane university of technology|tshwane north(?: tvet college)?|tshwane south(?: tvet college)?)\b/gi," ");
 }
 rest=rest.replace(/\b(?:by|via)\s+(?:walking|walk|driving|drive|cycling|bicycle|bike|e[- ]scooter|shuttle|car|taxi|transport)\b/gi," ");
 rest=rest.replace(/\b(?:walking|walk|driving|drive|cycling|bicycle|bike|e[- ]scooter|minutes?|mins?|kilometres?|kilometers?|closest|nearest|proximity)\b/gi," ");
 // A transport mode is not automatically a requirement for landlord-provided transport.
 if(/\b(?:by|via)\s+(?:shuttle|car|taxi|transport)\b/i.test(rest))rest=rest.replace(/\b(?:by|via)\s+(?:shuttle|car|taxi|transport)\b/gi," ");
 return {key,label:campus?.[1]||"",mode,maxKm:km?Number(km[1]):null,maxMinutes:mins?Number(mins[1]):null,rest};
}


export type Intent={terms:string[];max:number|null;min:number|null;funding:string|null;room:string|null;amenities:string[];first:boolean;distance:boolean;bursary:boolean};
export function interpretKhanyisa(raw:string):Intent{
 let s=raw.toLowerCase().normalize("NFKC").replace(/[\u2010-\u2015]/g,"-").replace(/\bwi[\s-]?fi\b/g,"wifi").replace(/\bfirst[\s-]?year\b|\b1st year\b/g,"firstyear").replace(/\bsecond[\s-]?year\b|\b2nd year\b|\bthird[\s-]?year\b|\b3rd year\b/g,"lateryear");
 const first=/\bfirstyear\b/.test(s),distance=/\b(near|nearby|close|closer|walking distance|within|km|kilometres?)\b/.test(s);
 const funding=/\bnsfas\b/.test(s)?"nsfas":/\b(private|self funded|self funding|cash paying)\b/.test(s)?"private":null;
 const bursary=/\b(bursary|scholarship)\b/.test(s);
 const room=/\b(single|private room)\b/.test(s)?"single":/\b(shared|sharing|double|twin)\b/.test(s)?"sharing":/\b(bachelor|studio)\b/.test(s)?s.match(/\b(bachelor|studio)\b/)![0]:null;
 const amenities:string[]=[];
 for(const [pattern,key] of [[/\bwifi\b/,"wifi"],[/\b(transport|shuttle)\b/,"transport"],[/\b(laundry|washing machine)\b/,"laundry"],[/\b(parking|car park)\b/,"parking"],[/\b(furnished|furniture)\b/,"furnished"],[/\b(security|cctv|cameras)\b/,"security"],[/\b(wheelchair|accessible|disability|disabled|disabilities|wheelchair accessible)\b/,"accessible"]] as const){if(pattern.test(s))amenities.push(key);s=s.replace(pattern," ");}
 s=s.replace(/\b(?:(?:within|under|below|less than|up to|over|above|at least)\s+)?\d+(?:\.\d+)?\s*(?:km|kilometres?|kilometers?)\b/g," ");
 const numeric=(v:string)=>Number(v.replace(/[, ]/g,""));
 const range=s.match(/(?:between\s+)?r?\s*(\d[\d,]*)\s*(?:to|and|-)\s*r?\s*(\d[\d,]*)/);
 const upper=s.match(/(?:under|below|up to|less than|max(?:imum)?|budget(?: of)?|not more than)\s*r?\s*(\d[\d,]*)/);
 const lower=s.match(/(?:over|above|at least|min(?:imum)?)\s*r?\s*(\d[\d,]*)/);
 const rand=s.match(/\br\s*(\d[\d,]*)/);
 const max=range?numeric(range[2]):upper?numeric(upper[1]):rand?numeric(rand[1]):null;
 const min=range?numeric(range[1]):lower?numeric(lower[1]):null;
 s=s.replace(/(?:between\s+)?r?\s*\d[\d,]*\s*(?:to|and|-)\s*r?\s*\d[\d,]*/g," ").replace(/\b(?:within|under|below|up to|less than|max(?:imum)?|budget(?: of)?|not more than|over|above|at least|min(?:imum)?)\s*r?\s*\d[\d,.]*(?:\s*km)?/g," ").replace(/\br\s*\d[\d,]*/g," ");
 s=s.replace(/\b(hello|hi|hey|thanks|thank|find|show|looking|look|search|need|want|give|help|please|can|could|would|like|me|my|i|am|im|a|an|the|some|any|all|only|also|instead|those|them|ones|more|results|options|prefer|what|about|how|by|via|for|in|at|on|of|to|with|and|or|is|are|that|has|have|near|nearby|close|closer|walking|distance|within|km|kilometres?|accommodation|accommodations|residence|residences|res|student|students|housing|room|rooms|bed|beds|place|places|live|firstyear|lateryear|nsfas|funded|funding|private|self|cash|paying|single|shared|sharing|double|twin|bachelor|studio|bursary|scholarship|monthly|month|per|campus|under|below|budget|accessible|wheelchair)\b/g," ");
 const terms=[...new Set(s.replace(/[^a-z0-9\s]/g," ").split(/\s+/).filter(t=>t.length>=2))].slice(0,12);
 return {terms,max,min,funding,room,amenities,first,distance,bursary};
}

export type ChatCriteria={intent:Intent;travel:ReturnType<typeof travelIntent>;priority:boolean};
export function chatCriteria(raw:string,selected:string,previous?:ChatCriteria):ChatCriteria{
 const follow=!!previous&&/^(?:and\b|also\b|only\b|what about\b|how about\b|under\b|within\b|instead\b|more\b|show me more\b|with\b|single rooms?\b|sharing rooms?\b|nsfas\b|private paying\b)/i.test(raw.trim());
 const travel=travelIntent(raw,selected||(follow?previous?.travel.key||"":""));
 const intent=interpretKhanyisa(travel.rest);
 if(follow&&previous){
  if(!intent.terms.length)intent.terms=previous.intent.terms;
  if(intent.max===null)intent.max=previous.intent.max;if(intent.min===null)intent.min=previous.intent.min;
  if(!intent.funding)intent.funding=previous.intent.funding;
  if(!intent.room)intent.room=previous.intent.room;
  intent.amenities=[...new Set([...previous.intent.amenities,...intent.amenities])];
  intent.first=intent.first||previous.intent.first;intent.bursary=intent.bursary||previous.intent.bursary;
  if(!/\b(walk|walking|drive|driving|car|shuttle|taxi|bike|bicycle|cycling|e[- ]scooter)\b/i.test(raw))travel.mode=previous.travel.mode;
  if(travel.maxKm===null)travel.maxKm=previous.travel.maxKm;
  if(travel.maxMinutes===null)travel.maxMinutes=previous.travel.maxMinutes;
 }
 return {intent,travel,priority:intent.first||intent.distance||/\b(closest|nearest|proximity|walking distance|minutes?)\b/i.test(raw)||intent.amenities.includes("accessible")||travel.maxKm!==null||travel.maxMinutes!==null||!!(follow&&previous?.priority)};
}
export function hasCriteria(c:ChatCriteria){const i=c.intent;return !!(c.travel.key||i.terms.length||i.max!==null||i.min!==null||i.funding||i.room||i.amenities.length);}
export function searchArgs(c:ChatCriteria){const i=c.intent,t=c.travel;return {p_terms:i.terms,p_max_price:i.max,p_min_price:i.min,p_funding:i.funding,p_room:i.room,p_amenities:i.amenities,p_campus:t.key||null,p_priority:c.priority,p_mode:t.mode,p_max_km:null,p_max_minutes:null};}
export type ChatResidence={id:string;slug:string|null;name:string;city:string|null;campus:string|null;price:number|null;price_verified:boolean;accepts_nsfas:boolean|null;room_type:string|null;room_types:string[]|null;photo_ready:boolean};
