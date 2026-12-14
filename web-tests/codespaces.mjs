import assert from 'node:assert/strict'
import {mkdtempSync,cpSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import http from 'node:http'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
const host='test-preview-8080.app.github.dev',origin='https://'+host
const root=mkdtempSync(tmpdir()+'/mahawi-codespaces-')
for(const name of ['server.mjs','launch.mjs','access.mjs','rooms.mjs','archive.mjs','dj-access.mjs','gemini.mjs','web'])cpSync(name,root+'/'+name,{recursive:true})
const child=spawn(process.execPath,['launch.mjs'],{cwd:root,env:{CODESPACES:'true',CODESPACE_NAME:'test-preview',GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:'app.github.dev',MAHAWI_TEST:'1'}})
function send(host,path='/',from=origin,cookie=''){
 return new Promise((resolve,reject)=>{
  const req=http.request({hostname:'127.0.0.1',port:8080,path,method:path==='/api/login'?'POST':'GET',
   headers:{host,origin:from,cookie,'x-mahawi':'1','x-forwarded-host':'ignored.invalid'}},res=>{
    res.resume();res.on('end',()=>resolve(res))
   })
  req.on('error',reject);req.end(path==='/api/login'?JSON.stringify({link}):undefined)
 })
}
let link
try{
 let out=''
 for await(const chunk of child.stdout){out+=chunk;if(out.includes('Press Ctrl+C'))break}
 assert(out.includes(origin))
 link=out.match(/#owner=([a-f0-9]{64})/)[1]
 for(const h of [host,'localhost:8080','127.0.0.1:8080'])assert.equal((await send(h)).statusCode,200)
 assert.equal((await send('other.invalid')).statusCode,403)
 assert.equal((await send(host,'/api/login','https://other.invalid')).statusCode,403)
 assert.equal((await send(host,'/api/login','https://other.invalid')).headers['x-mahawi-login'],'origin')
 const current=link;link='wrong'
 assert.equal((await send(host,'/api/login')).headers['x-mahawi-login'],'credentials')
 link=current
 const login=await send('localhost:8080','/api/login')
 assert.equal(login.statusCode,200)
 const cookie=login.headers['set-cookie'][0]
 assert.match(cookie,/^__Host-mahawi=.*HttpOnly.*Secure/)
 assert.equal((await send(host,'/api/health',origin,cookie.split(';')[0])).statusCode,200)
 console.log('Forwarded preview, host checks, login and secure owner session passed')
}finally{if(child.exitCode===null){child.kill();await once(child,'exit')}rmSync(root,{recursive:true,force:true})}
