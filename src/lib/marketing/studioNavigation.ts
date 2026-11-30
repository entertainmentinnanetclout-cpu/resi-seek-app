/** Single canonical marketing pack workspace; no public routes or permissions changed. */
export const MARKETING_STUDIO_PATH="/admin/corporate-affairs?tab=residence-packs";
export const MARKETING_FORMATS=["square","instagram","tiktok","a4"] as const;
export type MarketingFormat=typeof MARKETING_FORMATS[number];
export function marketingStudioUrl(residence?:string,format?:MarketingFormat){
 const p=new URLSearchParams({tab:"residence-packs"});
 if(residence)p.set("residence",residence);
 if(format)p.set("format",format);
 return "/admin/corporate-affairs?"+p.toString();
}
export function corporateAffairsSection(p:URLSearchParams){
 const section=p.get("section");
 if(p.get("tab"))return "public-content";
 return section&&["social","public-content","reputation","pr","luna","occupancy-handoffs"].includes(section)?section:"social";
}
export function canOpenMarketingStudio(isGodMode:boolean,departments:readonly string[]){
 return isGodMode||departments.includes("marketing_corporate_affairs");
}
