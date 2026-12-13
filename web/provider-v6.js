/* Provider capabilities are not availability claims. GPL-3.0-or-later. */
export const capabilities=Object.freeze({
 Audius:["SEARCH","METADATA","ARTWORK","FULL_PLAYBACK"],
 MusicBrainz:["SEARCH","METADATA"],ListenBrainz:["METADATA","RECOMMENDATIONS"],LRCLIB:["LYRICS"],AudD:["RECOGNITION"],Commons:["SEARCH","METADATA","FULL_PLAYBACK"],Navidrome:["SEARCH","METADATA","FULL_PLAYBACK"],Local:["SEARCH","METADATA","FULL_PLAYBACK","RECOGNITION"]
});
export const health={};
const base="https://api.audius.co/v1";
let globalBlockedUntil=0;const endpointBlocks=new Map();const blockedUntil=path=>Math.max(globalBlockedUntil,endpointBlocks.get(path)||0);
export async function audiusRequest(path,params={},signal){
 if(!/^\/(?:tracks|users|playlists)(?:\/[A-Za-z0-9_-]+)*$/.test(path))throw Error("Unsupported catalog request");
 if(signal?.aborted)throw signal.reason||Error("Cancelled");if(Date.now()<blockedUntil(path))throw Error("Audius temporarily unavailable");
 const u=new URL(base+path);for(const [k,v] of Object.entries({...params,app_name:"MahawiPlay"}))u.searchParams.set(k,String(v));
 let error;
 for(let attempt=0;attempt<2;attempt++){
 try{const timeout=AbortSignal.timeout(8000),res=await fetch(u,{signal:signal?AbortSignal.any([signal,timeout]):timeout,headers:{Accept:"application/json"}});
 if(!res.ok){error=Error("HTTP "+res.status);if([401,403,429].includes(res.status)){const header=res.headers.get("Retry-After"),seconds=Number(header),date=Date.parse(header||"");const wait=header?(Number.isFinite(seconds)?seconds*1000:Number.isFinite(date)?date-Date.now():30000):30000;const until=Date.now()+Math.max(30000,wait);if(res.status===429)globalBlockedUntil=until;else endpointBlocks.set(path,until);throw error}if(res.status<500)throw error;await res.body?.cancel();if(attempt===0){await new Promise(r=>setTimeout(r,500*2**attempt));continue}throw error}
 const j=await res.json();if(j.data===null||typeof j.data!=="object")throw Error("Invalid catalog response");health.Audius={status:"Connected",at:Date.now()};return j.data;
 }catch(e){error=e;if(signal?.aborted||blockedUntil(path)>Date.now()||attempt||/^HTTP 4/.test(e.message))break;await new Promise(r=>setTimeout(r,500*2**attempt))}
 }
 if(!signal?.aborted)health.Audius={status:"Unavailable",detail:String(error?.message),at:Date.now(),retryAfter:blockedUntil(path)||null,endpoint:path};throw error||Error("Provider unavailable");
}
export function canonicalKey(t){
 if(t.mbid&&/^[a-f0-9-]{36}$/i.test(t.mbid))return "mb:"+t.mbid.toLowerCase();
 if(t.isrc&&/^[A-Z]{2}[A-Z0-9]{3}[0-9]{7}$/i.test(t.isrc))return "isrc:"+t.isrc.toUpperCase();
 return t.key;
}
export function mergeRecordings(rows){const out=new Map();for(const t of rows.filter(Boolean)){const k=canonicalKey(t);if(!k)continue;const old=out.get(k);if(!old){out.set(k,t);continue}if(old.blocked&&!t.blocked)out.set(k,{...t,art:t.art||old.art});}return [...out.values()]}
export function searchTerms(q){return String(q||"").normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim().split(/\s+/).filter(Boolean)}
export function localLyricMatch(text,query){const q=searchTerms(query).join(" ");return q.length>=3&&searchTerms(text).join(" ").includes(q)}
