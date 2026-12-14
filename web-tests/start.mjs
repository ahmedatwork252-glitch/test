import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {tmpdir} from 'node:os'
const child=spawn(process.execPath,[fileURLToPath(new URL('../launch.mjs',import.meta.url))],{cwd:tmpdir(),env:{...process.env,MAHAWI_TEST:'1'}})
try{
 let log=''
 for await(const chunk of child.stdout){
  log+=chunk
  if(log.includes('Press Ctrl+C'))break
 }
 const password=log.match(/session: (\S+)/)?.[1]
 assert.ok(password?.length>=16)
 const origin='http://127.0.0.1:8080'
 const page=await fetch(origin)
 assert.ok((await page.text()).includes('MahawiPlay'))
 assert.equal((await fetch(origin+'/api/login',{method:'POST',headers:{origin,'x-mahawi':'1'},body:JSON.stringify({password})})).status,200)
 console.log('Launcher started from another folder and owner sign-in passed')
}finally{child.kill()}
