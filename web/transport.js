export function transport({audio,state,step,modal,btn,el,read,write}){
 let timer,deadline=0,fade=Number(read('fade',0)),tail,interval,volume
 audio.defaultPlaybackRate=audio.playbackRate=Number(read('speed',1))
 function stop(){
  if(!tail)return
  tail.pause();tail=null;clearInterval(interval);audio.volume=volume
 }
 audio.addEventListener('timeupdate',()=>{
  const left=(audio.duration-audio.currentTime)/audio.playbackRate
  if(state.following||!fade||tail||audio.paused||audio.seeking||!(left>0&&left<=fade)||audio.currentTime<fade||state.index+1>=state.queue.length||state.shuffle)return
  const next=state.queue[state.index+1]
  if(next.blocked||next.metadataOnly)return
  const old=state.current
  tail=new Audio(audio.src);tail.currentTime=audio.currentTime;tail.playbackRate=audio.playbackRate
  volume=audio.volume;tail.volume=0
  const copy=tail
  tail.play().then(()=>{
   if(tail!==copy||state.current!==old||audio.paused){copy.pause();if(copy===tail)stop();return}
   tail.volume=volume;audio.volume=0;step(1)
   const start=performance.now()
   interval=setInterval(()=>{
    const p=Math.min(1,(performance.now()-start)/(left*1000))
    tail.volume=volume*(1-p);audio.volume=volume*p
    if(p===1||audio.paused&&audio.readyState>=3)stop()
   },40)
  }).catch(()=>{if(copy===tail)stop()})
 })
 audio.addEventListener('playing',()=>{
  const s=navigator.mediaSession,t=state.current
  if(!s||!t)return
  s.metadata=new MediaMetadata({title:t.title,artist:t.artist,album:t.album||''})
  for(const [key,fn] of Object.entries({play:()=>audio.play(),pause:()=>audio.pause(),nexttrack:()=>step(1),previoustrack:()=>step(-1),seekto:e=>audio.currentTime=e.seekTime})){
   try{s.setActionHandler(key,fn)}catch{}
  }
 })
 return function settings(){
  const v=modal('Playback')
  for(const [label,values,current,change] of [
   ['Speed',[.5,.75,1,1.25,1.5,2],audio.playbackRate,x=>{audio.defaultPlaybackRate=audio.playbackRate=x;write('speed',x)}],
   ['Crossfade (seconds)',[0,2,4,6,8],fade,x=>{fade=x;write('fade',x)}],
   ['Sleep timer (minutes)',[0,5,15,30,45,60],deadline?Math.ceil((deadline-Date.now())/60000):0,x=>{
    clearTimeout(timer);deadline=x?Date.now()+x*60000:0
    if(x)timer=setTimeout(()=>{stop();window.dispatchEvent(new Event('mahawi-sleep'));audio.pause();deadline=0},x*60000)
   }]
  ]){
   const row=el('div','chips')
   for(const x of values)row.append(btn(String(x),()=>{change(x);settings()},x===current?'active':''))
   v.append(el('h3','',label),row)
  }
  if(deadline)v.append(el('p','',new Date(deadline).toLocaleTimeString()))
 }
}
