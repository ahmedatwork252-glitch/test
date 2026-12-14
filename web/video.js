import {request} from './studio.js'
export function video({modal,el,btn,audio}){
 const root=modal('YouTube'),q=el('input'),results=el('div'),player=el('div')
 q.placeholder='Search YouTube'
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
 root.append(q,btn('Search YouTube',async()=>{
  stop();results.textContent='Searching…'
  try{
   const videos=await request('youtube',{query:q.value})
   results.replaceChildren(...videos.map(t=>btn(t.title+' · '+t.artist,()=>play(t))))
   if(!videos.length)results.textContent='No embeddable results.'
  }catch{results.textContent='YouTube search unavailable. Requires an online server with a configured Data API key.'}
 }),player,results)
}
