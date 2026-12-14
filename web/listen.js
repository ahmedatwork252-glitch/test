import {compatibility} from './taste.js'
import {invitation} from './invite.js'
import {request,studio,reload} from './studio.js'
export function listen({modal,btn,el,audio,state,playTrack,notice,saveState,render,read,write,getLine}){
 let lyricBox,lastLine="",sharedSong=null,publishLyrics=false,snapshot="",current,timer,busy=false,box,dirty=false,following=false
 const call=(action,data={})=>request('room/'+action,{member:current?.member,code:current?.code,...data})
 function stop(){
  if(following)audio.pause()
  publishLyrics=false;sharedSong=null;lastLine="";clearInterval(timer);current=null;state.following=following=false;dirty=false
  audio.playbackRate=audio.defaultPlaybackRate
 }
 window.addEventListener('mahawi-sleep',()=>{
  if(following){call('leave').catch(()=>{});stop()}
 })
 function show(){
  if(!box?.isConnected||!current)return
  if(lyricBox)lyricBox.textContent=current.line||""
  const signature=JSON.stringify([current.people,current.events,current.permissions,current.playlist,current.guests,current.profiles,current.locked,current.sharing])
  if(snapshot===signature)return
  snapshot=signature
  const action=(name,op,data)=>btn(name,async()=>{
   try{await call(op,data);await tick()}catch(e){box.prepend(el('p','sub',e.message))}
  })
  const expandFriends=!!box.querySelector('details')?.open
  box.replaceChildren(el('p','','Owner • '+current.people.join(' • ')))
  const personal=el('details'),summary=el('summary','','Friends & privacy')
  personal.append(summary,el('p','sub','Both people must connect for this room. Your profile and history are private until shared.'))
  const history=state.history.filter(t=>studio.songs.some(x=>x.key===t.key)).slice(0,10)
  const bio=el('input');bio.placeholder='Short profile';bio.maxLength=90;bio.value=read('myBio','')
  bio.oninput=()=>write('myBio',bio.value)
  personal.append(bio)
  const publish=btn('Share bio & recent studio songs',async()=>{
   if(!confirm('Share your profile and up to 10 recent studio songs with all mutual connections in this room?'))return
   try{await call('profile',{bio:bio.value,history:history.map(t=>t.key)});await tick()}catch(e){notice(e.message)}
  })
  personal.append(btn('Share bio with connections',async()=>{
   try{await call('profile',{bio:bio.value,history:[]});await tick()}catch(e){notice(e.message)}
  }))
  personal.append(publish,action('Stop sharing','profile',{bio:'',history:[]}))
  if(current.sharing)personal.append(el('small','','Sharing with mutual connections'))
  const friends=read('roomFriends',[])
  for(const p of current.profiles){
   const row=el('div','quick')
   row.append(el('strong','',p.name),action(p.requested?'Disconnect':p.received?'Accept':'Connect','connect',{id:p.id,enabled:!p.requested}))
   if(p.connected){
    if(p.bio)row.append(el('span','',p.bio))
    if(p.history.length){
     const score=compatibility(history.map(t=>t.key),p.history)
     row.append(el('small','',score===null?'No history to compare':score+'% song overlap'))
     for(const key of p.history){const t=studio.songs.find(x=>x.key===key);if(t)row.append(el('small','',t.title))}
    }
    if(!friends.includes(p.name))row.append(btn('Remember nickname',e=>{write('roomFriends',[...new Set([...read('roomFriends',[]),p.name])]);e.currentTarget.disabled=true}))
   }
   personal.append(row)
  }
  personal.open=expandFriends
  box.append(personal)
  if(current.host){
   const controls=el('div','quick')
   controls.append(action(current.locked?'Unlock room':'Lock room','lock',{enabled:!current.locked}))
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
   if(publishLyrics&&sharedSong!==state.current?.key){
    publishLyrics=false;sharedSong=null;lastLine=''
    if(box?.isConnected)open()
   }
   if(current.host&&publishLyrics){
    const line=state.current?.source==='upload'?getLine().slice(0,500):''
    if(line!==lastLine){
     await call('line',{key:state.current?.key,text:line})
     lastLine=line
    }
   }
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
   for(const friend of read('roomFriends',[]))v.append(btn('Forget nickname · '+friend,()=>{write('roomFriends',read('roomFriends',[]).filter(x=>x!==friend));open()}))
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
  lyricBox=el('p','room-lyric');lyricBox.dir='auto';v.append(lyricBox)
  if(current.host)v.append(button(publishLyrics?'Stop sharing lyrics':'Share live lyrics',async()=>{
   if(!publishLyrics&&state.current?.source!=='upload')throw Error('Play a studio upload first.')
   if(!publishLyrics&&!confirm('Confirm permission to broadcast lyrics for this song to everyone in the room.'))return
   sharedSong=publishLyrics?null:state.current.key
   publishLyrics=!publishLyrics;lastLine=''
   if(!publishLyrics)await call('line',{text:''})
   open()
  }))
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
