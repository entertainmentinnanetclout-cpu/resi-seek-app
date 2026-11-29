import {useAuth} from "@/contexts/AuthContext";
import {LockedResidenceMap} from "@/components/findmyres/ResidenceMapPreview";
import {Button} from "@/components/ui/button";
import { lazy, Suspense } from "react";
import { isNativeApp } from "@/lib/accountRouting";
import type { ResidenceFilters } from "@/hooks/useResidenceFilters";

const NativeMap = lazy(() => import("./NativeResMapExperience"));
const WebMap = lazy(() => import("./ResMapExperiencePremiumV4"));
type Props = { filters: ResidenceFilters; updateFilter: <K extends keyof ResidenceFilters>(key: K, value: ResidenceFilters[K]) => void; resetFilters: () => void; onClose: () => void };
/** Prevent the Web photorealistic map and Android WebView-safe map from sharing a mount. */
export default function ResMapPlatform(props: Props) {
  const {user,isLoading}=useAuth();
  if(isLoading||!user||user.is_anonymous)return <div className="fixed inset-0 z-[250] grid place-items-center bg-background p-4"><div className="w-full max-w-lg space-y-3"><Button variant="outline" onClick={props.onClose}>Back to accommodation</Button><LockedResidenceMap compact={false}/></div></div>;
  const Map = isNativeApp() ? NativeMap : WebMap;
  return <Suspense fallback={<div role="status" className="fixed inset-0 z-[250] grid place-items-center bg-background text-sm text-foreground">Opening ResMap…</div>}><Map {...props} /></Suspense>;
}
