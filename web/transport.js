export function fadeGains(p,mode){
 const x=Math.max(0,Math.min(1,p))
 if(mode==='Equal power')return [Math.cos(x*Math.PI/2),Math.sin(x*Math.PI/2)]
 const y=mode==='Smooth'?x*x*(3-2*x):x
 return [1-y,y]
}
export function transport({audio,state,step,modal,btn,el,read,write}){
 let loopA=null,loopB=null,curve=read('fadeCurve','Equal power'),sleepVolume,sleepFade
 const resetLoop=()=>{loopA=null;loopB=null}
 audio.addEventListener('emptied',resetLoop)
 audio.addEventListener('timeupdate',()=>{
  if(loopB!==null&&audio.currentTime>=loopB&&!audio.paused&&!state.following)audio.currentTime=loopA
 })
 let timer,deadline=0,fade=Number(read('fade',0)),tail,interval,volume
 audio.defaultPlaybackRate=audio.playbackRate=Number(read('speed',1))
 function stop(){
  if(!tail)return
  tail.pause();tail=null;clearInterval(interval);audio.volume=volume
 }
 audio.addEventListener('timeupdate',()=>{
  const left=(audio.duration-audio.currentTime)/audio.playbackRate
  if(loopB!==null||sleepVolume!==undefined||state.following||!fade||tail||audio.paused||audio.seeking||!(left>0&&left<=fade)||audio.currentTime<fade||state.index+1>=state.queue.length||state.shuffle)return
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
    const [outgoing,incoming]=fadeGains(p,curve);tail.volume=volume*outgoing;audio.volume=volume*incoming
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
  const points=el('div','quick'),curves=el('div','quick')
  const show=x=>x===null?'—':x.toFixed(1)+'s'
  const msg=el('p','sub')
  if(state.current&&!state.following){
   points.append(btn('A · '+show(loopA),()=>{loopA=audio.currentTime;loopB=null;settings()}),
    btn('B · '+show(loopB),()=>{if(loopA===null||audio.currentTime<loopA+.5){msg.textContent='Set A first, then move at least half a second forward.';return}loopB=audio.currentTime;audio.currentTime=loopA;settings()}),
    btn('Clear loop',()=>{resetLoop();settings()}))
   v.append(el('h3','','Repeat a section'),points,msg)
  }
  for(const mode of ['Linear','Smooth','Equal power'])curves.append(btn(mode,()=>{curve=mode;write('fadeCurve',mode);settings()},curve===mode?'active':''))
  v.append(el('h3','','Fade curve'),curves)
  const sleep=el('label','switch','Sleep Journey · soften the last minute'),toggle=el('input')
  toggle.type='checkbox';toggle.checked=read('sleepJourney',true)
  toggle.onchange=()=>write('sleepJourney',toggle.checked)
  sleep.prepend(toggle);v.append(sleep)
  for(const [label,values,current,change] of [
   ['Speed',[.5,.75,1,1.25,1.5,2],audio.playbackRate,x=>{audio.defaultPlaybackRate=audio.playbackRate=x;write('speed',x)}],
   ['Crossfade (seconds)',[0,2,4,6,8],fade,x=>{fade=x;write('fade',x)}],
   ['Sleep timer (minutes)',[0,5,15,30,45,60],deadline?Math.ceil((deadline-Date.now())/60000):0,x=>{
    clearTimeout(timer);clearInterval(sleepFade)
    if(sleepVolume!==undefined)audio.volume=sleepVolume
    sleepVolume=undefined;deadline=x?Date.now()+x*60000:0
    if(x){
     sleepFade=setInterval(()=>{
      if(!read('sleepJourney',true)){
       if(sleepVolume!==undefined)audio.volume=sleepVolume
       sleepVolume=undefined;return
      }
      const left=deadline-Date.now()
      if(left>60000)return
      stop();sleepVolume??=audio.volume;audio.volume=sleepVolume*Math.max(0,left/60000)
     },500)
     timer=setTimeout(()=>{
      clearInterval(sleepFade);stop();window.dispatchEvent(new Event('mahawi-sleep'));audio.pause()
      if(sleepVolume!==undefined)audio.volume=sleepVolume
      sleepVolume=undefined;deadline=0
     },x*60000)
    }
   }]
  ]){
   const row=el('div','chips')
   for(const x of values)row.append(btn(String(x),()=>{change(x);settings()},x===current?'active':''))
   v.append(el('h3','',label),row)
  }
  const bitrate=el('select');bitrate.setAttribute('aria-label','Personal server quality')
  for(const rate of [0,96,128,192,256,320]){
   const o=el('option','',rate?rate+' kbps':'Server default')
   o.value=rate;o.selected=rate===read('personalQuality',0);bitrate.append(o)
  }
  bitrate.onchange=()=>write('personalQuality',Number(bitrate.value))
  v.append(el('h3','','Personal server quality'),bitrate,el('p','sub','Requested on the next Navidrome track if supported. Other sources use their original stream.'))
  if(deadline)v.append(el('p','',new Date(deadline).toLocaleTimeString()))
 }
}
