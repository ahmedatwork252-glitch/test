/* Genuine source timestamps only. Enhanced LRC, standard LRC, JSON and TTML. */
const stamp=(m)=>Number(m[1])*60+Number(m[2])+Number("0."+(m[3]||"0"));
const finite=n=>typeof n==="number"&&Number.isFinite(n)&&n>=0;
export function validateTimedLines(input){
 if(!Array.isArray(input))throw Error("Expected timed lyric lines");
 return input.slice(0,10000).map(l=>{
 const at=l.lineStart??l.at,end=l.lineEnd??l.end??null;
 if(!finite(at)||end!==null&&(!finite(end)||end<at))throw Error("Invalid line timestamp");
 const words=Array.isArray(l.words)?l.words.map(w=>{if(!finite(w.start)||w.start<at||w.end!=null&&(!finite(w.end)||w.end<w.start||end!==null&&w.end>end)||typeof(w.word??w.text)!=="string")throw Error("Invalid word timing");return {text:w.word??w.text,start:w.start,end:w.end??null,...(Number.isFinite(w.confidence)&&w.confidence>=0&&w.confidence<=1?{confidence:w.confidence}:{})}}):[];
 if(words.some((w,i)=>i&&w.start<words[i-1].start))throw Error("Unordered word timing");
 return {at,end,text:String(l.text??words.map(w=>w.text).join(" ")),words,...(Number.isFinite(l.confidence)&&l.confidence>=0&&l.confidence<=1?{confidence:l.confidence}:{}),...(l.background===true?{background:true}:{})};
 }).sort((a,b)=>a.at-b.at)
}
export function parseLRC(raw){
 const rows=[],offset=Number(String(raw).match(/\[offset:\s*([+-]?\d+)\]/i)?.[1]||0)/1000;
 for(const line of String(raw).split(/\r?\n/)){
 const re=/\[(\d{1,3}):([0-5]\d)(?:[.:](\d{1,3}))?\]/g,tags=[...line.matchAll(re)];if(!tags.length)continue;
 const body=line.replace(re,"").trim(),wr=/<(\d{1,3}):([0-5]\d)(?:[.:](\d{1,3}))?>/g,marks=[...body.matchAll(wr)];
 for(const m of tags){
 const at=Math.max(0,stamp(m)+offset),delta=stamp(m)-stamp(tags[0]);let words=[];
 if(marks.length&&body.slice(0,marks[0].index).trim()===""){
 words=marks.map((w,i)=>({text:body.slice(w.index+w[0].length,marks[i+1]?.index??body.length),start:Math.max(0,stamp(w)+offset+delta),end:marks[i+1]?Math.max(0,stamp(marks[i+1])+offset+delta):null})).filter(w=>w.text.trim());
 if(words.some((w,i)=>w.start<at||i&&w.start<words[i-1].start))words=[];
 }
 const terminal=marks.length&&!body.slice(marks.at(-1).index+marks.at(-1)[0].length).trim()?Math.max(0,stamp(marks.at(-1))+offset+delta):null;
 rows.push({at,end:terminal,text:body.replace(wr,"").trim(),words});
 }
 }return rows.sort((a,b)=>a.at-b.at)
}
function clock(s){if(typeof s!=="string")return NaN;const m=s.match(/^(\d+(?:\.\d+)?)(ms|s)$/);if(m)return Number(m[1])/(m[2]==="ms"?1000:1);const p=s.match(/^(\d+):([0-5]\d):([0-5]\d(?:\.\d+)?)$/);return p?Number(p[1])*3600+Number(p[2])*60+Number(p[3]):NaN}
export function parseTTML(raw){const doc=new DOMParser().parseFromString(raw,"application/xml");if(doc.querySelector("parsererror"))throw Error("Invalid TTML");return validateTimedLines([...doc.getElementsByTagNameNS("*","p")].map(p=>{const at=clock(p.getAttribute("begin")),end=clock(p.getAttribute("end"));const spans=[...p.getElementsByTagNameNS("*","span")].filter(s=>s.hasAttribute("begin")&&s.hasAttribute("end"));const words=spans.map(s=>({word:s.textContent,start:clock(s.getAttribute("begin")),end:clock(s.getAttribute("end"))}));return {lineStart:at,lineEnd:Number.isFinite(end)?end:null,text:p.textContent,words}}))}
export function parseLyrics(raw){if(raw?.timedLines)return validateTimedLines(raw.timedLines);return parseLRC(raw?.syncedLyrics||"")}
export function wordProgress(w,time){if(time<w.start)return 0;if(w.end==null||w.end===w.start)return 1;return Math.min(1,(time-w.start)/(w.end-w.start))}
export const norm=s=>String(s||"").normalize("NFKC").trim().toLowerCase().replace(/\s+/g," ");
export function matched(t,r,duration){if(!r||norm(t.title)!==norm(r.trackName)||norm(t.artist)!==norm(r.artistName))return false;if(t.album&&norm(t.album)!==norm(r.albumName))return false;return Number.isFinite(duration)&&duration>0&&Number.isFinite(Number(r.duration))&&Math.abs(duration-Number(r.duration))<=2}
export async function lookupLyrics(t,duration,signal){
 if(!t||t.source==="local"||!Number.isFinite(duration)||duration<=0||!t.title||!t.artist)return null;
 const u=new URL("https://lrclib.net/api/get");u.searchParams.set("track_name",t.title);u.searchParams.set("artist_name",t.artist);if(t.album)u.searchParams.set("album_name",t.album);u.searchParams.set("duration",String(Math.round(duration)));
 const res=await fetch(u,{signal:signal||AbortSignal.timeout(12000)});if(res.status===404)return null;if(!res.ok)throw Error("Lyrics service unavailable");
 const raw=await res.json();if(!matched(t,raw,duration))return null;
 return {syncedLyrics:typeof raw.syncedLyrics==="string"?raw.syncedLyrics:null,plainLyrics:typeof raw.plainLyrics==="string"?raw.plainLyrics:null,provider:"LRCLIB",format:"lrc",alignment:"source",version:6};
}
export function lineAt(rows,time,offset=0){let low=0,high=rows.length-1,n=-1;const pos=time+offset/1000;while(low<=high){const mid=(low+high)>>1;if(rows[mid].at<=pos){n=mid;low=mid+1}else high=mid-1}return n>=0&&rows[n].end!=null&&pos>=rows[n].end?-1:n}

