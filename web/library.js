export function reorder(rows,move){
 let source
 rows.forEach((row,i)=>{
  row.draggable=true
  row.ondragstart=e=>{source=i;e.dataTransfer.setData('text/plain',String(i))}
  row.ondragover=e=>e.preventDefault()
  row.ondragend=()=>source=undefined
  row.ondrop=e=>{e.preventDefault();if(source!==undefined&&source!==i)move(source,i)}
  row.onkeydown=e=>{
   if(e.altKey&&['ArrowUp','ArrowDown'].includes(e.key)){
    e.preventDefault()
    const dest=i+(e.key==='ArrowUp'?-1:1)
    if(rows[dest])move(i,dest)
   }
  }
 })
}
export function restore(data,catalog){
 const index=new Map(catalog.map(t=>[t.key,t]))
 if(data?.version!==1||!Array.isArray(data.lists)||data.lists.length>500)throw Error()
 let missing=0
 function resolve(keys){
  if(!Array.isArray(keys)||keys.some(k=>typeof k!=='string'))throw Error()
  const found=keys.map(k=>index.get(k)).filter(Boolean)
  missing+=keys.length-found.length
  return found
 }
 const lists=data.lists.map(p=>{
  if(typeof p.name!=='string'||!p.name.trim()||p.name.length>120)throw Error()
  const tracks=resolve(p.keys)
  return {name:p.name,tracks,keys:tracks.map(t=>t.key),id:crypto.randomUUID()}
 })
 return {lists,liked:resolve(data.liked),history:resolve(data.history).slice(0,100),missing}
}
export function backup({modal,btn,el,state,allTracks,saveState,render}){
 const v=modal('Backup & restore'),input=el('input'),msg=el('p','sub')
 input.type='file';input.accept='.json'
 v.append(el('p','sub','Playlists, likes and history. Audio and lyrics stay on this device. Restore resolves tracks against the current catalog.'),btn('Export library',()=>{
  const data={version:1,lists:state.lists.map(({name,keys})=>({name,keys})),liked:state.liked.map(t=>t.key),history:state.history.map(t=>t.key)}
  const a=el('a');a.download='MahawiPlay.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}))
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 }),input,msg)
 input.onchange=async()=>{
  try{
   const file=input.files[0]
   if(!file||file.size>2000000)throw Error()
   const {missing,...next}=restore(JSON.parse(await file.text()),allTracks())
   if(!confirm('Replace playlists, likes and history? Unavailable references skipped: '+missing))return
   Object.assign(state,next);state.subpage=null;saveState();render();msg.textContent='Library restored'
  }catch{msg.textContent='Invalid backup (maximum 2 MB).'}
 }
}
