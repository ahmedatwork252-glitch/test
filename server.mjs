import {djAccess} from './dj-access.mjs'
import {authenticator} from './access.mjs'
import {snapshots,insights} from './archive.mjs'
import {roomRequest,activeRoom} from './rooms.mjs'
// MahawiPlay single-process origin. No reverse proxy headers are trusted.
import http from 'node:http'
import https from 'node:https'
import fs from 'node:fs'
import {randomBytes, timingSafeEqual, createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
const env=process.env, port=Number(env.PORT||8080)
// Codespaces terminates TLS before forwarding to the local HTTP listener.
const forwarded=env.CODESPACES==='true'&&!env.ORIGIN
const domain=env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN||'app.github.dev'
if(forwarded&&(!/^[a-z0-9-]+$/.test(env.CODESPACE_NAME||'')||!/^([a-z0-9-]+\.)+github\.dev$/.test(domain)))throw Error('Invalid Codespaces forwarding configuration')
const origin=forwarded?'https://'+env.CODESPACE_NAME+'-'+port+'.'+domain:env.ORIGIN||'http://127.0.0.1:'+port
const hosts=new Set([new URL(origin).host])
if(forwarded)for(const host of ['localhost','127.0.0.1','[::1]'])hosts.add(host+':'+port)
// Codespaces can replace Origin with its local target. Require the exact
// external browser origin and same-origin Fetch Metadata on that path.
const localOrigins=new Set()
if(forwarded)for(const name of ['localhost','127.0.0.1','[::1]']){
 for(const scheme of ['http','https'])for(const suffix of ['',':'+port]){
  localOrigins.add(scheme+'://'+name+suffix)
 }
}
// Some forwarders also omit Fetch Metadata. A browser must first read the
// uncached same-origin catalog. Never accept a cross-site Fetch Metadata value.
const previewProof=forwarded?randomBytes(32).toString('hex'):undefined
function validOrigin(headers){
 if(headers.origin===origin)return true
 const site=headers['sec-fetch-site']
 return forwarded&&(site==='same-origin'||(site===undefined&&headers['x-mahawi-preview']===previewProof))&&
  headers['x-mahawi-origin']===origin&&
  (headers.origin===undefined||localOrigins.has(headers.origin))
}
const secure=origin.startsWith('https://')
if(new URL(origin).origin!==origin || (!secure && origin!=='http://127.0.0.1:'+port)) throw Error('Expected HTTPS origin')
const web=fileURLToPath(new URL('./web/',import.meta.url))
const dir='.mahawi/'
fs.mkdirSync(dir,{recursive:true,mode:0o700})
const dj=djAccess(dir,env,check)
const file=dir+'catalog.json'
let catalog=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):{songs:[],featured:[]}
const archive=snapshots(dir),stats=insights(dir)
archive.capture(catalog)
setInterval(()=>archive.capture(catalog),3600000).unref()
function save(next){
 archive.capture(catalog)
 fs.writeFileSync(file+'.tmp',JSON.stringify(next),{mode:0o600})
 fs.renameSync(file+'.tmp',file)
 catalog=next
 archive.capture(catalog)
}
const token=(n=32)=>randomBytes(n).toString('hex')
const hash=s=>createHash('sha256').update(s).digest()
const verifyOtp=authenticator(env.OWNER_TOTP_BASE32)
function published(t){return !t.publishAt||t.publishAt<=Date.now()}
function available(){return catalog.songs.filter(published)}
function publicCatalog(){
 const songs=available().map(({digest,publishAt,...t})=>t)
 const visible=new Set(songs.map(t=>t.key))
 const featured=catalog.featured.map(p=>({...p,keys:p.keys.filter(k=>visible.has(k))})).filter(p=>p.keys.length)
 return {songs,featured,banner:catalog.banner||''}
}
// Only the interactive launcher can issue owner links. Store hashes, never bearer values.
const preview=env.MAHAWI_LINK_LOGIN==='1'
const sessionFile=dir+'preview-sessions.json'
const sessions=new Map(), hits=new Map()
const scope=hash(origin+'|'+(env.OWNER_TOTP_BASE32||'')).toString('hex')
if(preview&&fs.existsSync(sessionFile)){
 const saved=JSON.parse(fs.readFileSync(sessionFile))
 if(saved.scope===scope)for(const [id,s] of saved.sessions)if(s.until>Date.now())sessions.set(id,s)
}
function commitSessions(){
 if(!preview)return
 const tmp=sessionFile+'.'+token(8)
 fs.writeFileSync(tmp,JSON.stringify({scope,sessions:[...sessions]}),{mode:0o600,flag:'wx',flush:true})
 fs.renameSync(tmp,sessionFile)
}
let invitation
export function issueOwnerLink(){
 check(preview,403)
 const value=token()
 invitation={digest:hash(value),until:Date.now()+600000}
 return origin+'/#owner='+value
}
const cookie=secure?'__Host-mahawi':'mahawi'
function check(condition,status=400){
 if(!condition) throw Object.assign(Error(),{status})
}
function limit(key,max){
 const count=(hits.get(key)||0)+1
 check(count<=max,429)
 hits.set(key,count)
}
setInterval(()=>{
 hits.clear()
 for(const [key,s] of sessions) if(s.until<Date.now()) sessions.delete(key)
},60000).unref()
async function body(req,max=16384){
 let size=0
 const chunks=[]
 for await(const chunk of req){size+=chunk.length;check(size<=max,413);chunks.push(chunk)}
 return Buffer.concat(chunks)
}
function clean(s){check(typeof s==='string'&&s.trim()&&s.length<=120);return s.trim()}
function tags(data){
 const {title,artist,license,album,genre}=data
 return {title:clean(title),artist:clean(artist),album:album?clean(album):'',genre:genre?clean(genre):'',license:clean(license),offline:data.offline===true}
}
function audioType(b){
 check(b.length>=44,415)
 if(b.toString('latin1',0,4)==='RIFF'&&b.toString('latin1',8,16)==='WAVEfmt '&&b.readUInt32LE(4)+8===b.length&&b.readUInt16LE(20)===1&&b.includes(Buffer.from('data'),36))return 'audio/wav'
 let i=0
 if(b.toString('latin1',0,3)==='ID3')i=10+b.subarray(6,10).reduce((n,x)=>n*128+(x&127),0)
 check(b[i]===255&&(b[i+1]&230)===226&&(b[i+2]&12)!==12&&b[i+2]>>4>0&&b[i+2]>>4<15,415)
 return 'audio/mpeg'
}
function stream(req,res,path,type){
 const size=fs.statSync(path).size
 let start=0,end=size-1
 if(req.headers.range){
  const m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range)
  check(m&&(m[1]||m[2]),416)
  if(m[1]){
   start=Number(m[1])
   if(m[2])end=Math.min(end,Number(m[2]))
  }else start=Math.max(0,size-Number(m[2]))
  check(start<=end,416)
  res.statusCode=206
  res.setHeader('Content-Range',`bytes ${start}-${end}/${size}`)
 }
 res.setHeader('Content-Type',type)
 res.setHeader('Accept-Ranges','bytes')
 res.setHeader('Content-Length',end-start+1)
 if(req.method==='HEAD')return res.end()
 const input=fs.createReadStream(path,{start,end})
 input.on('error',()=>res.destroy()).pipe(res)
 res.on('close',()=>input.destroy())
}
// In-memory only. Never persist YouTube media or query history.
let popularCache
const canWatch=owner=>!!dj.videoKey()&&(owner||dj.videoStatus().shared)
async function youtubeVideos(data){
 const chart=data.chart===true
 const region=/^[A-Z]{2}$/.test(data.region)?data.region:'US'
 if(chart&&popularCache?.until>Date.now()&&popularCache.region===region)return popularCache.items
 const params=chart?{chart:'mostPopular',regionCode:region,part:'snippet,status',maxResults:'20'}:
  {q:clean(data.query),type:'video',videoEmbeddable:'true',videoSyndicated:'true',part:'snippet',maxResults:'8'}
 const query=new URLSearchParams({...params,videoCategoryId:'10'})
 const url='https://www.googleapis.com/youtube/v3/'+(chart?'videos':'search')+'?'+query
 const response=await fetch(url,{
  headers:{'X-Goog-Api-Key':dj.videoKey()},redirect:'error',signal:AbortSignal.timeout(7000)
 })
 if(!response.ok){
  const info=await response.json().catch(()=>null)
  const reason=info?.error?.errors?.[0]?.reason
  check(!['quotaExceeded','dailyLimitExceeded','rateLimitExceeded'].includes(reason)&&response.status!==429,429)
  check(false,502)
 }
 const {items}=await response.json()
 check(Array.isArray(items),502)
 const rows=[]
 for(const i of items){
  const id=chart?i?.id:i?.id?.videoId,s=i?.snippet
  if(typeof id!=='string'||!/^[a-zA-Z0-9_-]{11}$/.test(id)||!s?.title||!s.channelTitle)continue
  if(chart&&(!i.status?.embeddable||i.status.privacyStatus!=='public'))continue
  const art=s.thumbnails?.medium?.url||s.thumbnails?.default?.url||''
  rows.push({id,title:s.title,artist:s.channelTitle,art:/^https:\/\/i\.ytimg\.com\//.test(art)?art:''})
 }
 if(chart)popularCache={region,items:rows,until:Date.now()+900000}
 return rows
}
async function handle(req,res){
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Referrer-Policy','strict-origin-when-cross-origin')
 res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self' https://www.youtube.com/iframe_api https://www.youtube.com/s/player/; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' https: blob: data:; media-src 'self' https: blob:; connect-src 'self' https:; frame-src https://www.youtube.com")
 if(secure)res.setHeader('Strict-Transport-Security','max-age=31536000')
 const json=value=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(value))}
 const path=req.url.split('?')[0], ip=req.socket.remoteAddress
 check(hosts.has(req.headers.host),403)
 // A household can share one address. Bound polls separately from writes.
 const poll=path==='/api/room/poll'
 limit(poll?'poll:'+ip:ip,poll?1250:600)
 const rawSid=(req.headers.cookie||'').split(/; */).find(x=>x.startsWith(cookie+'='))?.slice(cookie.length+1)
 const sid=rawSid?hash(rawSid).toString('hex'):null
 const djCookie=secure?'__Host-mahawiDJ':'mahawiDJ'
 const djId=(req.headers.cookie||'').split(/; */).find(x=>x.startsWith(djCookie+'='))?.slice(djCookie.length+1)
 const session=sessions.get(sid)
 const owner=!!session&&session.until>Date.now()
 if(req.method==='GET'||req.method==='HEAD'){
  if(path==='/api/dj-access')return json({youtube:canWatch(owner),gemini:dj.allowed(owner,djId)})
  if(path==='/api/youtube-settings'){check(owner,403);return json(dj.videoStatus())}
  if(path==='/api/dj-settings'){check(owner,403);return json(dj.status())}
  if(path==='/api/health'){
   check(owner,403)
   const disk=fs.statfsSync(dir)
   return json({free:disk.bavail*disk.bsize,uptime:Math.floor(process.uptime()),insights:stats.report(),backup:archive.status(),
    sessions:[...sessions.values()].filter(x=>x.until>Date.now()).map(x=>({id:x.id,agent:x.agent,until:x.until,current:x===session})),
    secure,secondFactor:!!env.OWNER_TOTP_BASE32})
  }
  if(path==='/api/catalog')return json({...publicCatalog(),previewProof,linkLogin:preview,otpRequired:!!env.OWNER_TOTP_BASE32,youtube:canWatch(owner),gemini:dj.allowed(owner,djId),inventory:owner?catalog.songs:null,owner,room:owner?activeRoom()?.code:null,
    insights:owner?stats.report():null,backup:owner?archive.status():null})
  const song=catalog.songs.find(t=>path==='/audio/'+t.id&&(owner||published(t)))
  const download=catalog.songs.find(t=>path==='/offline/'+t.id&&published(t)&&t.offline)
  if(download)return stream(req,res,dir+download.id,download.type)
  if(song)return stream(req,res,dir+song.id,song.type)
  const name=path==='/'?'index.html':path.slice(1)
  const type=({html:'text/html',css:'text/css',js:'text/javascript',svg:'image/svg+xml',jpg:'image/jpeg',json:'application/json',txt:'text/plain'})[name.split('.').pop()]
  check(/^(vendor\/)?[\w.-]+$/.test(name)&&typeof type==='string'&&fs.existsSync(web+name),404)
  return stream(req,res,web+name,type)
 }
 const sameSite=validOrigin(req.headers)
 if(path==='/api/login'&&!sameSite)res.setHeader('X-Mahawi-Login','origin')
 check(req.method==='POST'&&sameSite&&req.headers['x-mahawi']==='1',403)
 if(!poll)limit('post'+ip,180)
 const upload=path==='/api/upload'
 if(upload){check(owner,403);limit('uploads',12)}
 let data={}
 if(!upload){try{data=JSON.parse(await body(req,owner&&path==='/api/art'?110000:16384))}catch(e){check(false,e.status||400)}check(data&&typeof data==='object')}
 if(path==='/api/login'){
  limit('all-login',60)
  limit('login'+ip,6)
  res.setHeader('X-Mahawi-Login','credentials')
  if(preview){
   check(invitation&&invitation.until>Date.now()&&typeof data.link==='string'&&timingSafeEqual(hash(data.link),invitation.digest),403)
  }else check(env.OWNER_PASSWORD?.length>=16&&typeof data.password==='string'&&timingSafeEqual(hash(data.password),hash(env.OWNER_PASSWORD)),403)
  check(verifyOtp(data.otp),403)
  res.removeHeader("X-Mahawi-Login")
  if(preview)invitation=null
  const key=token(),seconds=preview?2592000:28800
  sessions.delete(sid)
  sessions.set(hash(key).toString('hex'),{id:token(12),agent:(req.headers['user-agent']||'unknown').slice(0,180),until:Date.now()+seconds*1000})
  commitSessions()
  res.setHeader('Set-Cookie',cookie+'='+key+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+seconds+(secure?'; Secure':''))
  return json(true)
 }
 if(path==='/api/listening'){
  check(typeof data.device==='string'&&/^[a-f0-9-]{36}$/.test(data.device)&&available().some(t=>t.key===data.key))
  stats.count(hash(data.device).toString('hex'),data.key,data.play===true)
  return json(true)
 }
 if(path==='/api/youtube'){
  const key=dj.videoKey()
  check(key,503)
  check(dj.videoStatus().shared||(owner&&sessions.get(sid)?.until>Date.now()),403)
  limit('video'+ip,5);limit('video-global',15)
  return json(await youtubeVideos(data))
 }
 if(path.startsWith('/api/room/')){
  if(poll)limit('member:'+ip+':'+String(data.member||'host').slice(0,48),75)
  const action=path.slice(10)
  const key=secure?'__Host-guest':'guest'
  let device=(req.headers.cookie||'').split(/; */).find(x=>x.startsWith(key+'='))?.slice(key.length+1)
  if(action==='join'){
   limit('join'+ip,15)
   if(!/^[a-f0-9]{48}$/.test(device||'')){
    device=token(24)
    res.setHeader('Set-Cookie',key+'='+device+'; Path=/; HttpOnly; SameSite=Strict; Max-Age=18000'+(secure?'; Secure':''))
   }
  }
  if(['chat','suggest','vote','react'].includes(action))limit('activity'+ip,45)
  return json(roomRequest(action,data,owner&&sessions.get(sid)?.until>Date.now(),available(),check,device))
 }
 if(path==='/api/dj-link'){
  limit('dj-link'+ip,6)
  const {value,id}=dj.redeem(data.code)
  res.setHeader('Set-Cookie',djCookie+'='+value+'; Path=/; SameSite=Strict; HttpOnly; Max-Age=2592000'+(secure?'; Secure':''))
  return json({id})
 }
 const isOwner=owner&&sessions.get(sid)?.until>Date.now()
 if(path==='/api/dj'||path==='/api/dj-test'||path==='/api/dj-talk'){
  const test=path==='/api/dj-test'
  if(test)check(isOwner,403)
  if(isOwner&&!dj.status().configured&&!test)return json({ids:[]})
  check(dj.allowed(isOwner,djId),403)
  limit('dj-global',4)
  if(!isOwner)limit('dj-guest'+ip,2)
  if(path==='/api/dj-talk')return json({turn:await dj.run(data,true)})
  const ids=await dj.run(test?{prompt:'Select the only track',tracks:[{title:'Test',artist:'Fixture',genre:'Pop'}]}:data)
  return json(test?{ok:ids.includes(0)}:{ids})
 }
 check(isOwner,403)
 if(path==='/api/youtube-settings'){popularCache=null;return json(dj.configureVideo(data))}
 if(path==='/api/dj-settings')return json(dj.configure(data))
 const {songs,featured}=catalog
 if(path==='/api/revoke'){
  const found=[...sessions].find(([key,s])=>key!==sid&&s.id===data.id)
  check(found,404)
  sessions.delete(found[0])
  commitSessions()
 }else if(path==='/api/schedule'){
  check(Number.isSafeInteger(data.at)&&data.at>=0&&data.at<8640000000000000&&songs.some(t=>t.id===data.id))
  save({...catalog,songs:songs.map(t=>t.id===data.id?{...t,publishAt:data.at}:t)})
 }else if(path==='/api/logout'){
  sessions.delete(sid)
  commitSessions()
  res.setHeader('Set-Cookie',cookie+'=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0'+(secure?'; Secure':''))
 }
 else if(upload){
  let meta,publishAt
  try{
   const info=JSON.parse(decodeURIComponent(req.headers['x-tags']))
   meta=tags(info);publishAt=info.publishAt??0
   check(Number.isSafeInteger(publishAt)&&publishAt>=0&&publishAt<8640000000000000)
  }catch{check(false)}
  check(Number(req.headers['content-length'])<=32*1024*1024,413)
  const b=await body(req,32*1024*1024)
  const id=token(16),type=audioType(b)
  check(sessions.get(sid)?.until>Date.now(),403)
  check(catalog.songs.length<5000,413)
  check(catalog.songs.reduce((n,t)=>n+t.size,b.length)<=1024**3,413)
  const digest=hash(b).toString('hex')
  check(!catalog.songs.some(t=>t.digest===digest||(!t.digest&&t.size===b.length&&hash(fs.readFileSync(dir+t.id)).toString('hex')===digest)),409)
  fs.writeFileSync(dir+id,b,{flag:'wx',mode:0o600})
  save({...catalog,songs:[{...meta,publishAt,digest,id,key:'upload:'+id,source:'upload',size:b.length,type},...catalog.songs]})
 }else if(path==='/api/banner'){
  save({...catalog,banner:data.text?clean(data.text):''})
 }else if(path==='/api/artist'){
  const name=clean(data.name),previous=clean(data.previous)
  check(songs.some(t=>t.artist===previous),404)
  save({...catalog,songs:songs.map(t=>t.artist===previous?{...t,artist:name}:t)})
 }else if(path==='/api/art'){
  const song=songs.find(t=>t.id===data.id)
  check(song,404)
  const art=data.art
  check(typeof art==='string'&&art.length<=100000)
  if(art){
   check(/^data:image\/webp;base64,[a-zA-Z0-9+/=]+$/.test(art))
   const b=Buffer.from(art.split(',')[1],'base64')
   check(b.toString('latin1',0,4)==='RIFF'&&b.toString('latin1',8,12)==='WEBP'&&b.readUInt32LE(4)+8===b.length,415)
  }
  const next=songs.map(t=>t===song||(data.album===true&&song.album&&song.artist===t.artist&&song.album===t.album)?{...t,art}:t)
  check(next.reduce((sum,t)=>sum+(t.art?.length||0),0)<=8000000,413)
  save({...catalog,songs:next})
 }else if(path==='/api/feature'){
  const name=clean(data.name)
  check(Array.isArray(data.keys)&&data.keys.every(k=>songs.some(t=>t.key===k)))
  const others=featured.filter(p=>p.name!==name)
  save({...catalog,songs,featured:data.keys.length?[{name,keys:[...new Set(data.keys)]},...others]:others})
 }else{
  const t=songs.find(t=>t.id===data.id)
  check(t,404)
  if(path==='/api/edit')save({...catalog,featured,songs:songs.map(x=>x===t?{...t,...tags(data)}:x)})
  else if(path==='/api/delete'){
   save({...catalog,songs:songs.filter(x=>x!==t),featured:featured.map(p=>({...p,keys:p.keys.filter(k=>k!==t.key)})).filter(p=>p.keys.length)})
   fs.unlinkSync(dir+t.id)
  }else check(false,404)
 }
 json(true)
}
const listener=(req,res)=>handle(req,res).catch(e=>{
 if(!res.headersSent)res.writeHead(e.status||500)
 res.end('Request rejected')
})
const directTLS=secure&&!forwarded
export const server=directTLS?https.createServer({key:fs.readFileSync(env.TLS_KEY),cert:fs.readFileSync(env.TLS_CERT)},listener):http.createServer(listener)
server.listen(port,directTLS?'0.0.0.0':'127.0.0.1',()=>console.log(origin))
