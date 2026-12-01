import {Navigate,useSearchParams} from "react-router-dom";
// Preserve existing bookmarks and external links; there is only one accommodation chat.
export default function ResidenceDirectory(){
 const [params]=useSearchParams();
 const q=params.get("query")?.slice(0,250)||"";
 const next=new URLSearchParams();if(q)next.set("ask",q);
 return <Navigate replace to={"/findmyres"+(next.size?"?"+next.toString():"")+"#khanyisa-chat"}/>;
}
