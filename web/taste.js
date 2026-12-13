// Local content-based ranking over catalog objects. No generated titles.
const moods=[
 /calm|chill|relax|sleep|ambient|lo[- ]?fi|هادئ|هدوء|استرخاء|نوم/i,
 /happy|joy|upbeat|cheerful|سعيد|فرح/i,
 /workout|energy|energetic|dance|edm|رياضة|حماس|رقص/i,
 /sad|heartbreak|melancholy|حزن|حزين/i,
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
