import assert from "node:assert/strict";
import {fingerprints,matchFingerprints,RATE} from "../web/fingerprint-v7.js";
import {normalizeCommons,authorizedStream} from "../web/open-audio-v7.js";
const fixture=(seed,seconds=24)=>{let x=seed>>>0;const rand=()=>((x=(1664525*x+1013904223)>>>0)/4294967296);const notes=Array.from({length:Math.ceil(seconds*5)+1},()=>[220+Math.floor(rand()*60)*12,450+Math.floor(rand()*80)*13,800+Math.floor(rand()*120)*15]);return Float32Array.from({length:seconds*RATE},(_,i)=>{const t=i/RATE,k=Math.floor(t*5),phase=t*5-k,env=Math.min(1,phase*12,(1-phase)*12);return env*notes[k].reduce((v,f,j)=>v+Math.sin(t*2*Math.PI*f)*(.25-j*.04),0)})};
const audio=[fixture(11),fixture(84),fixture(192)],start=performance.now(),records=audio.map((pcm,i)=>({id:String(i),hashes:fingerprints(pcm)}));
let correct=0,unknown=0;const runs=[];
for(let i=0;i<3;i++){for(const noise of [0,.04]){const q=audio[i].slice(RATE*5+137,RATE*13+137);let x=99;for(let j=0;j<q.length;j++){x=(1664525*x+1013904223)>>>0;q[j]+=noise*(2*x/4294967296-1)}const t=performance.now(),m=matchFingerprints(fingerprints(q),records);runs.push({id:i,noise,match:m?.id??null,elapsedMs:Math.round(performance.now()-t)});assert.equal(m?.id,String(i));correct++}}
for(const s of [44,121,721]){assert.equal(matchFingerprints(fingerprints(fixture(s,8)),records),null);unknown++}
assert.equal(matchFingerprints(fingerprints(new Float32Array(RATE*8)),records),null);
const page={pageid:1,title:"File:Example.ogg",imageinfo:[{url:"https://upload.wikimedia.org/wikipedia/commons/a/ab/Example.ogg",mime:"audio/ogg",extmetadata:{LicenseShortName:{value:"CC BY 4.0"},Artist:{value:"Fixture author"}}}]};
assert.equal(normalizeCommons(page).license,"CC BY 4.0");assert.equal(authorizedStream(normalizeCommons(page)),page.imageinfo[0].url);
assert.equal(normalizeCommons({...page,imageinfo:[{...page.imageinfo[0],url:"https://untrusted.example/Example.ogg"}]}),null);
assert.equal(normalizeCommons({...page,imageinfo:[{...page.imageinfo[0],extmetadata:{LicenseShortName:{value:"Unknown"}}}]}),null);
console.log("V7 fingerprint fixture evidence:",JSON.stringify({correct,positiveCases:6,unknownRejected:unknown,unknownCases:3,silenceRejected:true,indexAndTestMs:Math.round(performance.now()-start),runs,scope:"Generated audio fixtures only; no hardware or commercial recording test"}));
