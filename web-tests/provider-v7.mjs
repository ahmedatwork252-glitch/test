import assert from "node:assert/strict";
let run=0;async function scenario(responses,expected,opts={}){const m=await import("../web/provider-v6.js?case="+(++run));let calls=0;globalThis.fetch=async()=>{const value=responses[Math.min(calls++,responses.length-1)];if(value instanceof Error)throw value;return value()};if(expected)await assert.rejects(m.audiusRequest("/tracks/search",{}),expected);else assert.deepEqual(await m.audiusRequest("/tracks/search",{}),[]);if(opts.circuit){await assert.rejects(m.audiusRequest("/tracks/search",{}),/temporarily unavailable/);assert.equal(calls,1)}return calls}
const response=(status,data={},headers={})=>()=>new Response(JSON.stringify(data),{status,headers});
await scenario([response(403)],/HTTP 403/,{circuit:true});await scenario([response(429,{},{"Retry-After":"120"})],/HTTP 429/,{circuit:true});
assert.equal(await scenario([response(404)],/HTTP 404/),1);
assert.equal(await scenario([response(500),response(200,{data:[]})],null),2);
assert.equal(await scenario([()=>new Response("invalid")],/JSON|Unexpected token/),2);
assert.equal(await scenario([new Error("timeout")],/timeout/),2);
assert.equal(await scenario([response(200,{data:[]})],null),1);
const mod=await import("../web/provider-v6.js?cancel");let calls=0;globalThis.fetch=async()=>{calls++;return response(200,{data:[]})()};const c=new AbortController();c.abort();await assert.rejects(mod.audiusRequest("/tracks/search",{},c.signal));assert.equal(calls,0);
console.log("V7 provider fixtures: 403, 404, 429, 500 retry, malformed JSON, empty result, timeout error and cancellation passed.");

const isolated=await import("../web/provider-v6.js?endpoint-isolation");globalThis.fetch=async url=>String(url).includes("/tracks/trending")?new Response("{}",{status:403}):new Response(JSON.stringify({data:[]}),{status:200});await assert.rejects(isolated.audiusRequest("/tracks/trending"),/HTTP 403/);assert.deepEqual(await isolated.audiusRequest("/tracks/search",{query:"test"}),[]);console.log("Trending 403 does not disable song search.");
