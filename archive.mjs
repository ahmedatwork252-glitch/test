// Daily recovery snapshots on the same disk. Audio files are immutable.
import fs from 'node:fs'
import {randomUUID} from 'node:crypto'
export function snapshots(dir){
 const root=dir+'recovery/'
 fs.mkdirSync(root,{recursive:true,mode:0o700})
 const dates=()=>fs.readdirSync(root).filter(x=>/^\d{4}-\d\d-\d\d$/.test(x)).sort()
 let error=false
 function capture(catalog){
  if(!catalog.songs.length)return
  const date=new Date().toISOString().slice(0,10),target=root+date
  if(fs.existsSync(target))return
  const temp=root+'.pending-'+randomUUID()
  try{
   fs.mkdirSync(temp,{mode:0o700})
   for(const t of catalog.songs){
    if(!/^[a-f0-9]{32}$/.test(t.id))throw Error('Invalid file key')
    fs.linkSync(dir+t.id,temp+'/'+t.id)
   }
   fs.writeFileSync(temp+'/catalog.json',JSON.stringify(catalog),{mode:0o600})
   fs.renameSync(temp,target)
   for(const old of dates().slice(0,-7))fs.rmSync(root+old,{recursive:true})
   error=false
  }catch{
   fs.rmSync(temp,{recursive:true,force:true})
   error=true
  }
 }
 return {capture,status:()=>({dates:dates(),error})}
}
export function insights(dir){
 const path=dir+'counts.json',live=new Map()
 const data=fs.existsSync(path)?JSON.parse(fs.readFileSync(path)):{plays:{},listeners:[]}
 const listeners=new Set(data.listeners)
 let dirty=false
 const save=()=>{
  if(!dirty)return
  fs.writeFileSync(path+'.tmp',JSON.stringify({plays:data.plays,listeners:[...listeners]}),{mode:0o600})
  fs.renameSync(path+'.tmp',path)
  dirty=false
 }
 setInterval(save,30000).unref()
 process.once('exit',save)
 function count(device,key,play){
  const now=Date.now(),prev=live.get(device)
  live.set(device,{now,last:prev?.last,key:prev?.key})
  if(!listeners.has(device)&&listeners.size<50000){listeners.add(device);dirty=true}
  if(play&&(!prev||prev.key!==key||now-prev.last>30000||!prev.last)){
   live.set(device,{now,last:now,key})
   data.plays[key]=(data.plays[key]||0)+1;dirty=true
  }
 }
 function report(){
  for(const [id,x] of live)if(x.now<Date.now()-60000)live.delete(id)
  return {listeners:listeners.size,live:live.size,plays:data.plays}
 }
 setInterval(report,60000).unref()
 return {count,report}
}
