import {glassPlayer} from './glass-player.js'
import {request,studio,reload} from './studio.js'
import {credit} from './credits.js'
import {fold} from './catalog-v4.js'
import {lyricCandidate} from './video-karaoke.js'
import {openKaraoke} from './playback.js'

const sources=['local','upload','navidrome','audius','commons']
export function discMatches(song,tracks){
 const title=fold(song?.title),artist=fold(song?.artist)
 if(!title||!artist||artist==='unknown artist')return []
 const matches=tracks.filter(t=>t?.key&&sources.includes(t.source)&&!t.metadataOnly&&!t.blocked&&
  fold(t.title)===title&&fold(t.artist)===artist)
 return matches.sort((a,b)=>sources.indexOf(a.source)-sources.indexOf(b.source))
}

// Use YouTube for discovery only. The audio player receives an independent recording.
async function findAudio(ui){
 const {modal,el,btn,selected,library,searchAudio,playTrack}=ui
 const track=selected.channel?selected:credit(selected)
 const song=lyricCandidate(track)
 const root=modal('Play on disc'),dialog=root.closest('dialog')
 const status=el('p','sub','Checking your music…'),choices=el('div','quick')
 status.setAttribute('role','status')
 root.append(el('strong','',song?song.title+' · '+song.artist:track.title),status,choices)
 const active=()=>status.isConnected&&dialog.open
 const controller=new AbortController()
 const cancel=()=>controller.abort()
 dialog.addEventListener('close',cancel,{once:true})
 const pool=library()
 let matches=discMatches(song,pool),unavailable=false
 if(!matches.length&&song&&fold(song.title)&&fold(song.artist)&&fold(song.artist)!=='unknown artist'){
  status.textContent='Looking for a separate audio recording on Audius…'
  try{matches=discMatches(song,await searchAudio(song,controller.signal))}
  catch{unavailable=true}
 }
 dialog.removeEventListener('close',cancel)
 if(!active()||controller.signal.aborted)return
 async function start(t){
  if(!active())return
  const queue=new Map([[t.key,t]])
  for(const row of ui.queue||[]){
   if(row.id===selected.id)continue
   const next=discMatches(lyricCandidate(row.channel?row:credit(row)),pool)
   if(next.length===1)queue.set(next[0].key,next[0])
  }
  dialog.close()
  const playing=playTrack(t,[...queue.values()])
  openKaraoke()
  if(!await playing&&document.getElementById('fullLyricsArt').dataset.track===t.key&&ui.audio.paused){
   document.getElementById('discSource').textContent='Playback unavailable · tap Play to retry'
  }
 }
 if(matches.length===1)return start(matches[0])
 status.textContent=matches.length?'Choose a recording to play.':
  unavailable?'No library match. Audius is unavailable.':
  !song?'Artist unconfirmed. Search with the song and singer.':
  'No matching audio found. Import a copy you own or search for another recording.'
 for(const t of matches)choices.append(btn([t.source,t.album,t.duration?Math.round(t.duration)+'s':''].filter(Boolean).join(' · '),()=>start(t),'primary'))
 choices.append(btn('Search music',()=>{dialog.close();ui.findSong(song||{title:track.title})}))
 // Only a deliberate video action can mount the visible iframe.
 choices.append(btn('Watch YouTube video',()=>glassPlayer(ui)))
}

export async function video(ui){
 if(ui.selected)return findAudio(ui)
 const {modal,el,btn,settings}=ui
 const root=modal('YouTube'),q=el('input'),results=el('div')
 root.classList.add('settingsPage')
 const back=btn('‹ Settings',settings,'back-link')
 const status=el('p','sub','Checking YouTube access…')
 status.setAttribute('role','status')
 root.append(back,status)
 q.placeholder='Search YouTube'
 q.setAttribute('aria-label','Search YouTube')
 q.maxLength=120
 const active=()=>status.isConnected&&root.closest('dialog')?.open
 function errorText(e){
  return ({403:'Search is private on this server.',429:'Search limit reached. Check the YouTube quota or try later.',502:'Google rejected the request. Check the key and enable YouTube Data API v3.',503:'YouTube search needs a saved API key.'})[e.status]||'Unable to reach YouTube. Check the connection and retry.'
 }
 async function search(){
  if(!q.value.trim()||!navigator.onLine){results.textContent='Go online and enter a song or artist.';return}
  results.textContent='Searching…';go.disabled=true
  try{
   const videos=await request('youtube',{query:q.value.trim()})
   results.replaceChildren(...videos.map(t=>btn(t.title+' · '+t.artist,()=>findAudio({...ui,selected:t,queue:videos}))))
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
  root.append(q,go,results)
  if(ui.query){q.value=ui.query;await search()}
 }catch(e){status.textContent=errorText(e)}
}
