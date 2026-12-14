import {music_control,videoDevice,parsePlayback} from './playback.js'
import {lyricsPanel} from './song-lyrics.js'

let pending
function iframeAPI(){
 if(window.YT?.Player)return Promise.resolve(window.YT)
 if(!pending)pending=new Promise((resolve,reject)=>{
  const api=document.createElement('script')
  const timeout=setTimeout(fail,12000)
  function fail(){
   clearTimeout(timeout);api.remove();pending=null;reject(Error('Video controls unavailable'))
  }
  window.onYouTubeIframeAPIReady=()=>{clearTimeout(timeout);resolve(window.YT)}
  api.src='https://www.youtube.com/iframe_api'
  api.onerror=fail
  document.head.append(api)
 })
 return pending
}

export function glassPlayer({modal,el,btn,audio,selected,queue=[]}){
 if(!navigator.onLine||document.hidden)return
 const allowed=t=>t&&typeof t.id==='string'&&/^[\w-]{11}$/.test(t.id)
 if(!allowed(selected))return
 const items=Array.from(new Map([...queue,selected].filter(allowed).map(t=>[t.id,t])).values())
 let startRequested=true
 let index=items.findIndex(t=>t.id===selected.id),player,device,visible=false,ready=false,dead=false,recognizer
 const root=modal('YouTube'),dialog=root.closest('dialog')
 root.classList.add('videoGlass')
 const title=el('strong','videoTitle'),screen=el('div','ytScreen'),frame=el('iframe')
 const label=el('p','videoStatus','Opening video…'),caption=el('div')
 label.setAttribute('role','status')
 // The original video and native YouTube controls occupy the whole viewport.
 frame.id="mahawi-youtube-player"
 frame.title=selected.title
 frame.allow="autoplay; encrypted-media; picture-in-picture 'none'; fullscreen; web-share"
 frame.allowFullscreen=true
 frame.referrerPolicy='strict-origin-when-cross-origin'
 frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-presentation allow-forms allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation')
 const parameters=new URLSearchParams({enablejsapi:1,origin:location.origin,playsinline:1,controls:1})
 frame.src='https://www.youtube.com/embed/'+selected.id+'?'+parameters
 screen.append(frame)
 const controls=el('div','videoTransport')
 const button=(text,action)=>btn(text,()=>run({action}))
 const prev=button('Previous','previous'),toggle=button('Play','resume'),next=button('Next','next')
 const volume=el('input')
 volume.type='range';volume.min=0;volume.max=100;volume.value=100;volume.setAttribute('aria-label','Video volume')
 volume.oninput=()=>run({action:'volume',value:+volume.value})
 controls.append(prev,toggle,next,volume)
 const command=el('form','videoCommand'),input=el('input'),send=el('button','','Send')
 input.placeholder='TULIP · Pause, next, volume 40…';input.setAttribute('aria-label','Video command')
 input.maxLength=80
 command.onsubmit=e=>{e.preventDefault();run(parsePlayback(input.value));input.value=''}
 command.append(input,send)
 const Speech=window.SpeechRecognition||window.webkitSpeechRecognition
 if(Speech)command.append(btn('Talk',()=>{
  if(recognizer||!confirm('Your browser may process microphone audio. Listen for one playback command?'))return
  const rec=recognizer=new Speech()
  let language
  try{language=JSON.parse(localStorage.getItem('mp8:voiceSettings'))?.language}catch{}
  rec.lang=({en:'en-US',so:'so-SO',ar:'ar-SA'})[language]||document.documentElement.lang||navigator.language
  rec.onresult=e=>{if(!dead)run(parsePlayback(e.results[0][0].transcript))}
  rec.onerror=()=>{label.textContent='Voice unavailable. Type a command instead.'}
  rec.onend=()=>{recognizer=null}
  try{rec.start();label.textContent='Listening…'}catch{recognizer=null;label.textContent='Microphone unavailable.'}
 }))
 root.append(title,screen,controls,command,label,caption)
 const listeners=new AbortController(),options={signal:listeners.signal}
 const active=()=>!dead&&screen.isConnected&&dialog.open
 function capabilities(){
  prev.disabled=!ready||!index;next.disabled=!ready||index===items.length-1
  volume.disabled=toggle.disabled=!ready
 }
 function select(){
  const t=items[index]
  frame.title=t.title
  title.textContent=t.title+' · '+(t.channel||t.artist)
  capabilities()
  caption.replaceChildren()
  if(t.artistName){
   let enabled=true
   try{enabled=localStorage.getItem('mp8:autoLyrics')!=='false'}catch{}
   lyricsPanel(caption,{title:t.song,artist:t.artistName},null,el,enabled)
  }
 }
 function change(dir){
  if(!items[index+dir]||!active()||!visible||document.hidden)return false
  index+=dir;select()
  player.loadVideoById(items[index].id)
  return true
 }
 async function run(cmd){
  if(!active())return
  if(!ready||!visible||document.hidden){label.textContent='Keep the video visible. Use the built-in player controls.';return}
  if(!cmd||cmd.action==='play_song'){label.textContent='Try play, pause, next, previous, mute or volume 50.';return}
  startRequested=false
  try{
   const message=await music_control(cmd,device)
   if(!active())return
   if(cmd.action==='volume'||cmd.action==='adjust')volume.value=player.getVolume()
   if(!['pause','resume','previous','next'].includes(cmd.action))label.textContent=message
  }catch{if(active())label.textContent='Use the controls inside YouTube.'}
 }
 function playback(playing){
  toggle.textContent=playing?'Pause':'Play'
  toggle.onclick=()=>run({action:playing?'pause':'resume'})
 }
 function dispose(){
  if(dead)return
  dead=true;listeners.abort();observer.disconnect();changes.disconnect()
  recognizer?.abort()
  clearTimeout(timer)
  try{player?.destroy()}finally{frame.remove()}
 }
 function close(){if(active())dialog.close();dispose()}
 function startVisible(){
  if(!startRequested||!ready||!visible||!active()||document.hidden)return
  startRequested=false
  player.playVideo()
 }
 const observer=new IntersectionObserver(([entry])=>{
  const wasVisible=visible
  visible=entry.intersectionRatio>=.5
  if(wasVisible&&!visible&&!ready){close();return}
  if(!visible&&ready)player.pauseVideo()
  else startVisible()
 },{threshold:.5})
 const changes=new MutationObserver(()=>{if(!active())dispose()})
 changes.observe(root,{childList:true})
 observer.observe(screen)
 dialog.addEventListener('close',dispose,options)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)close()},options)
 for(const event of ['offline','pagehide','mahawi-sleep'])window.addEventListener(event,close,options)
 audio.pause();audio.addEventListener('playing',close,options)
 select()
 const timer=setTimeout(()=>{if(active()&&!ready)label.textContent='Use the controls inside YouTube to play.'},12000)
 iframeAPI().then(YT=>{
  if(!active())return
  player=new YT.Player(frame,{
   events:{
    onReady:e=>{
     if(!active())return
     player=e.target;device=videoDevice(player,change);ready=true;clearTimeout(timer)
     volume.value=player.getVolume();capabilities()
     label.textContent='Ready · press Play'
     startVisible()
    },
    onStateChange:e=>{
     if(!active())return
     const playing=e.data===1
     if(playing&&(!visible||document.hidden)){e.target.pauseVideo();return}
     if(playing)startRequested=false
     playback(playing)
     if(ready)volume.value=e.target.getVolume()
     label.textContent=({0:'Ended',1:'Playing',2:'Paused',3:'Buffering…',5:'Ready'})[e.data]||'Press Play'
    },
    onAutoplayBlocked:()=>{label.textContent='Press Play to start the video.'},
    onError:()=>{playback(false);label.textContent='This video cannot play here. Try another result.'}
   }
  })
 }).catch(()=>{if(active())label.textContent='Use the controls inside the YouTube player.'})
}
