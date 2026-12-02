import {readFileSync,readdirSync,lstatSync} from "node:fs";
import {resolve,relative,sep} from "node:path";
import {spawnSync} from "node:child_process";
import {fileURLToPath} from "node:url";
const root=resolve(fileURLToPath(new URL("..",import.meta.url)));
const rules=[
 ["private-key",/-----BEGIN (?:RSA |EC |OPENSSH |DSA |ENCRYPTED )?PRIVATE KEY-----(?:\s|\\[rn])*(?:[A-Za-z0-9+/=]{16,}(?:\s|\\[rn])*){2,}-----END (?:RSA |EC |OPENSSH |DSA |ENCRYPTED )?PRIVATE KEY-----/g],
 ["supabase-secret",/\bsb_secret_[A-Za-z0-9_-]{20,}\b/g],
 ["github-token",/\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,})\b/g],
 ["openai-key",/\bsk-(?:proj-|svcacct-)[A-Za-z0-9_-]{32,}\b/g],
 ["stripe-live-key",/\b(?:sk|rk)_live_[A-Za-z0-9]{20,}\b/g],
 ["aws-access-key",/\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/g],
 ["slack-token",/\bxox[baprs]-[A-Za-z0-9-]{20,}\b/g],
 ["google-oauth-secret",/\bGOCSPX-[A-Za-z0-9_-]{20,}\b/g],
];
export function inspectText(text){
 const matches=new Set();
 for(const [name,re] of rules){re.lastIndex=0;if(re.test(text))matches.add(name);}
 // Public Supabase anon JWTs are not secrets. Service-role JWTs must never ship.
 for(const m of text.matchAll(/\beyJ[A-Za-z0-9_-]+\.(eyJ[A-Za-z0-9_-]+)\.[A-Za-z0-9_-]+\b/g)){
  try{const payload=JSON.parse(Buffer.from(m[1],"base64url").toString("utf8"));if(payload.role==="service_role")matches.add("service-role-jwt");}catch{}
 }
 return [...matches];
}
const isText=(p)=>/\.(?:[cm]?[jt]sx?|json|html?|css|svg|toml|ya?ml|sql|txt|md|properties|xml|sh|env|ini|conf)$/i.test(p)||/(^|\/)\.env(?:\.|$)/.test(p);
const excluded=new Set(["scripts/release-artifact-security.mjs","scripts/system-wide-hardening.test.mjs"]);
function inspect(path,findings){
 const name=relative(root,path).split(sep).join("/");
 if(excluded.has(name))return;
 if(!lstatSync(path).isFile()||!isText(name))return;
 const content=readFileSync(path,"utf8");
 for(const rule of inspectText(content))findings.push({file:name,rule});
}
function scanDist(dir,findings){
 for(const entry of readdirSync(dir,{withFileTypes:true})){
  const p=resolve(dir,entry.name);
  if(entry.isDirectory()){scanDist(p,findings);continue;}
  if(!entry.isFile())continue;
  const name=relative(root,p).split(sep).join("/");
  if(/(?:^|\/)(?:\.git|\.env(?:\.[^/]+)?|[^/]+\.map|[^/]+\.(?:pem|key|p12|pfx))$/i.test(name))findings.push({file:name,rule:"forbidden-public-artifact"});
  inspect(p,findings);
  if(/\.(?:js|css|html)$/i.test(name)&&/sourceMappingURL\s*=\s*(?:data:|[^\s*]+\.map)/i.test(readFileSync(p,"utf8")))findings.push({file:name,rule:"public-source-map-reference"});
 }
}
function main(){
 const findings=[];
 if(process.argv.includes("--dist"))scanDist(resolve(root,"dist"),findings);
 else{
  const tracked=spawnSync("git",["ls-files","-z"],{cwd:root,encoding:"utf8",maxBuffer:32*1024*1024});
  if(tracked.status!==0||tracked.error)throw Error("Cannot enumerate tracked files; security scan blocked.");
  for(const f of tracked.stdout.split("\0").filter(Boolean)){
   if(/(^|\/)\.env(?:\.|$)/.test(f)&&!/\.(?:example|sample|template)$/.test(f))findings.push({file:f,rule:"tracked-environment-file"});
   inspect(resolve(root,f),findings);
  }
 }
 // Never print credential contents, even in CI logs.
 for(const finding of findings)console.error("SECURITY",finding.rule,JSON.stringify(finding.file));
 if(findings.length){process.exitCode=1;return;}
 console.log("PASS "+(process.argv.includes("--dist")?"public artifact":"tracked source")+" credential and source-map checks; not a complete secret-history scan.");
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main();
