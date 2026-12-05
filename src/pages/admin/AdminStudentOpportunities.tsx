import {useSearchParams} from "react-router-dom";
import AdminLayout from "@/components/admin/AdminLayout";
import SEO from "@/components/SEO";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { AdminApplicationHubContent } from "./AdminApplicationHub";
import { AdminWILContent } from "./AdminWIL";
import { AdminBursariesContent } from "./AdminBursaries";
import { AdminOnboardingHub } from "@/components/admin/onboarding/AdminOnboardingHubContent";
import { BriefcaseBusiness, GraduationCap, HandCoins, Inbox, LibraryBig, School, Sparkles } from "lucide-react";
import { AdminTvetHubContent } from "./AdminTvetHub";
import AdminStudentOpportunityAutomation from "@/components/admin/AdminStudentOpportunityAutomation";
import AdminDepartmentTaskQueue from "@/components/admin/AdminDepartmentTaskQueue";
import AdminOpportunityRegistry from "@/components/admin/AdminOpportunityRegistry";
import SeminarLaunchControls from "@/components/admin/SeminarLaunchControls";
import InnovationProgrammeAdmin from "@/components/admin/InnovationProgrammeAdmin";
import InnovationModeration from "@/components/admin/InnovationModeration";
import SeminarInbox from "@/components/admin/SeminarInbox";
import AdminServiceRequestQueue from "@/components/admin/AdminServiceRequestQueue";

export default function AdminStudentOpportunities(){
  const [params,setParams]=useSearchParams();const tabs=["applications","tvet","wil","bursaries","seminar","innovation","innovation-programme","registry","automation","enquiries"];const requested=params.get("tab")||"applications";const active=tabs.includes(requested)?requested:"applications";
  return <AdminLayout>
    <SEO noIndex title="Student Services & Opportunities | ResKonnect Admin" description="Applications, WIL, bursaries, funding and student service enquiries."/>
    <div className="space-y-6">
      <header>
        <div className="flex flex-wrap gap-2"><Badge>Student Services & Opportunities</Badge><Badge variant="outline">Applications · WIL · Funding · Enquiries</Badge></div>
        <h1 className="mt-3 text-3xl font-black tracking-tight">Student Services & Opportunities</h1>
        <p className="mt-1 max-w-4xl text-sm text-muted-foreground">One office for non-accommodation student journeys: institution applications, WIL placement operations, bursary/funding information and service enquiries requiring staff action.</p>
      </header>
      <Tabs value={active} onValueChange={value=>setParams(prev=>{const next=new URLSearchParams(prev);next.set("tab",value);return next;})}>
        <TabsList className="flex h-auto flex-wrap gap-1">
          <TabsTrigger value="applications" className="gap-2"><GraduationCap className="h-4 w-4"/>Application Services</TabsTrigger>
          <TabsTrigger value="tvet" className="gap-2"><School className="h-4 w-4"/>TVET Operations</TabsTrigger>
          <TabsTrigger value="wil" className="gap-2"><BriefcaseBusiness className="h-4 w-4"/>WIL & Placement</TabsTrigger>
          <TabsTrigger value="bursaries" className="gap-2"><HandCoins className="h-4 w-4"/>Bursaries & Funding</TabsTrigger>
          <TabsTrigger value="seminar" className="gap-2"><Inbox className="h-4 w-4"/>Youth Seminar</TabsTrigger>
          <TabsTrigger value="innovation">Innovation Network</TabsTrigger>
          <TabsTrigger value="innovation-programme">Build & Launch Programme</TabsTrigger>
          <TabsTrigger value="registry" className="gap-2"><LibraryBig className="h-4 w-4"/>Opportunity Registry</TabsTrigger>
          <TabsTrigger value="automation" className="gap-2"><Sparkles className="h-4 w-4"/>RG9 Automation</TabsTrigger>
          <TabsTrigger value="enquiries" className="gap-2"><Inbox className="h-4 w-4"/>Service Enquiries</TabsTrigger>
        </TabsList>
        <TabsContent value="applications"><AdminApplicationHubContent/></TabsContent>
        <TabsContent value="tvet"><AdminTvetHubContent/></TabsContent>
        <TabsContent value="wil"><AdminWILContent/></TabsContent>
        <TabsContent value="bursaries"><AdminBursariesContent/></TabsContent>
        <TabsContent value="seminar" className="space-y-4"><SeminarLaunchControls/><SeminarInbox /></TabsContent>
        <TabsContent value="innovation"><InnovationModeration/></TabsContent>
        <TabsContent value="innovation-programme"><InnovationProgrammeAdmin/></TabsContent>
        <TabsContent value="registry"><AdminOpportunityRegistry/></TabsContent>
        <TabsContent value="automation" className="space-y-4"><AdminStudentOpportunityAutomation/><AdminDepartmentTaskQueue departmentKey="student_opportunities" title="Student Services automation queue"/></TabsContent>
        <TabsContent value="enquiries" className="space-y-4">
          <AdminServiceRequestQueue title="Student Opportunity service requests"/>
          <div className="rounded-2xl border bg-muted/25 p-4"><p className="font-black">Student service intake</p><p className="mt-1 text-xs text-muted-foreground">Allocate and resolve cross-service requests including application support, parents/guardian guidance, WIL, private rentals and other student journeys.</p></div>
          <AdminOnboardingHub/>
        </TabsContent>
      </Tabs>
    </div>
  </AdminLayout>;
}
