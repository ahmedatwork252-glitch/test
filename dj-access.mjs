import fs from 'node:fs'
import {randomBytes, createHash, createCipheriv, createDecipheriv} from 'node:crypto'
import {choose,converse} from './gemini.mjs'

const digest=s=>createHash('sha256').update(s).digest('hex')
const day=()=>new Date().toISOString().slice(0,10)
const token=n=>randomBytes(n).toString('hex')

// Single-origin, single-process store. No credential fields leave this closure.
export function djAccess(dir,env,check){
 const file=dir+'dj.enc',wrap=dir+'dj.wrap'
 let master
 function secret(){
  if(master)return master
  if(env.MAHAWI_DJ_MASTER){
   check(/^[a-f0-9]{64}$/i.test(env.MAHAWI_DJ_MASTER),500)
   master=Buffer.from(env.MAHAWI_DJ_MASTER,'hex')
  }else{
   if(!fs.existsSync(wrap)&&!fs.existsSync(file))fs.writeFileSync(wrap,randomBytes(32),{mode:0o600,flag:'wx'})
   master=fs.readFileSync(wrap)
  }
  return master
 }
 let s={mode:'owner',cap:30,used:0,date:day(),devices:[],key:''}
 if(fs.existsSync(file)){
  const raw=fs.readFileSync(file)
  const dec=createDecipheriv('aes-256-gcm',secret(),raw.subarray(0,12))
  dec.setAuthTag(raw.subarray(12,28))
  s=JSON.parse(Buffer.concat([dec.update(raw.subarray(28)),dec.final()]).toString())
 }
 function save(next){
  const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',secret(),iv)
  const encrypted=Buffer.concat([cipher.update(JSON.stringify(next)),cipher.final()])
  const tmp=file+'.'+token(8)
  fs.writeFileSync(tmp,Buffer.concat([iv,cipher.getAuthTag(),encrypted]),{flag:'wx',mode:0o600,flush:true})
  fs.renameSync(tmp,file)
  s=next
 }
 const key=()=>s.key||env.GEMINI_API_KEY
 const used=()=>s.date===day()?s.used:0
 const allowed=(owner,id)=>!!key()&&s.mode!=='off'&&(owner||s.mode==='all'||
  (s.mode==='invite'&&!!id&&s.devices.some(d=>d.hash===digest(id)&&d.until>Date.now())))
 function status(){
  return {configured:!!key(),environment:!s.key&&!!env.GEMINI_API_KEY,mode:s.mode,cap:s.cap,used:used(),
   devices:s.devices.filter(d=>d.until>Date.now()).map(({id,until})=>({id,until}))}
 }
 function configure(data){
  if(data.action==='remove'){
   save({...s,key:'',mode:'off',devices:[],invite:null})
  }else if(data.action==='save'){
   check(['owner','invite','all','off'].includes(data.mode))
   check(Number.isInteger(data.cap)&&data.cap>=1&&data.cap<=500)
   check(typeof data.key==='string'&&(!data.key||/^[a-zA-Z0-9_.-]{16,256}$/.test(data.key)))
   check(data.key||key()||data.mode==='off')
   save({...s,mode:data.mode,cap:data.cap,key:data.key||s.key,invite:null})
  }else if(data.action==='invite'){
   check(s.mode==='invite'&&key())
   const code=token(10)
   save({...s,invite:{hash:digest(code),until:Date.now()+600000}})
   return {code}
  }else if(data.action==='revoke'){
   save({...s,devices:s.devices.filter(d=>d.id!==data.id)})
  }else check(false)
  return status()
 }
 function redeem(code){
  check(typeof code==='string'&&s.mode==='invite'&&key()&&s.invite?.until>Date.now()&&digest(code)===s.invite.hash,403)
  const devices=s.devices.filter(d=>d.until>Date.now())
  check(devices.length<50,429)
  const value=token(32),id=token(5)
  devices.push({hash:digest(value),id,until:Date.now()+30*86400000})
  save({...s,devices,invite:null})
  return {value,id}
 }
 async function run(data,talk=false){
  if(talk){
   check(used()<s.cap,429)
   check(typeof data.prompt==='string'&&data.prompt.trim()&&data.prompt.length<=400)
   check(typeof data.previous==='string'&&data.previous.length<=600)
   save({...s,date:day(),used:used()+1})
   return converse(data,key()).catch(()=>null)
  }
  check(used()<s.cap,429)
  check(typeof data.prompt==='string'&&data.prompt.trim()&&data.prompt.length<=400&&Array.isArray(data.tracks)&&data.tracks.length>0&&data.tracks.length<=32)
  check(data.tracks.every(t=>t&&typeof t.title==='string'&&typeof t.artist==='string'&&typeof t.genre==='string'))
  // Reserve synchronously before network I/O, including failed attempts.
  save({...s,date:day(),used:used()+1})
  return choose(data,key()).catch(()=>[])
 }
 // A separate credential and sharing choice in the same encrypted record.
 const videoKey=()=>s.youtube?.disabled?'':s.youtube?.key||env.YOUTUBE_API_KEY
 function videoStatus(){
  return {configured:!!videoKey(),environment:!!videoKey()&&!s.youtube?.key,
   shared:s.youtube?.shared??!!env.YOUTUBE_API_KEY}
 }
 function configureVideo(data){
  if(data.action==='remove')save({...s,youtube:{disabled:true,shared:false}})
  else{
   check(data.action==='save'&&typeof data.shared==='boolean')
   check(typeof data.key==='string'&&(!data.key||/^[a-zA-Z0-9_-]{20,256}$/.test(data.key)))
   check(data.key||videoKey())
   save({...s,youtube:{key:data.key||s.youtube?.key||'',shared:data.shared}})
  }
  return videoStatus()
 }
 return {allowed,status,configure,redeem,run,videoKey,videoStatus,configureVideo}
}
