import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {once} from 'node:events'
import {tmpdir} from 'node:os'
import {mkdtempSync,cpSync,readFileSync,rmSync} from 'node:fs'
const root=mkdtempSync(tmpdir()+'/mahawi-launch-')
const origin='http://127.0.0.1:8080'
let child
async function start(){
 child=spawn(process.execPath,[root+'/launch.mjs'],{cwd:tmpdir(),env:{MAHAWI_TEST:'1',PATH:process.env.PATH}})
 let log=''
 for await(const chunk of child.stdout){
  log+=chunk
  if(log.includes('Press Ctrl+C'))break
 }
 const link=log.match(/#owner=([a-f0-9]{64})/)?.[1]
 assert.ok(link)
 assert(!log.includes('password'))
 return link
}
async function stop(){
 if(child&&child.exitCode===null&&child.signalCode===null){
  const done=once(child,'exit')
  child.kill()
  await done
 }
}
const post=(action,data,cookie='')=>fetch(origin+'/api/'+action,{method:'POST',headers:{origin,cookie,'x-mahawi':'1',connection:'close'},body:JSON.stringify(data)})
const owner=async cookie=>(await (await fetch(origin+'/api/catalog',{headers:{cookie,connection:'close'}})).json()).owner
try{
 for(const name of ['server.mjs','launch.mjs','access.mjs','rooms.mjs','archive.mjs','dj-access.mjs','gemini.mjs','web'])
  cpSync(fileURLToPath(new URL('../'+name,import.meta.url)),root+'/'+name,{recursive:true})
 const link=await start()
 assert.ok((await (await fetch(origin)).text()).includes('MahawiPlay'))
 assert.equal(await owner(''),false)
 assert.equal((await post('login',{password:link})).status,403)
 const login=await post('login',{link})
 assert.equal(login.status,200)
 const cookie=login.headers.get('set-cookie').split(';')[0]
 assert(!readFileSync(root+'/.mahawi/preview-sessions.json','utf8').includes(cookie.split('=')[1]))
 assert.equal((await post('login',{link})).status,403)
 assert.equal(await owner(cookie),true)
 await stop()
 const second=await start()
 assert.equal(await owner(cookie),true)
 assert.equal((await post('login',{link})).status,403)
 assert.equal((await post('logout',{},cookie)).status,200)
 assert.equal(await owner(cookie),false)
 await stop()
 await start()
 assert.equal(await owner(cookie),false)
 assert.equal((await post('login',{link:second})).status,403)
 console.log('Launcher link, replay denial, restart, listener isolation and persistent sign-out passed')
}finally{await stop();rmSync(root,{recursive:true,force:true})}
