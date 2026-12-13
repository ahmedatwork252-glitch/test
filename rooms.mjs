import {randomBytes} from 'node:crypto'
const random=n=>randomBytes(n).toString('hex')
let room
export function activeRoom(){
 if(room&&Date.now()>=room.until)room=null
 return room
}
export function roomRequest(action,d,owner,songs,check){
 activeRoom()
 const now=Date.now()
 if(['create','end','control'].includes(action))check(owner,403)
 if(action==='create'){
  check(!room,409)
  room={code:random(5),until:now+4*3600000,people:new Map(),events:[],track:null}
 }
 check(room,410)
 if(['control','end'].includes(action))check(d.code===room.code,410)
 if(action==='end'){room=null;return true}
 const {code,until,people,events}=room
 for(const [key,p] of people)if(now-p.last>30000)people.delete(key)
 let member=d.member
 if(action==='join'){
  check(d.code===code,403)
  check(people.size<30,429)
  check(typeof d.name==='string'&&d.name.trim().length>0&&d.name.length<=30)
  member=random(24)
  people.set(member,{name:d.name.trim(),last:now})
 }
 const guest=people.get(member)
 if(!owner||member)check(guest,403)
 if(guest)guest.last=now
 if(action==='leave'){people.delete(member);return true}
 const song=songs.find(t=>t.key===d.key)
 if(action==='control'){
  check((song||d.key===null)&&Number.isFinite(d.position)&&d.position>=0&&d.position<86400)
  room.track=song?{key:song.key,playing:d.playing===true,position:d.position,at:now,speed:[.5,.75,1,1.25,1.5,2].includes(d.speed)?d.speed:1}:null
 }
 if(action==='suggest'||action==='react'){
  check(action==='suggest'?!!song:['🌷','❤️','👏'].includes(d.emoji))
  events.unshift({name:guest?guest.name:'Owner',text:action==='suggest'?song.title:d.emoji,key:action==='suggest'?d.key:null})
  events.splice(15)
 }
 return {member,code,until,now,track:room.track,people:[...people.values()].map(p=>p.name),events,host:owner&&!member}
}
