// QR Model 2, version 4-L. One 80-byte data block and 20 Reed-Solomon bytes.
export function matrix(text){
 const data=new TextEncoder().encode(text)
 if(data.length>78)throw Error('Use the copy link button for this long address.')
 const bits=[]
 const write=(v,n)=>{for(let i=n-1;i>=0;i--)bits.push(v>>i&1)}
 write(4,4);write(data.length,8);for(const byte of data)write(byte,8)
 write(0,4)
 for(let i=0;bits.length<640;i++)write(i%2?17:236,8)
 function mul(a,b){
  let v=0
  while(b){if(b&1)v^=a;b>>=1;a=(a<<1)^((a&128)?285:0)}
  return v
 }
 let poly=[1],root=1
 for(let i=0;i<20;i++){
  poly=[...poly,0].map((n,j)=>n^mul(poly[j-1]||0,root))
  root=mul(root,2)
 }
 let ecc=Array(20).fill(0)
 for(let i=0;i<640;i+=8){
  const lead=ecc.shift()^bits.slice(i,i+8).reduce((v,b)=>2*v+b,0)
  ecc.push(0);ecc=ecc.map((v,j)=>v^mul(poly[j+1],lead))
 }
 ecc.forEach(b=>write(b,8))
 const grid=Array.from({length:33},()=>Array(33).fill(null))
 for(let i=0;i<33;i++)grid[6][i]=grid[i][6]=1-i%2
 function square(x,y,r){
  for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){
   if(!grid[y+b]||x+a<0||x+a>32)continue
   const d=Math.max(Math.abs(a),Math.abs(b))
   grid[y+b][x+a]=Number(r===2?d!==1:d!==2&&d!==4)
  }
 }
 square(3,3,4);square(29,3,4);square(3,29,4);square(26,26,2)
 const f=i=>0x77c4>>i&1 // L, mask 0
 for(let i=0;i<15;i++){
  if(i<8)grid[i<6?i:i+1][8]=f(i)
  else grid[8][i===8?7:14-i]=f(i)
  if(i<8)grid[8][32-i]=f(i)
  else grid[18+i][8]=f(i)
 }
 grid[25][8]=1
 let k=0,up=true
 for(let x=32;x>0;x-=2){
  if(x===6)x--
  for(let i=0;i<33;i++){
   const y=up?32-i:i
   for(const col of [x,x-1])if(grid[y][col]===null)grid[y][col]=(bits[k++]||0)^Number((col+y)%2===0)
  }
  up=!up
 }
 return grid
}
export function invitation(code){
 const link=location.origin+'/#join='+code,root=document.createElement('details')
 const title=document.createElement('summary');title.textContent='Invite a friend'
 const input=document.createElement('input');input.readOnly=true;input.value=link;input.onclick=()=>input.select()
 const copy=document.createElement('button');copy.textContent='Copy link'
 copy.onclick=async()=>{try{await navigator.clipboard.writeText(link);copy.textContent='Copied'}catch{input.select()}}
 root.append(title,input,copy)
 if(location.hostname==='127.0.0.1')root.append(' Local preview only. Other devices need a shared HTTPS server.')
 else if(new TextEncoder().encode(link).length<=78){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=246
  const c=canvas.getContext('2d');c.fillStyle='white';c.fillRect(0,0,246,246);c.fillStyle='black'
  matrix(link).forEach((row,y)=>row.forEach((b,x)=>{if(b)c.fillRect(24+x*6,24+y*6,6,6)}))
  root.append(canvas)
 }
 return root
}
