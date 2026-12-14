// Local content-based ranking over catalog objects. No generated titles.
const moods=[
 /stressed|anxious|overwhelmed|tired|deggan|nasasho|متوتر|calm|chill|relax|sleep|ambient|lo[- ]?fi|هادئ|هدوء|استرخاء|نوم/i,
 /farxad|happy|joy|upbeat|cheerful|سعيد|فرح/i,
 /gym|jimicsi|workout|energy|energetic|dance|edm|رياضة|حماس|رقص/i,
 /murugo|lonely|sad|heartbreak|melancholy|حزن|حزين/i,
 /focus|study|instrumental|تركيز|دراسة/i,
 /love|romance|romantic|jacayl|حب|رومانسي/i,
 /somali|soomaali|صومالي/i
]
export const tasteRequest=q=>/recommend|suggest|my taste|for me|اقترح|رشح/i.test(q)||moods.some(m=>m.test(q))
export function suggest(tracks,q,liked,history){
 const mood=moods.find(m=>m.test(q))
 const artists=new Map(),genres=new Map()
 for(const t of [...liked,...history.slice(0,50)]){
  for(const [map,key] of [[artists,t.artist],[genres,t.genre]])if(key)map.set(key,(map.get(key)||0)+1)
 }
 const score=t=>(artists.get(t.artist)||0)*2+(genres.get(t.genre)||0)
 return tracks.filter(t=>!t.blocked&&!t.metadataOnly&&t.key&&t.title&&t.artist&&
  (!mood||mood.test([t.genre,t.mood,t.title,t.language].join(' '))))
  .sort((a,b)=>score(b)-score(a))
}

export function explain(t,state,genres=[]){
 if(state.liked.some(x=>x.key===t.key))return 'You liked this song'
 if(state.favorites.some(x=>x.id&&x.id===t.artistId))return 'You follow '+t.artist
 if(state.history.some(x=>x.artist===t.artist))return 'More from '+t.artist
 if(t.genre&&(genres.includes(t.genre)||state.history.some(x=>x.genre===t.genre)))return 'You listen to '+t.genre
 return 'Explore '+(t.genre||t.artist)+' · '+t.source
}
export function daily(tracks,date=new Date()){
 const seed=date.getFullYear()*10000+(date.getMonth()+1)*100+date.getDate()
 function weight(key){
  let h=seed
  for(const ch of key)h=Math.imul(h^ch.charCodeAt(0),16777619)
  return ((h^(h>>>16))>>>0)/4294967296
 }
 return tracks.slice(0,50).map((t,i)=>({t,score:weight(t.key)+i/32}))
  .sort((a,b)=>a.score-b.score).slice(0,16).map(x=>x.t)
}
export function letter(track,{modal,btn,el}){
 const v=modal('Music letter'),input=el('textarea'),url=el('input')
 input.placeholder='Write a note';input.maxLength=240;url.readOnly=true
 function update(){
  const hash=new URLSearchParams({song:track.id,note:input.value})
  url.value=location.origin+'/#'+hash
 }
 input.oninput=update;update()
 v.append(el('h3','',track.title),input,el('p','sub','Anyone with the link can read this note. Localhost links work only on this computer.'),url,
  btn('Copy letter link',async e=>{
   const b=e.currentTarget
   try{await navigator.clipboard.writeText(url.value);b.textContent='Copied'}catch{url.select()}
  }))
}

export function related(seed,tracks){
 const tags=t=>[t.artist,t.genre,t.mood,t.album,t.language].map(v=>String(v||'').trim().toLowerCase())
 const target=tags(seed)
 return tracks.filter(t=>t.key!==seed.key&&!t.blocked&&!t.metadataOnly)
  .map(t=>({t,n:tags(t).reduce((n,v,i)=>n+(v&&v===target[i]?[4,5,3,2,1][i]:0),0)}))
  .filter(x=>x.n).sort((a,b)=>b.n-a.n).map(x=>x.t)
}
export function mixPrompt(message,pool){
 const count=Math.min(50,Math.max(1,Number(message.match(/\b\d{1,2}\b/)?.[0]||20)))
 const title=message.replace(/^(?:create|make|generate|samee|أنشئ|اصنع)\s+/i,'').replace(/\b(?:a|me|of|please|playlist|with|songs?|tracks?|for|mix)\b|قائمة تشغيل|\d+/gi,' ').replace(/\s+/g,' ').trim()
 const artists=[...new Set(pool.map(t=>t.artist).filter(Boolean))].sort((a,b)=>b.length-a.length)
 const match=artists.find(a=>a.length>2&&title.toLowerCase().includes(a.toLowerCase()))
 const genre=pool.find(t=>t.genre&&title.toLowerCase().includes(t.genre.toLowerCase()))?.genre
 const mood=moods.find(m=>m.test(message))
 const rows=pool.filter(t=>!t.metadataOnly&&!t.blocked&&(!match||match===t.artist)&&(!genre||genre===t.genre)&&(!mood||mood.test([t.genre,t.title,t.mood,t.language].join(' '))))
 return {name:title||'Mahawi Mix',tracks:rows.slice(0,count)}
}
export function compatibility(a,b){
 const first=new Set(a),second=new Set(b)
 if(!first.size||!second.size)return null
 const common=[...first].filter(k=>second.has(k)).length
 return Math.round(100*common/new Set([...first,...second]).size)
}

// Match explicit combinations first, then vary artists within each quality band.
export function shortlist(pool,q,events={},history=[],exclude=[]){
 const filters=moods.filter(m=>m.test(q))
 const words=q.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[]
 const skip=new Set(exclude),recent=new Set(history.slice(0,6).map(t=>t.key))
 const seen=new Set(),rows=[]
 for(const [index,t] of pool.entries()){
  const id=[t.artist,t.title].join('|').trim().toLowerCase()
  if(!t.key||t.blocked||t.metadataOnly||skip.has(t.key)||seen.has(id))continue
  const text=[t.artist,t.title,t.genre,t.mood,t.language].join(' ').toLowerCase()
  if(!filters.every(m=>m.test(text)))continue
  seen.add(id)
  const matches=words.filter(w=>w.length>2&&text.includes(w)).length
  const score=matches*10-Math.min(events[t.key]?.skips||0,4)-Number(recent.has(t.key))*2-index/pool.length
  rows.push({t,score})
 }
 rows.sort((a,b)=>b.score-a.score)
 const out=[],artists=new Set()
 while(rows.length&&out.length<32){
  let i=rows.findIndex(r=>!artists.has(r.t.artist)&&r.score>rows[0].score-4)
  if(i<0){artists.clear();i=0}
  const {t}=rows.splice(i,1)[0]
  artists.add(t.artist);out.push(t)
 }
 return out
}
