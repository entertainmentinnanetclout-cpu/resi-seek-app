// Provider durations are authoritative. Distance/speed fallback is informational only.
export type TravelMode="drive"|"walk"|"bike";
export type LiveRoute={drive_m:number|null;walk_m:number|null;bike_m:number|null;drive_s:number|null;walk_s:number|null;bike_s:number|null};
export const positive=(v:unknown):number|null=>typeof v==="number"&&Number.isFinite(v)&&v>0?v:null;
const speeds={drive:30,walk:5,bike:15};
export function travelEvidence(row:LiveRoute|undefined,mode:TravelMode){
 const meters=positive(row?.[`${mode}_m`]);
 const seconds=meters===null?null:positive(row?.[`${mode}_s`]);
 return {meters,seconds,minutes:seconds!==null?Math.ceil(seconds/60):meters!==null?Math.ceil(meters/(speeds[mode]*1000/60)):null,estimated:meters!==null&&seconds===null};
}
export function compareTravel(a:LiveRoute|undefined,b:LiveRoute|undefined,mode:TravelMode){
 const x=travelEvidence(a,mode),y=travelEvidence(b,mode);
 const tier=(r:ReturnType<typeof travelEvidence>)=>r.seconds!==null?0:r.meters!==null?1:2;
 return tier(x)-tier(y)||(x.seconds!==null&&y.seconds!==null?x.seconds-y.seconds:x.meters!==null&&y.meters!==null?x.meters-y.meters:0);
}
export function travelLimit(row:LiveRoute|undefined,mode:TravelMode,maxKm:number|null,maxMinutes:number|null):"match"|"outside"|"unknown"{
 const r=travelEvidence(row,mode);
 if(maxKm===null&&maxMinutes===null)return "match";
 if(maxKm!==null&&r.meters!==null&&r.meters>maxKm*1000)return "outside";
 if(maxMinutes!==null&&r.seconds!==null&&r.seconds>maxMinutes*60)return "outside";
 if(r.meters===null||(maxMinutes!==null&&r.seconds===null))return "unknown";
 return "match";
}
