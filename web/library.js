import {seal,unlock,validateDiary} from './vault.js'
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
export function backup({modal,btn,el,state,allTracks,saveState,render,dbOperation}){
 const v=modal('Backup & restore'),input=el('input'),msg=el('p','sub')
 input.type='file';input.accept='.json,.mahawi'
 const secret=el('input');secret.type='password';secret.autocomplete='new-password';secret.placeholder='Private backup passphrase'
 const snapshot=()=>({version:1,lists:state.lists.map(({name,keys})=>({name,keys})),liked:state.liked.map(t=>t.key),history:state.history.map(t=>t.key)})
 function download(file,name){
  const a=el('a');a.download=name;a.href=URL.createObjectURL(file)
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 }
 v.append(el('p','sub','Encrypted backups include playlists, likes, history, diary notes and photos. Audio and lyrics stay on this device. Keep your passphrase safe. It cannot be recovered.'),
  secret,btn('Export encrypted backup',async()=>{
   try{
    const diary=validateDiary(await dbOperation('readonly',s=>s.getAll(),'diary'))
    download(await seal({...snapshot(),diary},secret.value),'MahawiPlay.mahawi')
    secret.value='';msg.textContent='Encrypted backup created.'
   }catch(e){msg.textContent=e.message}
  }),btn('Export unencrypted references only',()=>download(new Blob([JSON.stringify(snapshot())],{type:'application/json'}),'MahawiPlay.json')),
  el('h3','','Restore backup'),el('p','sub','For encrypted files, enter the original passphrase above first.'),input,msg)
 input.onchange=async()=>{
  try{
   const file=input.files[0]
   if(!file)return
   const encrypted=file.name.toLowerCase().endsWith('.mahawi')
   if(!encrypted&&file.size>2000000)throw Error()
   const data=encrypted?await unlock(file,secret.value):JSON.parse(await file.text())
   const {missing,...next}=restore(data,allTracks())
   const diary=encrypted?validateDiary(data.diary):[]
   if(!confirm('Replace playlists, likes and history? Unavailable references skipped: '+missing+'. Diary entries to merge by track: '+diary.length))return
   if(diary.length)await dbOperation('readwrite',s=>{let req;for(const entry of diary)req=s.put(entry);return req},'diary')
   Object.assign(state,next);state.subpage=null;saveState();render();msg.textContent='Library restored'
  }catch{msg.textContent='Check the backup file and passphrase. No recovery key is stored.'}
  finally{secret.value='';input.value=''}
 }
}
