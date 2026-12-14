export function periodKey(date=new Date()){
 return date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')
}
export function summary(log,prefix){
 const totals=new Map()
 for(const [month,items] of Object.entries(log)){
  if(!month.startsWith(prefix))continue
  for(const [key,x] of Object.entries(items)){
   const prev=totals.get(key)||{plays:0,seconds:0}
   totals.set(key,{...x,key,plays:prev.plays+x.plays,seconds:prev.seconds+x.seconds,last:Math.max(x.last,prev.last||0)})
  }
 }
 return [...totals.values()].sort((a,b)=>b.seconds-a.seconds)
}
export function garden({el,btn,read,write,state,audio,modal,render,collection,findTrack,playbackSettings}){
 const log=read('months',{})
 const themes=['Daylight','Plum','Petal','Midnight','Mood','Artwork']
 const mood=t=>/happy|dance|joy|pop/i.test(t?.genre+' '+t?.mood)?'Petal':/ambient|sleep|calm|lofi/i.test(t?.genre+' '+t?.mood)?'Midnight':'Plum'
 function paint(){
  const accent=read("accent","")
  if(/^#[a-f0-9]{6}$/i.test(accent))document.body.style.setProperty("--petal","color-mix(in srgb,"+accent+",white 48%)")
  else document.body.style.removeProperty("--petal")
  const theme=read('theme','Plum')
  document.body.dataset.theme=theme==='Mood'?mood(state.current):theme
 }
 paint()
 let last=0,elapsed=0
 function update(play=false){
  const t=state.current,now=performance.now()
  if(!t||t.source==='sequence')return
  const month=log[periodKey()]??={}
  const entry=month[t.key]??={plays:0,seconds:0,title:t.title,artist:t.artist}
  if(play){
   entry.plays++
   const day=new Date().getDate()
   entry.days??=[]
   if(!entry.days.includes(day))entry.days.push(day)
  }
  if(last&&!play)entry.seconds+=Math.min(5,(now-last)/1000)
  entry.last=Date.now()
  last=audio.paused?0:now
  if(play||audio.paused||now-elapsed>15000){elapsed=now;write('months',log)}
 }
 audio.addEventListener('playing',()=>{paint();last=performance.now()})
 audio.addEventListener('pause',()=>{last=0;write('months',log)})
 window.addEventListener('pagehide',()=>write('months',log))
 setInterval(()=>{if(!audio.paused&&!audio.seeking&&audio.readyState>=3)update()},1000)
 function memories(period=periodKey()){
  const v=modal('Mahawi Memories'),items=summary(log,period)
  const mins=Math.floor(items.reduce((n,t)=>n+t.seconds,0)/60)
  const plays=items.reduce((n,t)=>n+t.plays,0)
  const options=el('select')
  options.setAttribute('aria-label','Listening period')
  for(const p of new Set([periodKey(),...Object.keys(log).sort().reverse(),...Object.keys(log).map(k=>k.slice(0,4)),periodKey().slice(0,4),''])){
   const o=el('option','',p||'All time');o.value=p;o.selected=p===period;options.append(o)
  }
  options.onchange=()=>memories(options.value)
  const bed=el('div','bed')
  for(let i=0;i<Math.min(24,Math.floor(mins/10));i++)bed.append(el('i'))
  v.append(options,el('h3','',mins+' min · '+plays+' plays · '+items.length+' songs'),bed,el('p','sub','Your garden grows a tulip every 10 minutes. Listening stays on this device.'))
  for(const t of items.slice(0,10))v.append(el('p','',t.title+' · '+t.artist+' · '+Math.round(t.seconds/60)+' min'))
  const old=summary(log,'').filter(t=>t.last<Date.now()-30*86400000).map(t=>findTrack(t.key)).filter(Boolean)
  if(old.length)v.append(btn('Time capsule',()=>{document.getElementById('modal').close();collection('Time capsule',old)}))
  v.append(btn('Clear listening statistics',()=>{if(confirm('Clear listening statistics on this device?')){for(const k of Object.keys(log))delete log[k];write('months',log);memories()}}))
 }
 function settings(){
  const v=modal('Appearance'),row=el('div','chips')
  for(const name of themes)row.append(btn(name,()=>{write('theme',name);paint();settings()},read('theme','Plum')===name?'active':''))
  const controls=el('div','quick'),accent=el('input')
  accent.type='color';accent.value=read('accent','')||'#f962a8';accent.setAttribute('aria-label','Accent color')
  accent.oninput=()=>{write('accent',accent.value);paint()}
  controls.append(accent,btn('Reset accent',()=>{write('accent','');paint();settings()}))
  v.append(row,el('h3','','Accent color'),controls,el('h3','','Home sections'))
  for(const name of ['Welcome','From the studio','Featured','Recently played','Trending now','Discover artists','Explore playlists','Made for you','Based on your listening']){
   const l=el('label','switch',name),x=el('input')
   x.type='checkbox';x.checked=visible(name);x.onchange=()=>{write('show:'+name,x.checked);render()}
   l.prepend(x);v.append(l)
  }
  v.append(btn('Midnight & sleep timer',()=>{write('theme','Midnight');paint();playbackSettings()}))
 }
 const visible=name=>read('show:'+name,true)
 return {visible,paint,settings,memories,played:()=>update(true)}
}
