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