// Optional Arabic transliteration. Missing short vowels cannot be inferred.
const arabicLatin={'ا':'ā','أ':'a','إ':'i','آ':'ā','ء':'ʾ','ؤ':'ʾ','ئ':'ʾ','ب':'b','ت':'t','ث':'th','ج':'j','ح':'ḥ','خ':'kh','د':'d','ذ':'dh','ر':'r','ز':'z','س':'s','ش':'sh','ص':'ṣ','ض':'ḍ','ط':'ṭ','ظ':'ẓ','ع':'ʿ','غ':'gh','ف':'f','ق':'q','ك':'k','ل':'l','م':'m','ن':'n','ه':'h','ة':'a','و':'w','ي':'y','ى':'ā','َ':'a','ُ':'u','ِ':'i','ْ':'','ً':'an','ٌ':'un','ٍ':'in','ـ':''}
export function romanize(text){
 let result='',last=''
 for(const c of text.normalize('NFC')){
  if(c==='ّ'){result+=last;continue}
  const v=arabicLatin[c]??c
  result+=v
  if(!/\p{M}/u.test(c))last=v
 }
 return result
}
export function parts(lines){
 const main=[],harmony=[]
 lines.forEach((line,index)=>(line.background?harmony:main).push({...line,index}))
 return {main,harmony}
}
