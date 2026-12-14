// Web Audio is opt-in. Remote hosts must allow CORS when this graph is active.
export const bands=[31,62,125,250,500,1000,2000,4000,8000,16000]
export function leveling(rms){
 return rms<.005?1:Math.min(1.6,Math.max(.25,.14/rms))
}
export async function joinPCM(files){
 if(files.length<2)throw Error('Queue at least two local PCM WAV files.')
 let header,format,total=0
 const parts=[]
 for(const file of files){
  const bytes=new Uint8Array(await file.slice(0,65536).arrayBuffer())
  const view=new DataView(bytes.buffer)
  const label=i=>String.fromCharCode(...bytes.slice(i,i+4))
  if(label(0)!=='RIFF'||label(8)!=='WAVE'||label(12)!=='fmt '||view.getUint16(20,true)!==1)throw Error('Use matching uncompressed WAV files.')
  const signature=bytes.slice(20,36).join(',')
  if(format&&format!==signature)throw Error('WAV sample rate, channels and bit depth must match.')
  format=signature
  let pos=12
  while(pos+8<=bytes.length&&label(pos)!=='data'){
   const size=view.getUint32(pos+4,true)
   pos+=8+size+(size%2)
  }
  if(pos+8>bytes.length)throw Error('Missing WAV data chunk.')
  const size=view.getUint32(pos+4,true)
  if(!size||pos+8+size>file.size||size%view.getUint16(32,true)!==0||total+size>0xfffffff0-44)throw Error('Invalid or oversized audio sequence.')
  if(!header){
   header=bytes.slice(0,44);header.set([100,97,116,97],36)
   new DataView(header.buffer).setUint32(16,16,true)
  }
  parts.push(file.slice(pos+8,pos+8+size));total+=size
 }
 const view=new DataView(header.buffer)
 view.setUint32(4,total+36+(total%2),true);view.setUint32(40,total,true)
 return new Blob([header,...parts,...(total%2?[new Uint8Array(1)]:[])],{type:'audio/wav'})
}
export function sound({audio,el,btn,read,write,modal,state,dbOperation,playTrack}){
 let context,filters,analyser,gain,bass,frame,pan
 const values=read('bands',bands.map(()=>0))
 const canvas=el('canvas','spectrum')
 canvas.width=320;canvas.height=44;canvas.hidden=true
 document.getElementById('trackArtist').after(canvas)
 const visible=()=>!document.hidden&&!document.body.classList.contains('reduce')&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&canvas.getClientRects().length
 function animate(){
  if(!context||audio.paused)return
  cancelAnimationFrame(frame)
  if(visible()){
   const data=new Uint8Array(analyser.frequencyBinCount)
   analyser.getByteFrequencyData(data)
   document.body.style.setProperty('--bloom',String(1+data[3]/2100))
   const pen=canvas.getContext('2d')
   pen.clearRect(0,0,320,44)
   for(let i=0;i<40;i++){
    const h=data[Math.floor(1.145**i)]/6
    pen.fillStyle=i<26?'#ffadcc':'#a2deba'
    pen.fillRect(i*8,44-h,5,h)
   }
  }
  frame=requestAnimationFrame(animate)
 }
 audio.addEventListener('pause',()=>document.body.style.removeProperty('--bloom'))
 audio.addEventListener('playing',()=>{context?.resume();animate()})
 setInterval(()=>{
  if(!context||audio.paused||!read('level',false))return
  const data=new Float32Array(analyser.fftSize);analyser.getFloatTimeDomainData(data)
  gain.gain.setTargetAtTime(leveling(Math.sqrt(data.reduce((n,v)=>n+v*v,0)/data.length)),context.currentTime,.65)
 },300)
 async function enable(){
  if(!context){
   context=new AudioContext()
   let node=context.createMediaElementSource(audio)
   filters=bands.map((hz,i)=>{
    const f=context.createBiquadFilter();f.type='peaking';f.frequency.value=hz;f.Q.value=1.35;f.gain.value=values[i]
    node.connect(f);node=f;return f
   })
   bass=context.createBiquadFilter();bass.type='lowshelf';bass.frequency.value=150;bass.gain.value=read('bass',false)?5:0
   analyser=context.createAnalyser();analyser.fftSize=1024;gain=context.createGain()
   const limiter=context.createDynamicsCompressor();limiter.threshold.value=-4;limiter.ratio.value=16
   pan=context.createStereoPanner()
   pan.pan.value=read('balance',0)
   node.connect(bass).connect(analyser).connect(gain).connect(limiter).connect(pan).connect(context.destination)
   audio.crossOrigin='anonymous'
   canvas.hidden=false
  }
  await context.resume();animate()
 }
 return function panel(){
  const v=modal('Sound studio'),msg=el('p','sub')
  v.append(msg)
  v.append(btn('Gapless · local WAV queue',async()=>{
   try{
    const queue=state.queue.slice()
    if(queue.some(t=>t.source!=='local'))throw Error('Use a queue of imported local files only.')
    const files=await Promise.all(queue.map(t=>dbOperation('readonly',s=>s.get(t.id)).then(r=>r.blob)))
    const blob=await joinPCM(files)
    const t={source:'sequence',key:'sequence:'+crypto.randomUUID(),title:'Continuous session',artist:queue.map(x=>x.title).join(' • ')}
    document.getElementById('modal').close()
    await playTrack(t,[t],{sequence:blob})
   }catch(e){msg.textContent=e.message}
  }),el('p','sub','Plays matching PCM WAVs as one temporary timeline. No file is saved.'))
  if(!context){
   v.append(el('p','sub','Enable on a local file or studio upload. Some external streams block processing. Reload to restore direct playback.'),
    btn('Enable equalizer',async()=>{
     if(!['local','upload','sequence'].includes(state.current?.source)){msg.textContent='Play a local or studio song first.';return}
     try{await enable();panel()}catch{msg.textContent='This browser could not start Web Audio.'}
    }))
   return
  }
  const presets=el('div','quick')
  for(const [label,curve] of Object.entries({Vocals:[-4,-3,-2,-1,1,2,4,3,1,0],Bass:[6,5,4,1,0,0,0,0,0,0],Warm:[2,3,3,2,0,-1,-1,-1,-2,-2],Clarity:[-2,-1,-1,0,0,2,2,3,3,1]})){
   presets.append(btn(label,()=>{filters.forEach((f,i)=>f.gain.setTargetAtTime(values[i]=curve[i],context.currentTime,.03));write('bands',values);panel()}))
  }
  const balance=el('label','band'),slider=el('input')
  slider.type='range';slider.min=-100;slider.max=100;slider.value=read('balance',0)*100
  slider.oninput=()=>{const x=Number(slider.value)/100;pan.pan.setTargetAtTime(x,context.currentTime,.03);write('balance',x)}
  balance.append(el('span','','Left'),slider,btn('Center',e=>{e.preventDefault();slider.value=0;slider.oninput()}))
  v.append(presets,el('h3','','Stereo balance'),balance,el('h3','','Equalizer'))
  for(const [i,hz] of bands.entries()){
   const l=el('label','band'),range=el('input'),value=el('output','',values[i]+' dB')
   range.type='range';range.min=-12;range.max=12;range.value=values[i]
   range.oninput=()=>{filters[i].gain.value=values[i]=Number(range.value);value.value=range.value+' dB';write('bands',values)}
   l.append(el('span','',hz>=1000?hz/1000+'k':String(hz)),range,value);v.append(l)
  }
  for(const [key,label] of [['bass','Bass boost'],['level','Auto volume']]){
   const l=el('label','switch',label),x=el('input');x.type='checkbox';x.checked=read(key,false)
   x.onchange=()=>{write(key,x.checked);if(key==='bass')bass.gain.value=x.checked?5:0;else gain.gain.setTargetAtTime(1,context.currentTime,.1)}
   l.prepend(x);v.append(l)
  }
  v.append(btn('Reset bands',()=>{filters.forEach((f,i)=>f.gain.value=values[i]=0);write('bands',values);panel()}),
   btn('Return to direct playback',()=>location.reload()))
 }
}
