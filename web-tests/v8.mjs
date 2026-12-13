import assert from "node:assert/strict";
import {paletteFromPixels,luminance,seekTime,timingKind} from "../web/lyrics-ui-v8.js";
import {searchLocal,restoreCachedTracks} from "../web/local-search-v8.js";
import {validateTimedLines,parseLRC} from "../web/lyrics.js";
const pixel=(r,g,b)=>Uint8ClampedArray.from(Array.from({length:100},()=>[r,g,b,255]).flat());
const rgb=h=>h.match(/[a-f\d]{2}/gi).map(x=>parseInt(x,16));
for(const color of [[220,30,50],[22,65,240],[22,150,74],[245,105,170],[0,0,0],[160,160,160]]){
 const p=paletteFromPixels(pixel(...color));for(const h of [p.base,p.top])assert((1.05)/(luminance(rgb(h))+.05)>=4.5);
}
const red=rgb(paletteFromPixels(pixel(200,30,30)).base),blue=rgb(paletteFromPixels(pixel(20,60,200)).base);
assert(red[0]>red[2]);assert(blue[2]>blue[0]);
assert.equal(seekTime(2,200,10),1.8);assert.equal(seekTime(0,200,10),0);assert.equal(seekTime(12,0,10),10);
assert.equal(timingKind(parseLRC("[00:02.00]Only a line")),"Line timing");
assert.equal(timingKind(parseLRC("[00:02.00]<00:02.00>Word<00:03.00>")),"Word timing");
const [l]=validateTimedLines([{lineStart:1,lineEnd:3,words:[{word:"test",start:1,end:2,confidence:.8}],confidence:.8}]);assert.equal(l.confidence,.8);assert.equal(l.words[0].confidence,.8);
const rows=[{key:"a",title:"Jacayl",artist:"Nimcaan Hilaac"},{key:"b",title:"Night Song",artist:"Different Artist"}];
assert.equal(searchLocal(rows,"nimcan hilac")[0].key,"a");assert.equal(searchLocal(rows,"Jacay")[0].key,"a");assert.equal(searchLocal(rows,"unrelated").length,0);
assert.equal(restoreCachedTracks([{...rows[0],providerId:"x",cachedAt:1000}],2000)[0].id,"x");
assert.equal(restoreCachedTracks([{...rows[0],providerId:"x",cachedAt:1000}],40*86400000).length,0);
console.log("V8 palette contrast, timed word seeking, lyric provenance and offline fuzzy search fixtures passed.");
