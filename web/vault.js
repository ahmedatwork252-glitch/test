// Encrypted export of local references and private notes. No audio or login data.
const enc=new TextEncoder(),header=enc.encode('Mahawi01')
async function key(password,salt){
 if(typeof password!=='string'||password.length<12)throw Error('Use a passphrase of at least 12 characters.')
 const input=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveKey'])
 return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},input,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
export async function seal(data,password){
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12))
 const bytes=enc.encode(JSON.stringify(data))
 if(bytes.length>32*1024**2)throw Error('Backup exceeds 32 MiB.')
 const result=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:header},await key(password,salt),bytes)
 return new Blob([header,salt,iv,result],{type:'application/octet-stream'})
}
export async function unlock(blob,password){
 if(blob.size<52||blob.size>32*1024**2+52)throw Error('Invalid backup size.')
 const buf=new Uint8Array(await blob.arrayBuffer())
 if(!header.every((x,i)=>buf[i]===x))throw Error('Unknown format.')
 const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:buf.slice(24,36),additionalData:header},await key(password,buf.slice(8,24)),buf.slice(36))
 return JSON.parse(new TextDecoder().decode(bytes))
}
export function validateDiary(rows){
 if(!Array.isArray(rows)||rows.length>10000)throw Error('Invalid diary')
 return rows.map(({id,title,note,art,at})=>{
  if(typeof id!=='string'||!id||id.length>300||typeof title!=='string'||typeof note!=='string'||note.length>3000||!Number.isFinite(at)||
    typeof art!=='string'||art.length>100000||art&&!/^data:image\/(webp|jpeg|png);base64,[a-zA-Z0-9+/=]+$/.test(art))throw Error('Invalid memory')
  return {id,title,note,art,at}
 })
}
