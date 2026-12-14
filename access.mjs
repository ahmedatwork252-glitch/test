import {createHmac,timingSafeEqual} from 'node:crypto'

// RFC 6238, SHA-1 authenticator compatibility, six digits, 30 second steps.
export function decodeSeed(value){
 const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
 const input=value.toUpperCase().replace(/\s/g,'').replace(/=+$/,'')
 if(!/^[A-Z2-7]{32,128}$/.test(input))throw Error('OWNER_TOTP_BASE32 must encode at least 20 random bytes')
 let bits=0,n=0
 const bytes=[]
 for(const c of input){
  n=(n<<5)|alphabet.indexOf(c)
  bits+=5
  if(bits>=8){bits-=8;bytes.push((n>>>bits)&255)}
 }
 return Buffer.from(bytes)
}
export function code(seed,counter){
 const b=Buffer.alloc(8);b.writeBigUInt64BE(BigInt(counter))
 const digest=createHmac('sha1',seed).update(b).digest()
 return String((digest.readUInt32BE(digest[19]&15)&0x7fffffff)%1000000).padStart(6,'0')
}
export function authenticator(secret){
 const seed=secret?decodeSeed(secret):null
 let previous=-1
 return (input,now=Date.now())=>{
  if(!seed)return true
  if(typeof input!=='string'||!/^\d{6}$/.test(input))return false
  const counter=Math.floor(now/30000)
  for(const step of [counter,counter-1,counter+1]){
   if(step>previous&&timingSafeEqual(Buffer.from(code(seed,step)),Buffer.from(input))){
    previous=step;return true
   }
  }
  return false
 }
}
