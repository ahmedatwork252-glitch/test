/* Authorized independent audio providers. No preview extraction. */
const clean=s=>String(s||"").replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim().slice(0,300);
const licenses=new Set(["CC0","CC BY 4.0","CC BY 3.0","CC BY-SA 4.0","CC BY-SA 3.0","Public domain"]);
function commonsURL(s){try{const u=new URL(s);return u.protocol==="https:"&&u.hostname==="upload.wikimedia.org"&&!u.username&&!u.password?u.href:null}catch{return null}}
export function normalizeCommons(page){
 const info=page?.imageinfo?.[0],meta=info?.extmetadata||{},license=meta.LicenseShortName?.value,url=commonsURL(info?.url);
 if(!Number.isSafeInteger(page?.pageid)||!url||!licenses.has(license)||!/^audio\//i.test(info.mime||"")||!/\.(ogg|oga|opus|mp3|wav|flac)(?:$|\?)/i.test(url))return null;
 const artist=clean(meta.Artist?.value),title=clean(meta.ObjectName?.value||page.title?.replace(/^File:/,"").replace(/\.[^.]+$/,""));
 if(!title||(!artist&&license.startsWith("CC BY")))return null;
 return {id:String(page.pageid),key:"commons:"+page.pageid,title,artist:artist||"Uncredited performer",source:"commons",streamUrl:url,external:"https://commons.wikimedia.org/?curid="+page.pageid,license,licenseUrl:meta.LicenseUrl?.value||"",art:"",duration:0,genre:"Open recordings",blocked:false};
}
export async function commonsRecording(id,signal){if(!/^\d{1,15}$/.test(String(id)))throw Error("Invalid Commons recording");const u=new URL("https://commons.wikimedia.org/w/api.php");for(const [k,v] of Object.entries({action:"query",pageids:String(id),prop:"imageinfo",iiprop:"url|mime|extmetadata",format:"json",origin:"*"}))u.searchParams.set(k,v);const res=await fetch(u,{signal:signal?AbortSignal.any([signal,AbortSignal.timeout(10000)]):AbortSignal.timeout(10000)});if(!res.ok)throw Error("Open recording lookup unavailable");const data=await res.json();return normalizeCommons(data.query?.pages?.[id])}
export async function commonsSearch(query,signal){const u=new URL("https://commons.wikimedia.org/w/api.php");for(const [k,v] of Object.entries({action:"query",generator:"search",gsrsearch:query+" filetype:audio",gsrnamespace:"6",gsrlimit:"15",prop:"imageinfo",iiprop:"url|mime|extmetadata",format:"json",origin:"*"}))u.searchParams.set(k,v);
 const r=await fetch(u,{signal:signal?AbortSignal.any([signal,AbortSignal.timeout(10000)]):AbortSignal.timeout(10000)});if(!r.ok)throw Error("Open recordings HTTP "+r.status);const j=await r.json();if(j.error)throw Error("Open recordings query failed");return Object.values(j.query?.pages||{}).map(normalizeCommons).filter(Boolean)}
let personal=null;
export function setPersonalServer(base,user,key){const u=new URL(base);if(u.protocol!=="https:"||u.username||u.password||u.search||u.hash)throw Error("Use your authorized HTTPS Navidrome server URL.");if(!user||!key)throw Error("Optional server requires its own account and access key.");personal={base:u.href.replace(/\/$/,""),user,key};}
export function disconnectPersonal(){personal=null}
export function personalConnected(){return !!personal}
function subURL(path,params={}){if(!personal)throw Error("Personal library disconnected");const u=new URL(personal.base+"/rest/"+path+".view");for(const [k,v] of Object.entries({u:personal.user,apiKey:personal.key,v:"1.16.1",c:"MahawiPlay",f:"json",...params}))u.searchParams.set(k,v);return u.href}
async function sub(path,params,signal){const r=await fetch(subURL(path,params),{signal:signal?AbortSignal.any([signal,AbortSignal.timeout(10000)]):AbortSignal.timeout(10000),referrerPolicy:"no-referrer"});if(!r.ok)throw Error("Personal library HTTP "+r.status);const j=(await r.json())["subsonic-response"];if(j?.status!=="ok")throw Error("Personal server rejected request");return j}
export async function personalPing(){await sub("ping",{});return true}
export async function personalSearch(q,signal){if(!personal)return [];const j=await sub("search3",{query:q,songCount:30,artistCount:0,albumCount:0},signal);return (j.searchResult3?.song||[]).filter(t=>typeof t.id==="string"&&t.title).map(t=>({id:t.id,key:"navidrome:"+t.id,title:t.title,artist:t.artist||"Unknown artist",album:t.album||"",duration:Number(t.duration)||0,genre:t.genre||"",source:"navidrome",art:"",blocked:false}))}
export function authorizedStream(t,quality=0){if(t.source==="commons"){const url=commonsURL(t.streamUrl);if(!url||!licenses.has(t.license))throw Error("Open recording source not verified");return url}if(t.source==="navidrome")return subURL("stream",{id:t.id,...([96,128,192,256,320].includes(quality)?{maxBitRate:quality}:{})});throw Error("Unsupported source")}
