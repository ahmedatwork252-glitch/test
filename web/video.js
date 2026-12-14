import {lyricsPanel} from './song-lyrics.js'
import {request,studio,reload} from './studio.js'
export async function video(ui){
 const {modal,el,btn,audio,settings}=ui
 const root=modal('YouTube'),q=el('input'),results=el('div'),player=el('div')
 root.classList.add('settingsPage')
 const back=btn('‹ Settings',settings,'back-link')
 const status=el('p','sub','Checking YouTube access…')
 status.setAttribute('role','status')
 root.append(back,status)
 q.placeholder='Search YouTube'
 q.setAttribute('aria-label','Search YouTube')
 q.maxLength=120
 const stop=()=>player.replaceChildren()
 const controller=new AbortController()
 const options={signal:controller.signal}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()},options)
 window.addEventListener('offline',stop,options)
 window.addEventListener('mahawi-sleep',stop,options)
 window.addEventListener('pagehide',stop,options)
 audio.addEventListener('play',stop,options)
 root.closest('dialog').addEventListener('close',()=>{stop();controller.abort()},{once:true})
 function play(t){
  if(!navigator.onLine||document.hidden)return
  audio.pause()
  const frame=el('iframe')
  frame.title=t.title
  frame.src='https://www.youtube.com/embed/'+t.id+'?playsinline=1'
  frame.allowFullscreen=true
  frame.style.cssText='width:100%;min-width:200px;height:max(200px,30vh);border:none'
  player.replaceChildren(frame)
  frame.scrollIntoView({block:'center'})
  const observer=new IntersectionObserver(([entry])=>{
   if(!frame.isConnected||entry.intersectionRatio<.5){frame.remove();observer.disconnect()}
  },{threshold:.5})
  observer.observe(frame)
 }
 if(ui.selected){
  status.textContent=ui.selected.title+' · '+ui.selected.channel
  root.append(player)
  play(ui.selected)
  if(ui.selected.artistName){
   let enabled=true
   try{enabled=localStorage.getItem('mp8:autoLyrics')!=='false'}catch{}
   lyricsPanel(root,{title:ui.selected.song,artist:ui.selected.artistName},null,el,enabled)
  }
  return
 }
 const active=()=>status.isConnected&&root.closest('dialog')?.open
 function errorText(e){
  return ({403:'Search is private on this server.',429:'Search limit reached. Check the YouTube quota or try later.',502:'Google rejected the request. Check the key and enable YouTube Data API v3.',503:'YouTube search needs a saved API key.'})[e.status]||'Unable to reach YouTube. Check the connection and retry.'
 }
 async function search(){
  if(!q.value.trim()||!navigator.onLine){results.textContent='Go online and enter a song or artist.';return}
  stop();results.textContent='Searching…';go.disabled=true
  try{
   const videos=await request('youtube',{query:q.value.trim()})
   results.replaceChildren(...videos.map(t=>btn(t.title+' · '+t.artist,()=>play(t))))
   if(!videos.length)results.textContent='No embeddable results.'
  }catch(e){results.textContent=errorText(e)}finally{go.disabled=false}
 }
 const go=btn('Search YouTube',search,'primary')
 q.onkeydown=e=>{if(e.key==='Enter'&&!go.disabled)search()}
 try{
  await reload()
  if(!active())return
  if(studio.owner){
   const saved=await request('youtube-settings')
   if(!active())return
   status.textContent=saved.environment?'Using server environment key':saved.configured?'YouTube key saved on server':'Add your YouTube Data API v3 key'
   const label=el('label','field','YouTube API key'),key=el('input')
   root.closest('dialog').addEventListener('close',()=>{key.value=''},{once:true})
   key.type='password';key.autocomplete='new-password';key.maxLength=256;key.spellcheck=false
   key.placeholder=saved.configured?'Leave blank to keep the saved key':'Paste your key here'
   label.append(key)
   const help=el('p','sub','Stored encrypted on this server. Restrict this key to YouTube Data API v3. ')
   const link=el('a','','Open Google Cloud')
   link.href='https://console.cloud.google.com/apis/library/youtube.googleapis.com'
   link.target='_blank';link.rel='noopener noreferrer';help.append(link)
   const share=el('label','switch','Allow anyone with server access to use my YouTube search quota')
   const shared=el('input');shared.type='checkbox';shared.checked=saved.shared;share.prepend(shared)
   const controls=el('div','quick')
   const action=(title,fn,style)=>btn(title,async e=>{
    const b=e.currentTarget;b.disabled=true
    try{await fn()}catch(err){status.textContent=errorText(err)}
    finally{b.disabled=false;if(active())status.scrollIntoView({block:'nearest'})}
   },style)
   const update=async data=>{
    await request('youtube-settings',data)
    key.value=''
    if(active()){await video({...ui,query:null});ui.render?.()}
   }
   controls.append(action(saved.configured?'Save changes':'Save YouTube key',async()=>{
    const value=key.value.trim()
    if((!value&&!saved.configured)||(value&&!/^[a-zA-Z0-9_-]{20,256}$/.test(value))){
     status.textContent='Check the API key for spaces or missing characters.';return
    }
    await update({action:'save',key:value,shared:shared.checked})
   },'primary'))
   if(saved.configured)controls.append(action('Test saved key',async()=>{
    await request('youtube',{query:'music'})
    status.textContent='YouTube search connection verified.'
   }),action('Disconnect YouTube',async()=>{
    if(confirm('Remove the saved YouTube key and disable YouTube search?'))await update({action:'remove'})
   }))
   if(!saved.configured){root.append(label,help,share,controls);return}
   const details=el('details')
   details.append(el('summary','','API key & sharing'),label,help,share,controls)
   root.append(details)
  }else status.textContent='Online only · YouTube'
  root.append(q,go,player,results)
  if(ui.query){q.value=ui.query;await search()}
 }catch(e){status.textContent=errorText(e)}
}
