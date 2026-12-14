import {optimizeCover,readMusicTags} from './local-tags-v8.js'
export const studio={songs:[],featured:[],owner:false}
export async function request(action,data,file){
 const headers={'X-Mahawi':'1'}
 if(file)headers['X-Tags']=encodeURIComponent(JSON.stringify(data))
 const options=data?{method:'POST',headers,body:file||JSON.stringify(data)}:{}
 const r=await fetch('/api/'+action,{...options,signal:AbortSignal.timeout(file?180000:12000)})
 if(r.status===403&&!action.startsWith('room/'))studio.owner=false
 if(r.status===409&&action==='upload')throw Error('An identical audio file is already in this studio.')
 if(!r.ok)throw Object.assign(Error(({403:'Access denied or session expired',409:'That name or room is already in use',410:'Room expired or closed',413:'Storage or file limit reached',415:'Use PCM WAV or MP3',429:'Please wait a minute'})[r.status]||'Request failed. Check the server and your entries.'),{status:r.status})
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
  const otp=input('Authenticator code (if enabled)','text')
  otp.inputMode='numeric';otp.autocomplete='one-time-code';otp.maxLength=6
  v.append(action('Sign in',()=>request('login',{password:password.value,otp:otp.value.trim()})))
  return
 }
 const inventory=studio.inventory||studio.songs
 const usage=inventory.reduce((n,t)=>n+t.size,0)
 const meter=el('progress')
 meter.value=usage;meter.max=1024**3;meter.setAttribute('aria-label','Studio storage')
 v.append(meter)
 v.append(el('p','', (usage/1048576).toFixed(2)+' / 1024 MiB'),action('Sign out',()=>request('logout',{})))
 const counts=studio.insights
 v.append(btn('Server & sessions',()=>{
  v.replaceChildren(status)
  const output=el('div')
  v.append(output)
  let timer
  const refresh=async()=>{
   if(!output.isConnected||!output.closest('dialog')?.open)return
   try{
    const h=await request('health')
    if(!output.isConnected)return
    output.replaceChildren(el('h3','',h.insights.live+' live · '+h.insights.listeners+' opted-in browsers'),
     el('p','sub',Math.floor(h.free/1048576)+' MiB free on disk · '+h.uptime+' s uptime'),
     el('p','', (h.secure?'HTTPS':'Local only')+' · '+(h.secondFactor?'Authenticator enabled':'Authenticator off')),
     el('h3','','Owner devices'))
    for(const s of h.sessions){
     output.append(el('p','sub',s.agent+' · expires '+new Date(s.until).toLocaleTimeString()))
     output.append(s.current?el('strong','','Current session'):action('Revoke device',()=>request('revoke',{id:s.id})))
    }
    output.append(el('h3','','Live studio ranking'))
    for(const t of inventory.filter(x=>h.insights.plays[x.key]).sort((a,b)=>h.insights.plays[b.key]-h.insights.plays[a.key]).slice(0,10))output.append(el('p','',t.title+' · '+h.insights.plays[t.key]))
    output.append(el('h3','','Recovery snapshots'),el('p','sub',h.backup.error?'Backup error':h.backup.dates.join(' · ')||'No snapshots yet'))
    timer=setTimeout(refresh,10000)
   }catch(e){status.textContent=e.message}
  }
  v.closest('dialog').addEventListener('close',()=>clearTimeout(timer),{once:true})
  refresh()
 }))
 if(counts){
  v.append(el('h3','','Studio activity'),el('p','sub',counts.listeners+' opted-in browsers · '+counts.live+' active in the last minute'))
  const popular=studio.songs.filter(t=>counts.plays[t.key]).sort((a,b)=>counts.plays[b.key]-counts.plays[a.key])
  for(const t of popular.slice(0,5))v.append(el('p','',t.title+' · '+counts.plays[t.key]+' starts'))
 }
 v.append(action('Refresh dashboard',async()=>{}),el('p','sub',studio.backup?.error?'Backup failed. Check drive permissions and hard-link support.':'Last recovery snapshot · '+(studio.backup?.dates.at(-1)||'No songs yet')))
 const banner=input('Home announcement','text',studio.banner)
 v.append(action('Update banner',()=>request('banner',{text:banner.value})))
 v.append(btn('Manage artists',()=>{
  v.replaceChildren(status)
  for(const previous of new Set(inventory.map(t=>t.artist))){
   const name=input(previous,'text',previous)
   v.append(action('Rename artist across all songs',()=>request('artist',{name:name.value,previous})))
  }
 }))
 v.append(btn(studio.room?"Manage room":"Listen Together",rooms))
 const edit=(t={})=>{
  v.replaceChildren(status)
  const fields=Object.fromEntries(['title','artist','album','genre','license'].map(k=>[k,input(k,'text',t[k])]))
  const offline=input('I authorize offline copies','checkbox');offline.checked=!!t.offline
  const file=t.id?null:input('Audio · MP3 or PCM WAV · 32 MiB','file')
  const release=input('Publish on this device’s local time (blank for now)','datetime-local')
  if(t.publishAt){
   const d=new Date(t.publishAt);release.value=new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,16)
  }
  const at=()=>release.value?new Date(release.value).getTime():0
  if(t.id)v.append(action('Update schedule',()=>request('schedule',{id:t.id,at:at()})))
  const rights=input('I have permission to share this recording','checkbox')
  if(t.id){
   const cover=input('Artwork · WebP, PNG or JPEG','file')
   cover.accept='image/webp,image/png,image/jpeg'
   const album=input('Apply to this artist’s entire album','checkbox')
   v.append(action('Set artwork',async()=>{
    const art=await optimizeCover(cover.files[0])
    if(!rights.checked||!art||!art.startsWith('data:image/webp;'))throw Error('Confirm artwork rights and select an image under 5 MB.')
    await request('art',{id:t.id,art,album:album.checked})
   }))
   if(t.art)v.append(action('Remove artwork',()=>request('art',{id:t.id,art:''})))
  }
  v.append(action('Save song',()=>{
   if(!rights.checked||file&&!file.files.length)throw Error('Confirm rights and choose a recording.')
   return request(t.id?'edit':'upload',{...Object.fromEntries(Object.entries(fields).map(([k,x])=>[k,x.value])),offline:offline.checked,publishAt:at(),id:t.id},file?.files[0])
  }))
 }
 v.append(btn('Upload song',()=>edit()),btn('Bulk upload',()=>{
  v.replaceChildren(status)
  const files=input('Choose up to 12 MP3 or WAV files','file')
  files.multiple=true;files.accept='.mp3,.wav'
  const drop=el('div','dropzone','Drop authorized audio here or use the file picker')
  drop.ondragover=e=>{e.preventDefault();drop.classList.add('drag')}
  drop.ondragleave=()=>drop.classList.remove('drag')
  drop.ondrop=e=>{
   e.preventDefault();drop.classList.remove('drag')
   files.files=e.dataTransfer.files;drop.textContent=files.files.length+' selected'
  }
  v.append(drop)
  const artist=input('Artist for all tracks'),album=input('Album'),license=input('License'),rights=input('I can share all selected files','checkbox')
  const completed=new Set()
  v.append(action('Start upload',async()=>{
   if(!rights.checked||!artist.value.trim()||!license.value.trim()||!files.files.length||files.files.length>12)throw Error('Choose 1–12 files and confirm artist, license and rights.')
   for(const file of files.files){
    if(completed.has(file))continue
    status.textContent='Uploading '+file.name
    const tags=await readMusicTags(file)
    try{await request('upload',{title:tags.title||file.name.replace(/\.[^.]+$/,''),artist:artist.value,album:album.value,genre:tags.genre,license:license.value},file)}
    catch(e){throw Error(completed.size+' saved. '+file.name+' · '+e.message)}
    completed.add(file)
   }
  }))
 }))
 for(const t of inventory)v.append(btn((t.publishAt>Date.now()?'Scheduled · '+new Date(t.publishAt).toLocaleString()+' · ':'Edit · ')+t.title,()=>edit(t)),btn('Delete · '+t.title,async()=>{
  if(confirm('Remove from the live catalog (recovery snapshots may retain it): '+t.title+' from this server?')){
   try{await request('delete',{id:t.id});await reload();render();dashboard({modal,el,btn,state,render,rooms})}catch(e){status.textContent=e.message}
  }
 }))
 for(const p of state.lists.filter(p=>p.keys.length&&p.keys.every(k=>studio.songs.some(t=>t.key===k))))
  v.append(action('Feature · '+p.name,()=>request('feature',{name:p.name,keys:p.keys})))
 for(const p of studio.featured)v.append(action('Unfeature · '+p.name,()=>request('feature',{name:p.name,keys:[]})))
}

export function studioPlays(audio,state,read,write){
 const ping=play=>{
  if(state.current?.source!=='upload'||audio.paused||!read('sharePlays',false))return
  let device=read('playDevice','')
  if(!device){device=crypto.randomUUID();write('playDevice',device)}
  request('listening',{device,key:state.current.key,play}).catch(()=>{})
 }
 audio.addEventListener('playing',()=>ping(true))
 setInterval(()=>ping(false),25000)
}
