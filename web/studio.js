import {optimizeCover,readMusicTags} from './local-tags-v8.js'
export const studio={songs:[],featured:[],owner:false}
export async function request(action,data,file){
 const headers={'X-Mahawi':'1','X-Mahawi-Origin':location.origin}
 if(data&&studio.previewProof)headers['X-Mahawi-Preview']=studio.previewProof
 if(file)headers['X-Tags']=encodeURIComponent(JSON.stringify(data))
 const options=data?{method:'POST',headers,body:file||JSON.stringify(data)}:{}
 const r=await fetch('/api/'+action,{...options,signal:AbortSignal.timeout(file?180000:12000)})
 if(r.status===403&&action!=='dj-link'&&!action.startsWith('room/'))studio.owner=false
 if(action==='login'&&r.status===403){
  const reason=r.headers.get('X-Mahawi-Login')
  if(reason==='origin')throw Error('Could not verify the browser address. Open the private link in a full browser tab, outside the editor preview. Check that port 8080 uses HTTP.')
  if(data.link)throw Error('This owner link expired, was already used, or needs a fresh authenticator code. Press Enter in the server terminal for a new link.')
  if(reason==='credentials')throw Error(studio.otpRequired?'Check the current password and use a fresh six-digit authenticator code.':'Check your server owner password.')
  throw Error('Sign-in blocked. Open the current server URL in a new tab and check your GitHub sign-in if using Codespaces.')
 }
 if(r.status===409&&action==='upload')throw Error('An identical audio file is already in this studio.')
 if(!r.ok)throw Object.assign(Error(({403:'Access denied or session expired',409:'That name or room is already in use',410:'Room expired or closed',413:'Storage or file limit reached',415:'Use PCM WAV or MP3',429:'Please wait a minute'})[r.status]||'Request failed. Check the server and your entries.'),{status:r.status})
 return r.json()
}
export async function reload(){
 Object.assign(studio,await request('catalog'))
}
export function studioSettings(ui,page='music'){
 const {modal,el,btn,state,render,rooms,settings}=ui
 const v=modal(!studio.owner?'Connect this browser':({music:'Shared music',home:'Home highlights',storage:'Storage & devices'})[page])
 v.classList.add('settingsPage')
 const back=btn('‹ Settings',settings,'back-link')
 v.append(back)
 const status=el('p','sub')
 v.append(status)
 const action=(label,fn)=>btn(label,async e=>{
  const b=e.currentTarget;b.disabled=true
  try{await fn();await reload()
   if(label==='Sign in'&&!studio.owner)throw Error('Login accepted but the session cookie was missing. Open the server directly in a new tab and allow site cookies.')
   render();studio.owner?studioSettings(ui,page):settings()}
  catch(error){status.textContent=error.message;b.disabled=false;status.scrollIntoView()}
 })
 const input=(name,type='text',value='')=>{
  const label=el('label','field',name),x=el('input')
  x.type=type;x.value=value;label.append(x);v.append(label);return x
 }
 if(!studio.owner&&studio.linkLogin===undefined){
  status.textContent='Checking studio access…'
  reload().then(()=>{
   if(!status.isConnected)return
   if(studio.linkLogin===undefined)status.textContent='Update the server and refresh this page.'
   else studioSettings(ui,page)
  }).catch(()=>{status.textContent='Reconnect to the studio and try again.'})
  return
 }
 if(!studio.owner&&studio.linkLogin){
  v.append(el('p','','This browser is in listener mode.'),el('p','sub','To manage the studio, open the private owner link from your server terminal. Press Enter there for a fresh link.'))
  return
 }
 if(!studio.owner){
  const password=input('Owner password','password')
  password.autocomplete='off'
  const otp=studio.otpRequired===false?null:input('Authenticator code','text')
  if(otp){otp.inputMode='numeric';otp.autocomplete='one-time-code';otp.maxLength=6}
  else v.append(el('p','sub','No authenticator code required.'))
  const login=action('Sign in',async()=>{
   const value=password.value
   if(!value)throw Error('Enter your owner password.')
   if(otp&&studio.otpRequired&&!/^\d{6}$/.test(otp.value.trim()))throw Error('Enter the six-digit code from your authenticator app.')
   await request('login',{password:value,otp:otp?.value.trim()||''})
  })
  for(const field of [password,otp])if(field)field.onkeydown=e=>{if(e.key==='Enter')login.click()}
  v.append(login)
  return
 }

 const inventory=studio.inventory||studio.songs
 if(page==='storage'){
 const usage=inventory.reduce((n,t)=>n+t.size,0)
 const meter=el('progress')
 meter.value=usage;meter.max=1024**3;meter.setAttribute('aria-label','Studio storage')
 v.append(meter)
 v.append(el('p','', (usage/1048576).toFixed(2)+' / 1024 MiB'),action('Sign out',()=>request('logout',{})))
 const counts=studio.insights
 v.append(btn('Server & sessions',()=>{
  v.replaceChildren(back,status)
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
 v.append(action('Refresh storage',async()=>{}),el('p','sub',studio.backup?.error?'Backup failed. Check drive permissions and hard-link support.':'Last recovery snapshot · '+(studio.backup?.dates.at(-1)||'No songs yet')))
  return
 }
 if(page==='home'){
 const banner=input('Home announcement','text',studio.banner)
 v.append(action('Update banner',()=>request('banner',{text:banner.value})))
 v.append(el('h3','','Featured playlists'),el('p','sub','Only playlists made entirely from shared songs can appear here.'))
 for(const p of state.lists.filter(p=>p.keys.length&&p.keys.every(k=>studio.songs.some(t=>t.key===k))))
  v.append(action('Feature · '+p.name,()=>request('feature',{name:p.name,keys:p.keys})))
 for(const p of studio.featured)v.append(action('Unfeature · '+p.name,()=>request('feature',{name:p.name,keys:[]})))
 return
 }
 v.append(btn('Manage artists',()=>{
  v.replaceChildren(btn('‹ Shared music',()=>studioSettings(ui),'back-link'),status)
  for(const previous of new Set(inventory.map(t=>t.artist))){
   const name=input(previous,'text',previous)
   v.append(action('Rename artist across all songs',()=>request('artist',{name:name.value,previous})))
  }
 }))
 v.append(btn(studio.room?"Manage room":"Listen Together",()=>rooms('jam')))
 const edit=(t={})=>{
  v.replaceChildren(btn('‹ Shared music',()=>studioSettings(ui),'back-link'),status)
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
  v.replaceChildren(btn('‹ Shared music',()=>studioSettings(ui),'back-link'),status)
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
   try{await request('delete',{id:t.id});await reload();render();studio.owner?studioSettings(ui,page):settings()}catch(e){status.textContent=e.message}
  }
 }))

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

export async function aiSettings(ui){
 const {modal,el,btn}=ui
 const v=modal('AI settings')
 v.classList.add('settingsPage','aiPage')
 v.append(btn('‹ Settings',ui.settings,'back-link'),el('h3','','Gemini DJ'))
 const status=el('p','sub','Loading settings…')
 status.setAttribute('role','status')
 v.append(status)
 const field=(text,x)=>{const label=el('label','field',text);label.append(x);v.append(label);return x}
 const action=(name,fn,style)=>btn(name,async e=>{
  const b=e.currentTarget;b.disabled=true
  try{await fn()}catch(err){status.textContent=err.message;status.scrollIntoView()}
  finally{b.disabled=false}
 },style)
 try{
  await reload()
  if(!status.isConnected)return
  if(!studio.owner){
   status.textContent=studio.gemini?'Gemini is available on this browser.':'Local song suggestions are available.'
   v.append(btn('Open Mahawi',ui.openDJ,'primary'),el('p','sub',studio.linkLogin?'To save or change the shared API key, open your private link from the server terminal and return to AI settings.':'Connect your browser to manage the shared key.'))
   if(!studio.linkLogin)v.append(btn('Connect this browser',()=>studioSettings(ui)))
   return
  }
  const s=await request('dj-settings')
  if(!status.isConnected)return
  status.textContent=(s.environment?'Server environment key':s.configured?'Key saved on server':'No key saved')+' · '+s.used+' / '+s.cap+' requests today (UTC)'
  const help=el('p','sub','Saved encrypted on this server across restarts. Use an unbilled project. ')
  const link=el('a','','Get a key from Google AI Studio')
  link.href='https://aistudio.google.com/apikey';link.target='_blank';link.rel='noopener noreferrer'
  help.append(link);v.append(help)
  const key=field('Gemini API key',el('input'))
  v.closest('dialog').addEventListener('close',()=>{key.value=''},{once:true})
  key.type='password';key.autocomplete='new-password';key.maxLength=256
  key.placeholder=s.configured?'Leave blank to keep the current key':'Paste your Google AI Studio key'
  key.spellcheck=false
  const mode=field('Who can use Gemini?',el('select'))
  for(const [value,name] of [['owner','Owner only'],['invite','Owner and paired browsers'],['all','Everyone with server access'],['off','Off']]){
   mode.add(new Option(name,value))
  }
  mode.value=s.mode
  const cap=field('Shared daily request limit (1–500)',el('input'))
  cap.type='number';cap.min=1;cap.max=500;cap.value=s.cap
  const refresh=async()=>{if(status.isConnected)await aiSettings(ui)}
  const controls=el('div','quick')
  controls.append(action('Save AI settings',async()=>{
   if(mode.value==='all'&&s.mode!=='all'&&!confirm('Anyone who can reach this server can spend your shared quota. Allow everyone?'))return
   const data={action:'save',key:key.value.trim(),mode:mode.value,cap:cap.valueAsNumber}
   if(!data.key&&!s.configured&&data.mode!=='off')throw Error('Paste your Gemini API key first.')
   if(data.key&&!/^[a-zA-Z0-9_.-]{16,256}$/.test(data.key))throw Error('Check the key for spaces or missing characters.')
   if(!Number.isInteger(data.cap)||data.cap<1||data.cap>500)throw Error('Choose a whole number from 1 to 500.')
   await request('dj-settings',data)
   key.value=''
   if(status.isConnected)await refresh()
  },'primary'))
  if(s.configured&&s.mode!=='off')controls.append(action('Test saved connection',async()=>{
   const {ok}=await request('dj-test',{})
   await refresh()
   if(v.classList.contains('aiPage')&&v.querySelector('[role=status]'))v.querySelector('[role=status]').prepend(ok?'Connection verified. ':'Test failed. Check key, quota and network. ')
  }))
  if(s.configured)controls.append(action('Disconnect',async()=>{
   if(!confirm('Remove the saved key, disable Gemini and forget paired browsers? Environment keys must be removed separately.'))return
   key.value='';await request('dj-settings',{action:'remove'});await refresh()
  }))
  v.append(controls)
  if(s.mode==='invite'&&s.configured){
   const output=el('p','sub','One use within 10 minutes. A new code replaces the previous one. Pairing lasts 30 days.')
   v.append(action('Create pairing code',async()=>{
    const {code}=await request('dj-settings',{action:'invite'})
    output.textContent='On the other browser open Mahawi → Pair browser. Code '+code
   }),output)
  }
  for(const d of s.devices)v.append(action('Revoke '+d.id+' · expires '+new Date(d.until).toLocaleDateString(),async()=>{
   await request('dj-settings',{action:'revoke',id:d.id});await refresh()
  }))
  v.append(el('p','sub','Tests and failed requests count toward the daily limit. Select Gemini DJ in Mahawi to share your request and song metadata.'),btn('Open Mahawi',ui.openDJ))
 }catch(err){status.textContent=err.message}
}
