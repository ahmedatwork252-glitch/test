import assert from 'node:assert/strict'
import fs from 'node:fs'
import {tmpdir} from 'node:os'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
const cwd=process.cwd(),dir=fs.mkdtempSync(tmpdir()+'/shared-dj-')
const origin='http://127.0.0.1:18759',password=randomUUID(),key=randomUUID()
const http=global.fetch
let calls=0,server,videoKey=randomUUID()
global.fetch=async(url,options)=>{
 if(new URL(url).hostname==='www.googleapis.com'){
  assert.equal(options.headers['X-Goog-Api-Key'],videoKey)
  assert(!url.includes(videoKey))
  assert.equal(new URL(url).searchParams.get('videoCategoryId'),'10')
  if(new URL(url).pathname.endsWith('/videos')){
   assert.equal(new URL(url).searchParams.get('chart'),'mostPopular')
   const snippet={title:'Test',channelTitle:'Kite - Topic'}
   return Response.json({items:[true,false].map((embeddable,i)=>({id:'abcdefghij'+i,snippet,status:{embeddable,privacyStatus:'public'}}))})
  }
  assert.equal(new URL(url).searchParams.get('videoEmbeddable'),'true')
  return Response.json({items:[{id:{videoId:'abcdefghijk'},snippet:{title:'Fixture',channelTitle:'Test'}}]})
 }
 assert.equal(new URL(url).hostname,'generativelanguage.googleapis.com')
 assert.equal(options.headers['x-goog-api-key'],key)
 calls++
 return Response.json({candidates:[{content:{parts:[{text:'[0,999]'}]}}]})
}
async function post(route,data,cookie='',status=200){
 const res=await http(origin+'/api/'+route,{method:'POST',headers:{connection:'close',cookie,origin,'x-mahawi':'1'},body:JSON.stringify(data)})
 assert.equal(res.status,status,route)
 const text=await res.text()
 assert(!text.includes(key)&&!text.includes(videoKey))
 return {cookie:res.headers.get('set-cookie')?.split(';')[0],result:res.ok?JSON.parse(text):null}
}
async function start(n){
 server=(await import('../server.mjs?test='+n)).server
 await once(server,'listening')
 return (await post('login',{password})).cookie
}
try{
 process.chdir(dir)
 Object.assign(process.env,{PORT:'18759',ORIGIN:origin,OWNER_PASSWORD:password})
 for(const k of ['YOUTUBE_API_KEY','GEMINI_API_KEY','MAHAWI_DJ_MASTER','OWNER_TOTP_BASE32'])delete process.env[k]
 let owner=await start(1)
 const settings='dj-settings',save={action:'save',mode:'invite',cap:2,key}
 const song={prompt:'Choose',tracks:[{artist:'Fixture',genre:'Pop',title:'Test'}]}
 await post(settings,save,'',403)
 await post(settings,save,owner)
 assert(!fs.readFileSync('.mahawi/dj.enc').includes(key))
 await post('dj',song,'',403)
 assert((await post('dj-test',{},owner)).result.ok)
 const yt='youtube-settings',search={query:'Test'}
 const ytSave={action:'save',key:videoKey,shared:false}
 await post(yt,ytSave,'',403)
 await post(yt,ytSave,owner)
 assert(!fs.readFileSync('.mahawi/dj.enc').includes(videoKey))
 await post('youtube',search,'',403)
 await post('youtube',{chart:true,region:'US'},'',403)
 const videos=await post('youtube',{chart:true,region:'US'},owner)
 assert.deepEqual(videos.result.map(v=>v.id),['abcdefghij0'])
 await post('dj-talk',{prompt:'Hello',previous:''},'',403)
 const invite=(await post(settings,{action:'invite'},owner)).result
 const guest=await post('dj-link',invite)
 await post('dj-link',invite,'',403)
 await new Promise(done=>server.close(done))
 owner=await start(2)
 assert.equal((await post('youtube',search,owner)).result[0].title,'Fixture')
 videoKey=randomUUID()
 await post(yt,{...ytSave,key:videoKey,shared:true},owner)
 assert.equal((await post('youtube',search)).result[0].id,'abcdefghijk')
 await post(yt,{action:'remove'},owner)
 await post('youtube',search,owner,503)
 assert.deepEqual((await post('dj',song,guest.cookie)).result.ids,[0])
 await post('dj',song,owner,429)
 assert.equal(calls,2)
 await post(settings,{action:'revoke',id:guest.result.id},owner)
 await post('dj',song,guest.cookie,403)
 await post(settings,{...save,key:'',mode:'all',cap:4},owner)
 assert.deepEqual((await post('dj',song)).result.ids,[0])
 await post(settings,{action:'remove'},owner)
 await post('dj',song,'',403)
 assert.equal(calls,3)
 console.log('Shared DJ permissions, one-time invite, restart, cap, revocation and disconnect passed')
}finally{
 server?.close();process.chdir(cwd);fs.rmSync(dir,{recursive:true,force:true})
}
