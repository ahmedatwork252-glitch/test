// Loopback-only desktop preview. The owner password lasts one session.
import {randomBytes} from 'node:crypto'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {once} from 'node:events'

process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const password=randomBytes(18).toString('base64url')
Object.assign(process.env,{PORT:'8080',ORIGIN:'http://127.0.0.1:8080',OWNER_PASSWORD:password})
if(process.env.CODESPACES==='true'){
 delete process.env.ORIGIN
 console.log('Codespaces: keep port 8080 Private and set its port protocol to HTTP. Open the HTTPS link below.')
}
process.env.MAHAWI_PREVIEW_ID=randomBytes(4).toString('hex')
delete process.env.YOUTUBE_API_KEY
const {server}=await import('./server.mjs')
try{
 await once(server,'listening')
 console.log('\nMahawiPlay is ready. Keep this window open while listening.')
 console.log('Preview ID:',process.env.MAHAWI_PREVIEW_ID,'· Authenticator:',process.env.OWNER_TOTP_BASE32?'required':'off')
 console.log('Owner dashboard password for this session:',password)
 console.log('Keep this password private. Press Ctrl+C to stop.')
 if(process.platform==='win32'&&!process.env.MAHAWI_TEST){
  spawn('rundll32.exe',['url.dll,FileProtocolHandler',process.env.ORIGIN],{stdio:'ignore',env:{...process.env,GEMINI_API_KEY:'',MAHAWI_DJ_MASTER:''}})
   .on('error',()=>console.log('Open '+process.env.ORIGIN+' in your browser.'))
 }
}catch(e){
 console.error(e.code==='EADDRINUSE'?'Port 8080 is busy. Close the previous server window and retry.':e.message)
 process.exitCode=1
}
