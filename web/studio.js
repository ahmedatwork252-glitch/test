export const studio={songs:[],featured:[],owner:false}
export async function request(action,data,file){
 const headers={'X-Mahawi':'1'}
 if(file)headers['X-Tags']=encodeURIComponent(JSON.stringify(data))
 const r=await fetch('/api/'+action,data?{method:'POST',headers,body:file||JSON.stringify(data)}:{})
 if(!r.ok)throw Object.assign(Error(({403:'Access denied or session expired',413:'Storage or file limit reached',415:'Use PCM WAV or MP3',429:'Please wait a minute'})[r.status]||'Request failed. Check the server and your entries.'),{status:r.status})
 return r.json()
}
export async function reload(){
 Object.assign(studio,await request('catalog'))
}
export function dashboard({modal,el,btn,state,render,rooms}){
 const v=modal('Owner dashboard')
 const status=el('p','sub')
 v.append(status)
 const action=(label,fn)=>btn(label,async e=>{
  const b=e.currentTarget;b.disabled=true
  try{await fn();await reload();render();dashboard({modal,el,btn,state,render,rooms})}
  catch(error){status.textContent=error.message;b.disabled=false;status.scrollIntoView()}
 })
 const input=(name,type='text',value='')=>{
  const label=el('label','field',name),x=el('input')
  x.type=type;x.value=value;label.append(x);v.append(label);return x
 }
 if(!studio.owner){
  const password=input('Owner password','password')
  v.append(action('Sign in',()=>request('login',{password:password.value})))
  return
 }
 v.append(el('p','', (studio.songs.reduce((n,t)=>n+t.size,0)/1048576).toFixed(2)+' / 1024 MiB'),action('Sign out',()=>request('logout',{})))
 v.append(btn(studio.room?"Manage room":"Listen Together",rooms))
 const edit=(t={})=>{
  v.replaceChildren(status)
  const fields=Object.fromEntries(['title','artist','album','genre','license'].map(k=>[k,input(k,'text',t[k])]))
  const offline=input('I authorize offline copies','checkbox');offline.checked=!!t.offline
  const file=t.id?null:input('Audio · MP3 or PCM WAV · 32 MiB','file')
  const rights=input('I have permission to share this recording','checkbox')
  v.append(action('Save song',()=>{
   if(!rights.checked||file&&!file.files.length)throw Error('Confirm rights and choose a recording.')
   return request(t.id?'edit':'upload',{...Object.fromEntries(Object.entries(fields).map(([k,x])=>[k,x.value])),offline:offline.checked,id:t.id},file?.files[0])
  }))
 }
 v.append(btn('Upload song',()=>edit()))
 for(const t of studio.songs)v.append(btn('Edit · '+t.title,()=>edit(t)),btn('Delete · '+t.title,async()=>{
  if(confirm('Permanently delete '+t.title+' from this server?')){
   try{await request('delete',{id:t.id});await reload();render();dashboard({modal,el,btn,state,render,rooms})}catch(e){status.textContent=e.message}
  }
 }))
 for(const p of state.lists.filter(p=>p.keys.length&&p.keys.every(k=>studio.songs.some(t=>t.key===k))))
  v.append(action('Feature · '+p.name,()=>request('feature',{name:p.name,keys:p.keys})))
 for(const p of studio.featured)v.append(action('Unfeature · '+p.name,()=>request('feature',{name:p.name,keys:[]})))
}
