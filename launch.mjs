// Private launcher. Credentials stay out of query strings and server logs.
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {once} from 'node:events'

process.chdir(fileURLToPath(new URL('.', import.meta.url)))
delete process.env.OWNER_PASSWORD
Object.assign(process.env,{PORT:'8080',ORIGIN:'http://127.0.0.1:8080',MAHAWI_LINK_LOGIN:'1'})
if(process.env.CODESPACES==='true'){
 delete process.env.ORIGIN
 console.log('Codespaces: keep port 8080 Private and set its port protocol to HTTP. Open the HTTPS link below.')
}
delete process.env.YOUTUBE_API_KEY
const {server,issueOwnerLink}=await import('./server.mjs')
try{
 await once(server,'listening')
 console.log('\nMahawiPlay is ready. Keep this window open while listening.')
 function printLink(){
  const url=issueOwnerLink()
  console.log('Private owner link (one use, 10 minutes). Do not share:')
  console.log(url)
  return url
 }
 const ownerURL=printLink()
 if(process.stdin.isTTY){
  console.log('Press Enter for a fresh private link.')
  process.stdin.on('data',chunk=>{if(chunk.toString().trim()==='')printLink()})
 }
 console.log('Press Ctrl+C to stop.')
 if(process.platform==='win32'&&!process.env.MAHAWI_TEST){
  spawn('rundll32.exe',['url.dll,FileProtocolHandler',ownerURL],{stdio:'ignore',env:{...process.env,GEMINI_API_KEY:'',MAHAWI_DJ_MASTER:''}})
   .on('error',()=>console.log('Open the private link above in your browser.'))
 }
}catch(e){
 console.error(e.code==='EADDRINUSE'?'Port 8080 is busy. Close the previous server window and retry.':e.message)
 process.exitCode=1
}
