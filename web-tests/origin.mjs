import {spawn} from 'node:child_process'
import {randomUUID} from 'node:crypto'
import {mkdtempSync,rmSync,readdirSync,statSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
const cwd=mkdtempSync(tmpdir()+'/mahawi-'),password=randomUUID()
const server=spawn(process.execPath,[fileURLToPath(new URL('../server.mjs',import.meta.url))],{cwd,env:{PORT:'18742',OWNER_PASSWORD:password},stdio:['ignore','pipe','inherit']})
const origin='http://127.0.0.1:18742'
let cookie='',guest=''
async function post(route,data={},owner=false,status=200,headers={}){
 const r=await fetch(origin+'/api/'+route,{method:'POST',headers:{origin,'x-mahawi':'1',cookie:owner?cookie:guest,...headers},body:Buffer.isBuffer(data)?data:JSON.stringify(data)})
 assert.equal(r.status,status,route)
 if(r.headers.has('set-cookie')){
  const value=r.headers.get('set-cookie').split(';')[0]
  if(value.startsWith('guest='))guest=value;else cookie=value
 }
 if(r.ok)return r.json()
}
try{
 await once(server.stdout,'data')
 await post('login',{password},false,403,{origin:'https://example.org'})
 await post('login',{password})
 await post("dj",{},false,403)
 assert.deepEqual(await post("dj",{},true),{ids:[]})
 const first=cookie
 cookie=''
 await post('login',{password})
 assert.equal((await fetch(origin+'/api/health')).status,403)
 const health=await (await fetch(origin+'/api/health',{headers:{cookie}})).json()
 assert.equal(health.sessions.length,2)
 await post('revoke',{id:health.sessions.find(s=>!s.current).id},true)
 assert.equal((await fetch(origin+'/api/health',{headers:{cookie:first}})).status,403)
 for(const route of ['upload','delete','edit','feature','artist','banner','art','room/create','room/control','room/end'])await post(route,{},false,403)
 const meta={title:'Dawn',artist:'Test',license:'Test only'}
 const tags={'x-tags':encodeURIComponent(JSON.stringify(meta))}
 await post('upload',Buffer.alloc(60),true,415,tags)
 const wav=Buffer.alloc(16044)
 wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8)
 wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22)
 wav.writeUInt32LE(8000,24);wav.writeUInt32LE(16000,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34)
 wav.write('data',36);wav.writeUInt32LE(16000,40)
 await post('upload',wav,true,200,tags)
 await post('upload',wav,true,409,tags)
 const {songs:[{key,id}]}=await (await fetch(origin+'/api/catalog')).json()
 assert.equal((await fetch(origin+'/audio/'+id,{headers:{range:'bytes=1-12'}})).status,206)
 assert.equal((await (await fetch(origin+'/audio/'+id,{headers:{range:'bytes=-20'}})).arrayBuffer()).byteLength,20)
 assert.equal((await fetch(origin+'/audio/'+id,{headers:{range:'bytes=99-1'}})).status,416)
 assert.equal((await fetch(origin+'/offline/'+id)).status,404)
 await post('youtube',{query:'test'},false,503)
 await post('edit',{...meta,id,offline:true,genre:'ambient'},true)
 assert.equal((await fetch(origin+'/offline/'+id)).status,200)
 await post('schedule',{id,at:Date.now()+300000},true)
 assert.equal((await (await fetch(origin+'/api/catalog')).json()).songs.length,0)
 assert.equal((await fetch(origin+'/audio/'+id)).status,404)
 assert.equal((await fetch(origin+'/offline/'+id)).status,404)
 await post('schedule',{id,at:0},true)
 await post('banner',{text:'Studio news'},true)
 await post('art',{id,art:'data:image/webp;base64,AAAA'},true,415)
 await post('artist',{previous:'Test',name:'Dusk'},true)
 const device=randomUUID()
 await post('listening',{device,key,play:true})
 await post('listening',{device,key,play:true})
 const publicView=await (await fetch(origin+'/api/catalog')).json()
 assert.equal(publicView.insights,null)
 assert.equal(publicView.songs[0].artist,'Dusk')
 const admin=await (await fetch(origin+'/api/catalog',{headers:{cookie}})).json()
 assert.equal(admin.insights.plays[key],1)
 assert.equal(admin.insights.listeners,1)
 assert.equal(admin.insights.live,1)
 assert.equal(admin.backup.dates.length,1)
 await post('feature',{name:'Rain',keys:[key]},true)
 const {code}=await post('room/create',{},true)
 await post('room/join',{name:'A',code:'wrong'},false,403)
 const {member}=await post('room/join',{name:'A',code})
 await post('room/control',{member,key,position:0},false,403)
 await post('room/control',{key,position:12},true,410)
 await post('room/control',{code,key,position:12,playing:true},true)
 const person=(await post('room/poll',{},true)).profiles[0].id
 await post('room/profile',{code,bio:'Private',history:[key]},true)
 await post('room/connect',{code,id:person,enabled:true},true)
 assert.equal((await post('room/poll',{member})).profiles[0].bio,'')
 assert.equal((await post('room/connect',{member,id:'host',enabled:true})).profiles[0].history[0],key)
 await post('room/profile',{code,bio:'',history:[]},true)
 assert.deepEqual((await post('room/poll',{member})).profiles[0].history,[])
 await post('room/lock',{code,enabled:true},true)
 await post('room/join',{code,name:'Friend'},false,403)
 await post('room/lock',{code,enabled:false},true)
 await post('room/line',{code,key,member,text:'Test'},false,403)
 await post('room/line',{code,key,text:'Test'},true)
 assert.equal((await post('room/poll',{member})).line,'Test')
 await post('room/react',{member,emoji:'🌷'})
 const r=await post('room/suggest',{member,key})
 assert.equal(r.track.position,12);assert.equal(r.events.length,2);assert.deepEqual(r.people,['A'])
 assert.equal(r.playlist[0].count,1)
 assert.equal((await post('room/vote',{member,key})).playlist[0].count,0)
 await post('room/chat',{member,text:'Hello'})
 await post('room/permissions',{member,code,feature:'chat',enabled:false},false,403)
 const host=await post('room/permissions',{code,feature:'chat',enabled:false},true)
 await post('room/chat',{member,text:'blocked'},false,403)
 await post('room/block',{code,id:host.guests[0].id},true)
 await post('room/poll',{member},false,403)
 await post('room/join',{name:'A',code},false,403)
 await post('room/end',{code},true)
 await post('room/poll',{member},false,410)
 await post('delete',{id},true)
 const backup=cwd+'/.mahawi/recovery/'+admin.backup.dates[0]
 assert.equal(statSync(backup+'/'+id).size,wav.length)
 assert.equal((await (await fetch(origin+'/api/catalog')).json()).banner,'Studio news')
 await post('logout',{},true)
 await post('room/create',{},true,403)
 console.log('Origin, roles, uploads, range, edits, features, room and logout checks passed')
}finally{server.kill();rmSync(cwd,{recursive:true,force:true})}
