export function step(list,index,dir,repeat,ended=false){
  if(!list.length) return -1
  if(ended && repeat==='one') return index
  const next=index+dir
  if(next>=0 && next<list.length) return next
  if(ended && repeat!=='all') return -1
  return (next+list.length)%list.length
}
export function shuffled(list,index){
  const rest=list.filter((_,i)=>i!==index)
  for(let i=rest.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[rest[i],rest[j]]=[rest[j],rest[i]]
  }
  return [list[index],...rest]
}
export const clock=s=>Number.isFinite(s)&&s>=0 ? Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0') : '0:00'
