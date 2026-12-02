#!/usr/bin/env node
/**
 * Low-volume, external, read-only liveness checks for ResKonnect.
 * Scheduled by GitHub Actions, NOT by pg_cron, so a database outage
 * cannot stop the monitor from detecting that outage.
 *
 * This does NOT authenticate a user or verify Google OAuth completion.
 * No personal data or non-public tokens are ever logged.
 */
import { readFileSync } from "node:fs";

const PROJECT = "mefjzkhobkltlbmhusdh";
const ORIGIN = "https://www.reskonnect.org";
const SUPABASE = "https://" + PROJECT + ".supabase.co";

function readPublicKey() {
  if (process.env.RESKONNECT_SUPABASE_PUBLIC_KEY) return process.env.RESKONNECT_SUPABASE_PUBLIC_KEY;
  const source = readFileSync("src/integrations/supabase/client.ts", "utf8");
  // This is the existing public browser anon key, never a service-role key.
  const match = source.match(/export const EXTERNAL_SUPABASE_ANON_KEY\s*=\s*["']([^"']+)["']/);
  if (!match || !match[1]) throw new Error(
    "Public anon key not found. Set RESKONNECT_SUPABASE_PUBLIC_KEY in the workflow environment."
  );
  return match[1];
}

const publicKey = readPublicKey();
const checks = [
  { name:"Guest residence catalogue contains real listings without exact locations",url:SUPABASE+"/rest/v1/reskonnect_public_catalog_v?select=id,name,address,city,canonical_city,province,latitude,longitude,raw_address,canonical_address,google_maps_url&is_visible=eq.true&limit=1000",headers:{apikey:publicKey,Authorization:"Bearer "+publicKey,Accept:"application/json"},check:body=>{try{const rows=JSON.parse(body);return Array.isArray(rows)&&rows.length>0&&rows.every(r=>r.id&&r.name&&r.address===(r.canonical_city||r.city||r.province||"South Africa")&&[r.latitude,r.longitude,r.raw_address,r.canonical_address,r.google_maps_url].every(v=>v==null));}catch{return false;}} },
  { name:"Raw residence location API rejects guest reads",url:SUPABASE+"/rest/v1/residences?select=id,latitude,longitude&limit=1",headers:{apikey:publicKey,Authorization:"Bearer "+publicKey,Accept:"application/json"},check:body=>{try{return JSON.parse(body).length===0;}catch{return false;}} },
  { name: "Vercel production site and browser security headers", url: ORIGIN + "/", headers: { Accept: "text/html" }, check: (_body,response) => response.headers.get("strict-transport-security")?.includes("max-age=")&&response.headers.get("x-content-type-options")?.toLowerCase()==="nosniff"&&/sameorigin|deny/i.test(response.headers.get("x-frame-options")||"")&&/frame-ancestors/i.test(response.headers.get("content-security-policy")||"") },
  { name: "Supabase Auth process", url: SUPABASE + "/auth/v1/health", headers: { apikey: publicKey }, check: (body) => {
    try { return typeof JSON.parse(body).name === "string"; } catch { return false; }
  } },
  { name: "PostgREST database access", url: SUPABASE + "/rest/v1/reskonnect_city_coverage_v?select=city_key&limit=1",
    headers: { apikey: publicKey, Authorization: "Bearer " + publicKey, Accept: "application/json" },
    check: (body) => {
      try { return Array.isArray(JSON.parse(body)); } catch { return false; }
    } },
];

async function probe(check) {
  const started = performance.now();
  const signal = AbortSignal.timeout(10_000);
  const response = await fetch(check.url, {
    method: "GET", headers: check.headers, signal, cache: "no-store", redirect: "follow",
  });
  const text = await response.text();
  if (!response.ok || !check.check(text, response)) {
    throw new Error("HTTP " + response.status + " or unexpected health response");
  }
  return {status:response.status,latencyMs:Math.round(performance.now()-started)};
}

let failures = 0;
for (const check of checks) {
  let passed = false;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const result = await probe(check);
      console.log("PASS " + check.name + " (HTTP " + result.status + ", " + result.latencyMs + "ms)");
      passed = true;
      break;
    } catch (error) {
      if (attempt === 0) await new Promise(resolve => setTimeout(resolve, 1500+Math.floor(Math.random()*1000)));
      else console.error("FAIL " + check.name + ": " + (error instanceof Error ? error.message : "request error"));
    }
  }
  if (!passed) failures++;
}
if (failures) {
  console.error(failures + " infrastructure health check(s) failed. Check Supabase status, Auth and database logs.");
  process.exitCode = 1;
} else {
  console.log("All non-mutating infrastructure liveness checks passed. User login is NOT certified by these probes.");
}
