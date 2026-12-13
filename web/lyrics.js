/* LRC parsing and strict metadata matching. */
export function parseLRC(raw){
 const rows=[],offset=Number(String(raw).match(/\[offset:\s*([+-]?\d+)\]/i)?.[1]||0)/1000;
 for(const line of String(raw).split(/\r?\n/)){
  const re=/\[(\d{1,3}):([0-5]\d)(?:[.:](\d{1,3}))?\]/g,tags=[...line.matchAll(re)],text=line.replace(re,"").trim();
  for(const m of tags)rows.push({at:Math.max(0,Number(m[1])*60+Number(m[2])+Number("0."+(m[3]||"0"))+offset),text});
 }return rows.sort((a,b)=>a.at-b.at)
}
export const norm=s=>String(s||"").normalize("NFKC").trim().toLowerCase().replace(/\s+/g," ");
export function matched(t,r,duration){
 if(!r||norm(t.title)!==norm(r.trackName)||norm(t.artist)!==norm(r.artistName))return false;
 if(t.album&&norm(t.album)!==norm(r.albumName))return false;
 return Number.isFinite(duration)&&duration>0&&Number.isFinite(Number(r.duration))&&Math.abs(duration-Number(r.duration))<=2;
}
export async function lookupLyrics(t,duration,signal){
 if(!t||t.source==="local"||!Number.isFinite(duration)||duration<=0||!t.title||!t.artist)return null;
 const u=new URL("https://lrclib.net/api/get");u.searchParams.set("track_name",t.title);u.searchParams.set("artist_name",t.artist);if(t.album)u.searchParams.set("album_name",t.album);u.searchParams.set("duration",String(Math.round(duration)));
 const res=await fetch(u,{signal:signal||AbortSignal.timeout(12000)});if(res.status===404)return null;if(!res.ok)throw Error("Lyrics service unavailable");
 const raw=await res.json();if(!matched(t,raw,duration))return null;
 return {syncedLyrics:typeof raw.syncedLyrics==="string"?raw.syncedLyrics:null,plainLyrics:typeof raw.plainLyrics==="string"?raw.plainLyrics:null,provider:"LRCLIB"};
}
export function lineAt(rows,time,offset=0){let low=0,high=rows.length-1,n=-1;const pos=time+offset/1000;while(low<=high){const mid=(low+high)>>1;if(rows[mid].at<=pos){n=mid;low=mid+1}else high=mid-1}return n}
