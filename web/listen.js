import {invitation} from './invite.js'
import {request,studio,reload} from './studio.js'
export function listen({modal,btn,el,audio,state,playTrack,notice,saveState,render}){
 let snapshot="",current,timer,busy=false,box,dirty=false,following=false
 const call=(action,data={})=>request('room/'+action,{member:current?.member,code:current?.code,...data})
 function stop(){
  if(following)audio.pause()
  clearInterval(timer);current=null;state.following=following=false;dirty=false
  audio.playbackRate=audio.defaultPlaybackRate
 }
 window.addEventListener('mahawi-sleep',()=>{
  if(following){call('leave').catch(()=>{});stop()}
 })
 function show(){
  if(!box?.isConnected||!current)return
  const signature=JSON.stringify([current.people,current.events,current.permissions,current.playlist,current.guests])
  if(snapshot===signature)return
  snapshot=signature
  const action=(name,op,data)=>btn(name,async()=>{
   try{await call(op,data);await tick()}catch(e){box.prepend(el('p','sub',e.message))}
  })
  box.replaceChildren(el('p','','Owner • '+current.people.join(' • ')))
  if(current.host){
   const controls=el('div','quick')
   for(const [feature,on] of Object.entries(current.permissions))controls.append(action((on?'Disable ':'Enable ')+feature,'permissions',{feature,enabled:!on}))
   box.append(controls)
   for(const p of current.guests){
    const row=el('div','quick')
    row.append(el('b','',p.name),action('Remove','remove',{id:p.id}),action('Block for room','block',{id:p.id}))
    box.append(row)
   }
  }
  const tracks=[]
  for(const entry of current.playlist){
   const t=studio.songs.find(s=>s.key===entry.key)
   if(!t)continue
   tracks.push(t)
   const row=el('div','quick')
   row.append(el('span','',t.title+' · '+entry.count))
   if(current.permissions.vote||current.host)row.append(action(entry.voted?'Undo vote':'Vote','vote',{key:t.key}))
   if(current.host)row.append(btn('Play',()=>playTrack(t,tracks)),action('Remove song','drop',{key:t.key}))
   box.append(row)
  }
  if(tracks.length)box.append(btn('Save Our Playlist',e=>{
   state.lists.push({name:'Our Playlist',id:crypto.randomUUID(),keys:tracks.map(t=>t.key),tracks})
   saveState();render();e.currentTarget.disabled=true;e.currentTarget.textContent='Saved'
  }))

  for(const e of current.events){
   const t=studio.songs.find(t=>t.key===e.key)
   box.append(current.host&&t?btn(e.name+' → '+e.text,()=>playTrack(t,studio.songs)):el('p','sub',e.name+' · '+e.text))
  }
 }
 async function tick(){
  if(busy||!current)return
  busy=true
  const before=current,start=performance.now()
  try{
   const publish=current.host&&dirty
   dirty=false
   const next=await (publish?call('control',{key:state.current?.source==='upload'?state.current.key:null,playing:!audio.paused,position:audio.currentTime,speed:audio.playbackRate}):call('poll'))
   if(current!==before)return
   if(next.code!==before.code||before.host&&!next.host){stop();return}
   current=next;show()
   if(!following)return
   const t=current.track
   if(!t){audio.pause();return}
   const position=t.position+(t.playing?(current.now-t.at+Math.min(600,(performance.now()-start)/2))*t.speed/1000:0)
   if(state.current?.key!==t.key){
    await reload()
    const song=studio.songs.find(s=>s.key===t.key)
    if(!song||current!==next){audio.pause();return}
    await playTrack(song,[song],{restore:true,position})
   }
   if(current!==next)return
   audio.playbackRate=t.speed
   if(Number.isFinite(audio.duration)&&Math.abs(audio.currentTime-position)>.9)audio.currentTime=Math.min(position,audio.duration)
   if(!t.playing)audio.pause()
   else if(audio.paused&&!audio.ended)await audio.play().catch(()=>notice('Tap Play to follow the room.'))
  }catch(e){
   if(current===before||current?.member===before.member&&current?.code===before.code){
    if([403,410].includes(e.status)){studio.room=null;if(e.status===403&&current.host)studio.owner=false;stop();box?.replaceChildren(el('p','','Room ended or membership expired.'));notice('Room disconnected')}
    else {dirty=true;notice('Reconnecting to room…')}
   }
  }finally{busy=false}
 }
 for(const event of ['play','pause','seeked','ratechange','ended','playing'])audio.addEventListener(event,()=>{if(current?.host)dirty=true})
 async function enter(action,data){
  await reload()
  const next=await call(action,data)
  stop();current=next;dirty=current.host;state.following=following=!current.host
  timer=setInterval(tick,1800);open();tick()
 }
 function open(){
  const v=modal('Listen Together'),msg=el('p','sub')
  const button=(label,fn)=>btn(label,async()=>{try{await fn()}catch(e){msg.textContent=e.message}})
  v.append(msg)
  if(!current){
   const name=el('input'),code=el('input')
   name.placeholder='Display name';code.placeholder='Room code'
   code.value=new URLSearchParams(location.hash.slice(1)).get('join')||''
   if(studio.owner)v.append(button(studio.room?'Resume room':'Create room',()=>enter(studio.room?'poll':'create',{})))
   v.append(name,code,button('Join room',()=>enter('join',{name:name.value,code:code.value.trim().toLowerCase()})))
   return
  }
  studio.room=current.host?current.code:null
  v.append(el('h3','','Room · '+current.code),el('p','sub','Studio uploads only · expires '+new Date(current.until).toLocaleTimeString()))
  if(current.host)v.append(invitation(current.code))
  if(current.host)v.append(button('End room',async()=>{await call('end');stop();studio.room=null;open()}))
  else v.append(button('Leave room',async()=>{await call('leave');stop();open()}))
  const chat=el('input');chat.placeholder='Message the room';chat.maxLength=240
  v.append(chat,button('Send message',async()=>{await call('chat',{text:chat.value});chat.value='';await tick()}))
  snapshot='';box=el('div')
  if(!studio.songs.length){v.append(el('p','sub','No studio uploads yet.'),box);show();return}
  const select=el('select')
  for(const t of studio.songs){const o=el('option','',t.title+' · '+t.artist);o.value=t.key;select.append(o)}
  const reactions=el('div','chips')
  for(const emoji of ['🌷','❤️','👏'])reactions.append(button(emoji,()=>call('react',{emoji}).then(tick)))
  v.append(select,button(current.host?'Play for everyone':'Suggest song',()=>current.host?playTrack(studio.songs.find(t=>t.key===select.value),studio.songs):call('suggest',{key:select.value}).then(tick)),reactions,box)
  show()
 }
 return open
}
