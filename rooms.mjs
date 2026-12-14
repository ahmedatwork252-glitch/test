import {randomBytes} from 'node:crypto'
const random=n=>randomBytes(n).toString('hex')
let room
export function activeRoom(){
 if(room&&Date.now()>=room.until)room=null
 return room
}
export function roomRequest(action,d,owner,songs,check,device){
 activeRoom()
 const now=Date.now()
 if(['create','end','control','permissions','remove','block','drop','lock','line'].includes(action))check(owner&&!d.member,403)
 if(action==='create'){
  check(!room,409)
  room={code:random(5),until:now+4*3600000,people:new Map(),events:[],track:null,host:{id:'host',name:'Owner'},locked:false,line:null,
   blocked:new Set(),permissions:{chat:true,suggest:true,vote:true,react:true},list:new Map()}
 }
 check(room,410)
 const {code,until,people,events,permissions,list,blocked}=room
 if(!['create','join','poll'].includes(action)&&owner&&!d.member)check(d.code===code,410)
 if(action==='end'){room=null;return true}
 for(const [key,p] of people)if(now-p.last>45000)people.delete(key)
 let member=d.member
 if(action==='join'){
  check(!room.locked&&d.code===code&&!blocked.has(device),403)
  check(people.size<30,429)
  check(typeof d.name==='string'&&d.name.trim().length>0&&d.name.length<=30&&!/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/.test(d.name))
  const name=d.name.trim()
  check(!/^owner$/i.test(name)&&![...people.values()].some(p=>p.name.toLowerCase()===name.toLowerCase()&&p.device!==device),409)
  for(const [k,p] of people)if(p.device===device)people.delete(k)
  member=random(24)
  people.set(member,{name,last:now,id:random(8),device})
 }
 const guest=people.get(member)
 if(!owner||member)check(guest&&guest.device===device,403)
 if(guest)guest.last=now
 if(action==='leave'){people.delete(member);return true}
 if(action==='remove'||action==='block'){
  const target=[...people].find(([,p])=>p.id===d.id)
  check(target,404)
  if(action==='block')blocked.add(target[1].device)
  people.delete(target[0])
 }
 if(action==='permissions'){
  check(Object.hasOwn(permissions,d.feature)&&typeof d.enabled==='boolean')
  permissions[d.feature]=d.enabled
 }
 for(const key of list.keys())if(!songs.some(t=>t.key===key))list.delete(key)
 if(room.track&&!songs.some(t=>t.key===room.track.key))room.track=null
 const song=songs.find(t=>t.key===d.key)
 const self=guest||room.host
 const everyone=[room.host,...people.values()]
 if(action==='lock')room.locked=!!d.enabled
 if(action==='profile'){
  check(Array.isArray(d.history)&&d.history.length<=10&&d.history.every(k=>songs.some(t=>t.key===k)))
  check(typeof d.bio==='string'&&d.bio.length<=90)
  self.bio=d.bio.trim();self.history=[...new Set(d.history)]
 }
 if(action==='connect'){
  const other=everyone.find(x=>x.id===d.id)
  check(other&&other!==self)
  self.requests??=new Set()
  if(d.enabled)self.requests.add(other.id)
  else self.requests.delete(other.id)
 }
 if(action==='line'){
  check(typeof d.text==='string'&&d.text.length<=500)
  check(!d.text||song&&room.track?.key===d.key,409)
  room.line=d.text?{key:d.key,text:d.text}:null
 }
 const profiles=everyone.filter(p=>p!==self).map(p=>{
  const requested=!!self.requests?.has(p.id),received=!!p.requests?.has(self.id)
  const connected=requested&&received
  return {id:p.id,name:p.name,requested,received,connected,
    bio:connected?p.bio||'':'',history:connected?(p.history||[]).filter(k=>songs.some(t=>t.key===k)):[]}
 })

 if(action==='control'){
  check((song||d.key===null)&&Number.isFinite(d.position)&&d.position>=0&&d.position<86400)
  if(room.track?.key!==song?.key)room.line=null
  room.track=song?{key:song.key,playing:d.playing===true,position:d.position,at:now,speed:[.5,.75,1,1.25,1.5,2].includes(d.speed)?d.speed:1}:null
 }
 if(action==='drop')list.delete(d.key)
 if(Object.hasOwn(permissions,action)){
  check(!guest||permissions[action],403)
  const voter=guest?.device||'owner'
  if(action==='vote'){
   const votes=list.get(d.key);check(votes)
   if(votes.has(voter))votes.delete(voter);else votes.add(voter)
  }else{
   if(action==='suggest'){
    check(song&&list.size<100)
    if(!list.has(d.key))list.set(d.key,new Set())
    list.get(d.key).add(voter)
   }else if(action==='chat')check(typeof d.text==='string'&&d.text.trim()&&d.text.length<=240)
   else check(['🌷','❤️','👏'].includes(d.emoji))
   events.unshift({name:guest?guest.name:'Owner',text:action==='suggest'?song.title:action==='chat'?d.text.trim():d.emoji,key:action==='suggest'?song.key:null})
   events.splice(30)
  }
 }
 const playlist=[...list].map(([key,votes])=>({key,count:votes.size,voted:votes.has(guest?.device||'owner')})).sort((a,b)=>b.count-a.count)
 return {member,code,until,now,profiles,locked:room.locked,
  line:room.track&&room.line?.key===room.track.key?room.line.text:'',
  sharing:!!self.history?.length||!!self.bio,track:room.track,people:[...people.values()].map(p=>p.name),
  guests:owner&&!member?[...people.values()].map(({id,name})=>({id,name})):[],permissions,playlist,events,host:owner&&!member}
}
