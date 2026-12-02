import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {test} from "node:test";
import ts from "typescript";
import {inspectText} from "./release-artifact-security.mjs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const jwt=role=>"eyJhbGciOiJIUzI1NiJ9."+Buffer.from(JSON.stringify({role})).toString("base64url")+".synthetic_signature";
test("secret gate recognizes synthetic private keys but not public anon JWTs",()=>{
 assert.deepEqual(inspectText(jwt("anon")),[]);
 assert.ok(inspectText(jwt("service_role")).includes("service-role-jwt"));
 assert.ok(inspectText("sb_secret_"+"A".repeat(32)).includes("supabase-secret"));
 assert.ok(inspectText("ghp_"+"A".repeat(36)).includes("github-token"));
 assert.deepEqual(inspectText("-----BEGIN "+"PRIVATE KEY-----"),[]);
 assert.ok(inspectText("-----BEGIN "+"PRIVATE KEY-----\n"+"A".repeat(64)+"\n-----END "+"PRIVATE KEY-----").includes("private-key"));
 assert.deepEqual(inspectText("VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_example"),[]);
});
test("internal auth returns reject ambiguous and external URLs",async()=>{
 const js=ts.transpileModule(read("src/lib/security/safeLocalReturnPath.ts"),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
 const {safeLocalReturnPath}=await import("data:text/javascript;base64,"+Buffer.from(js).toString("base64"));
 for(const path of ["https://evil.example","//evil.example","/\\evil.example","/%2f%2fevil.example","/%252f%252fevil.example","/%5cevil.example","/\n/evil.example","/a/..//evil.example","/%00","/%zz","/"+("a".repeat(2048))])assert.equal(safeLocalReturnPath(path),null,path);
 for(const path of ["/dashboard","/findmyres?city=Pretoria%20West#results","/find-my-res/villa-ubuntu","/auth?returnTo=%2Fdashboard"])assert.equal(safeLocalReturnPath(path),path);
 for(const file of ["src/pages/Auth.tsx","src/pages/PasswordReset.tsx"])assert.match(read(file),/import \{safeLocalReturnPath\}/);
});
test("audit cannot accept incomplete or failed reports",()=>{
 const code=read("scripts/dependency-security-audit.mjs");
 assert.match(code,/result\.error \|\| result\.signal/);
 assert.match(code,/!report\.metadata\?\.vulnerabilities/);
 assert.match(code,/full\.result\.status !== 0/);
});
test("marketing consent and release artifacts have explicit protections",()=>{
 const pixel=read("src/lib/metaPixel.ts");
 assert.doesNotMatch(pixel,/"search_string"/);
 assert.match(pixel,/"consent", "revoke"/);
 assert.match(pixel,/getMarketingConsent\(\) !== "granted"/);
 assert.match(read("vite.config.ts"),/sourcemap: false/);
 assert.match(read("package.json"),/release-artifact-security\.mjs --dist/);
 assert.match(read(".github/workflows/dependency-security.yml"),/release-artifact-security\.mjs/);
});
