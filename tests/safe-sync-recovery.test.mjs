import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {syncDecision} from "../personal-cloud-sync.mjs";
const remote={revision:"r2",hash:"ipad"},base={revision:"r1",hash:"base"};
test("first device and initial existing cloud are distinguished",()=>{
 assert.equal(syncDecision("iphone",null,null,true),"first");
 assert.equal(syncDecision("iphone",remote,null,true),"initial");
 assert.equal(syncDecision("iphone",null,null,false),"wait");
});
test("matching or diverging copies",()=>{
 assert.equal(syncDecision("ipad",remote,null,true),"same");
 assert.equal(syncDecision("base",remote,base,true),"pull");
 assert.equal(syncDecision("iphone",remote,base,true),"conflict");
 assert.equal(syncDecision("iphone",{revision:"r1",hash:"base"},base,true),"push");
});
test("recovery controls available after login independently of conflicts",()=>{
 const s=readFileSync(new URL("../personal-cloud-sync.mjs",import.meta.url),"utf8");
 assert.match(s,/pull\.hidden=push\.hidden=!user/);
 assert.match(s,/forceSync\("push"\)/);
 assert.match(s,/forceSync\("pull"\)/);
 assert.match(s,/recoveryVersion!==2\)persist\(\{\.\.\.pref,enabled:false/);
 assert.match(s,/complete\(result,false\)/);
 assert.match(s,/await saveSafety\(l\.value,r\?\.value\?\?null,mode\)/);
 assert.match(s,/adapter\.empty\(l\.value\)/);
 assert.match(s,/current\?\.revision/);
});
test("both PWA caches include shared module",()=>{
 for(const path of ["../sw.js","../career-os/sw.js"]){
  const s=readFileSync(new URL(path,import.meta.url),"utf8");
  assert.match(s,/study-os-v\d+|career-os-shell-v\d+/);
  assert.match(s,/personal-cloud-sync\.mjs/);
 }
});
