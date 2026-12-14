// Isolated integration test. Only synthetic data and disposable browser profiles.
import {mkdtempSync,cpSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {spawn} from 'node:child_process'
import {pathToFileURL} from 'node:url'
const root=mkdtempSync(tmpdir()+'/mahawi-browser-')
const password=randomUUID()
for(const item of ['server.mjs','rooms.mjs','gemini.mjs','dj-access.mjs','archive.mjs','access.mjs','web'])cpSync(item,root+'/'+item,{recursive:true})
cpSync('web-tests/pair-client.js',root+'/web/pair-client.js')
const index=root+'/web/index.html'
writeFileSync(index,readFileSync(index,'utf8').replace('<head>',`<head><meta http-equiv="Content-Security-Policy" content="connect-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:">`).replace('</body>','<script type="module" src="pair-client.js"></script></body>'))
const prev=process.cwd()
process.chdir(root)
Object.assign(process.env,{PORT:'18743',ORIGIN:'http://127.0.0.1:18743',OWNER_PASSWORD:password})
delete process.env.YOUTUBE_API_KEY
const {server}=await import(pathToFileURL(root+'/server.mjs'))
await once(server,'listening')
const children=[]
function browser(role,param,width){
 const child=spawn('google-chrome',['--headless','--no-first-run','--disable-background-networking','--autoplay-policy=no-user-gesture-required','--mute-audio',
  '--user-data-dir='+root+'/'+role,'--window-size='+width+',880',process.env.ORIGIN+'/#'+role+'='+param],{stdio:['ignore','ignore','pipe']})
 children.push(child)
 child.stderr.on('data',b=>{if(/sandbox|FATAL/.test(b.toString()))console.error(b.toString().slice(0,200))})
}
try{
 await new Promise((resolve,reject)=>{
  const timeout=setTimeout(()=>reject(Error('Two-profile browser timeout')),85000)
  timeout.unref()
  const passed=new Set()
  server.on('request',req=>{
   const params=new URL(req.url,process.env.ORIGIN).searchParams
   const status=params.get('check')
   if(!status)return
   console.log(status.slice(0,250))
   if(status==='owner ready')browser('listener',params.get('code'),390)
   if(status.startsWith('ERROR'))reject(Error(status))
   if(status==='closed for listener'||status==='lyrics, offline copy, sound and appearance passed')passed.add(status)
   if(passed.size===2)resolve()
  })
  browser('host',password,1360)
 })
}finally{
 for(const child of children)child.kill()
 await Promise.all(children.map(child=>child.exitCode===null&&child.signalCode===null?once(child,'exit'):null))
 server.closeAllConnections();server.close()
 process.chdir(prev);rmSync(root,{recursive:true,force:true,maxRetries:4})
}
