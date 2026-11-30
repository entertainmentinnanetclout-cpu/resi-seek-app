import {Link} from "react-router-dom";
import {Images,ChevronDown,Download,Printer,Smartphone,Square} from "lucide-react";
import {Button} from "@/components/ui/button";
import {DropdownMenu,DropdownMenuTrigger,DropdownMenuContent,DropdownMenuItem} from "@/components/ui/dropdown-menu";
import {useAuth} from "@/contexts/AuthContext";
import {canOpenMarketingStudio,marketingStudioUrl} from "@/lib/marketing/studioNavigation";

export default function ResidenceMarketingQuickTools({residenceId,name,published=true}:{residenceId:string;name:string;published?:boolean}){
 const {isGodMode,adminDepartments}=useAuth();
 if(!published||!canOpenMarketingStudio(isGodMode,adminDepartments))return null;
 return <DropdownMenu>
  <DropdownMenuTrigger asChild><Button type="button" variant="outline" size="sm" className="gap-1.5 whitespace-nowrap" aria-label={`Marketing exports for ${name}`}><Images className="h-4 w-4"/>Marketing exports<ChevronDown className="h-3 w-3"/></Button></DropdownMenuTrigger>
  <DropdownMenuContent align="end" className="w-56">
   <DropdownMenuItem asChild><Link to={marketingStudioUrl(residenceId)}><Download className="mr-2 h-4 w-4"/>Complete marketing ZIP</Link></DropdownMenuItem>
   <DropdownMenuItem asChild><Link to={marketingStudioUrl(residenceId,"square")}><Square className="mr-2 h-4 w-4"/>Square poster</Link></DropdownMenuItem>
   <DropdownMenuItem asChild><Link to={marketingStudioUrl(residenceId,"instagram")}><Images className="mr-2 h-4 w-4"/>Instagram poster & photos</Link></DropdownMenuItem>
   <DropdownMenuItem asChild><Link to={marketingStudioUrl(residenceId,"tiktok")}><Smartphone className="mr-2 h-4 w-4"/>TikTok / Status pack</Link></DropdownMenuItem>
   <DropdownMenuItem asChild><Link to={marketingStudioUrl(residenceId,"a4")}><Printer className="mr-2 h-4 w-4"/>A4 print exports</Link></DropdownMenuItem>
  </DropdownMenuContent>
 </DropdownMenu>;
}
