import { supabase } from "@/integrations/supabase/client";
import { isNativeApp } from "@/lib/accountRouting";

export type RuntimeEventType =
  | "webview_renderer_recovered"
  | "js_error"
  | "promise_rejection"
  | "offline_boot"
  | "reconnected";

export function runtimePlatform() {
  if (isNativeApp()) return "android";
  const ua = typeof navigator === "undefined" ? "" : navigator.userAgent;
  if (/iPad|iPhone|iPod/i.test(ua)) return "ios";
  if (/Mac/i.test(ua)) return "macos";
  if (/Windows/i.test(ua)) return "windows";
  return "web";
}

const eventMapping:Record<RuntimeEventType,string> = {
 webview_renderer_recovered:"renderer_recovery",
 js_error:"js_error",
 promise_rejection:"unhandled_rejection",
 offline_boot:"offline",
 reconnected:"reconnected",
};
const allowedMetadata = new Set(["did_crash","renderer_priority","recent_count","android_manufacturer","android_model","android_sdk","webview_package","webview_version","error_name","component_stack_present"]);
function safeMetadata(metadata: Record<string, unknown>) {
  const filtered: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(metadata)) {
    if (!allowedMetadata.has(key)) continue;
    if (typeof value === "string" && /^[a-zA-Z0-9_. +()-]{1,100}$/.test(value)) filtered[key] = value;
    else if ((typeof value === "number" && Number.isFinite(value)) || typeof value === "boolean") filtered[key] = value;
  }
  return filtered;
}

export async function recordMobileRuntime(
  eventType: RuntimeEventType,
  stage: string,
  metadata: Record<string, unknown> = {},
) {
  try {
    // Browser inserts into mobile_runtime_events are intentionally revoked.
    // The protected RPC derives the actor from auth.uid() and applies an atomic budget.
    await (supabase as any).rpc("record_mobile_runtime_event",{
      p_event_type:eventMapping[eventType],
      p_platform:runtimePlatform(),
      p_release: isNativeApp() ? "1.1.8" : "web",
      p_version_code: isNativeApp() ? 11 : null,
      p_stage:stage.slice(0,80),
      p_message:null,
      p_metadata:safeMetadata(metadata),
    });
  } catch {
    // Diagnostics are best-effort and must never delay or destabilize the product.
  }
}