import test from "node:test";
import assert from "node:assert/strict";
import ts from "typescript";
import {readFileSync} from "node:fs";
const src=readFileSync("src/constants/institutionOptions.ts","utf8");
const js=ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText;
const api=await import("data:text/javascript;base64,"+Buffer.from(js).toString("base64"));
test("all supported campuses are searchable with no institution selected",()=>{
 for(const [type,institution,n] of [["university","TUT",9],["tvet","Tshwane South TVET College",4],["tvet","Tshwane North TVET College",6],["university","UP",7]])assert.equal(api.getCampusOptions(type,institution).length,n);
 const options=api.getDiscoveryCampusOptions();
 assert.equal(new Set(options.map(c=>c.value)).size,options.length);
 for(const [q,value] of [["TNC Arcadia","Tshwane North Pretoria"],["TSC Atteridgeville","Tshwane South Atteridgeville"],["TSC Pretoria West","Tshwane South Pretoria West"],["eMala","eMalahleni"],["Sosha","Soshanguve"],["TUT Mbombela","Mbombela"]]) {
 if(q==="TUT Mbombela"){assert.ok(api.searchCampusOptions(q).some(c=>c.value===value));continue;}
 assert.equal(api.exactCampusSearch(q)?.value,value,q);
 }
 assert.ok(api.residenceMatchesCampus({campus:"Pretoria (Main Campus)"},"Pretoria West"));
 assert.ok(api.residenceMatchesCampus({city:"Nelspruit"},"Mbombela"));
 assert.ok(!api.residenceMatchesCampus({campus:"Soshanguve South Campus",city:"Soshanguve"},"Tshwane North Soshanguve North"));
});
test("one campus picker in finder, not a second sidebar picker",()=>{
 const search=readFileSync("src/components/findmyres/SmartSearchBar.tsx","utf8");
 const sidebar=readFileSync("src/components/findmyres/FilterSidebar.tsx","utf8");
 assert.equal((search.match(/aria-label="Choose your campus"/g)||[]).length,1);
 assert.ok(search.includes("Matching campus suggestions"));
 assert.ok(!sidebar.includes('updateFilter("campus"'));
});
