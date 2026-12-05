export const SEMINAR_TITLE="1st Year End Youth Entrepreneurship & Innovation Seminar";
export const SEMINAR_PATH="/opportunities#youth-seminar";
export const SEMINAR_START="2026-12-10T18:15:00+02:00";
export const SEMINAR_END="2026-12-10T19:45:00+02:00";
export const PARTICIPATION=["Attend and learn","Share a business or project idea","Offer to speak","Collaborate or mentor"] as const;
export const TOPICS=["AI and automation","Cybersecurity and privacy","Websites and business systems","Entrepreneurship","Digital marketing","African digital infrastructure","2027 innovation network","Other"] as const;

export const teamsJoinUrl=(value:string):string|null=>{
 try{const u=new URL(value.trim());return u.protocol==="https:"&&!u.username&&!u.password&&["teams.microsoft.com","teams.live.com"].includes(u.hostname)&&/^\/(l\/meetup-join\/|meet\/)/.test(u.pathname)?u.href:null;}catch{return null;}
};
export function downloadSeminarFile(name:string,content:string,type:string){
 const url=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export function downloadSeminarCalendar(){
 downloadSeminarFile("ResKonnect-Youth-Seminar.ics",["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//ResKonnect//Youth Seminar//EN","BEGIN:VEVENT","UID:reskonnect-youth-seminar-2026@reskonnect.org","DTSTAMP:20261205T000000Z","DTSTART:20261210T161500Z","DTEND:20261210T174500Z","SUMMARY:Youth Entrepreneurship and Innovation Seminar","LOCATION:Microsoft Teams (joining link sent by organisers)","URL:https://www.reskonnect.org/opportunities#youth-seminar","END:VEVENT","END:VCALENDAR",""].join("\r\n"),"text/calendar;charset=utf-8");
}
export const csvCell=(value:unknown)=>{let v=String(value??"");if(/^[\s\u0000-\u001f]*[=+\-@]/.test(v)||/^[\t\r\n]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"';};
