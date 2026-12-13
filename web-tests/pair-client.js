// App-facing integration fixture, copied into a temporary test directory only.
const params=new URLSearchParams(location.hash.slice(1))
const $=q=>document.querySelector(q)
const dialog=()=>$('#modalBody').innerText
const report=(check,code='')=>fetch('/api/catalog?'+new URLSearchParams({check,code}))
const button=text=>[...document.querySelectorAll('#modalBody button')].find(b=>b.textContent===text)
const wait=async(fn,label)=>{
 for(let i=0;i<150;i++){
  const v=fn()
  if(v)return v
  await new Promise(done=>setTimeout(done,100))
 }
 throw Error('Timeout at '+label+' · '+dialog().slice(0,150))
}
const click=async text=>(await wait(()=>button(text),text)).click()
const host=params.has('host')
window.addEventListener('error',e=>report('ERROR '+e.message))
async function run(){
 await click('Skip')
 $('#profile').click()
 if(host){
  await click('Owner dashboard')
  $('#modalBody input[type=password]').value=params.get('host')
  await click('Sign in')
  await click('Upload song')
  const fields=$('#modalBody').querySelectorAll('input[type=text]')
  fields[0].value='Morning';fields[1].value='Fixture';fields[4].value='Test'
  const wav=new ArrayBuffer(44+8000*2*90),v=new DataView(wav)
  for(const [pos,s] of [[0,'RIFF'],[8,'WAVEfmt '],[36,'data']])new Uint8Array(wav,pos,s.length).set(new TextEncoder().encode(s))
  for(const [pos,value] of [[4,wav.byteLength-8],[16,16],[24,8000],[28,16000],[40,wav.byteLength-44]])v.setUint32(pos,value,true)
  for(const [pos,value] of [[20,1],[22,1],[32,2],[34,16]])v.setUint16(pos,value,true)
  const transfer=new DataTransfer()
  transfer.items.add(new File([wav],'Morning.wav',{type:'audio/wav'}))
  $('#modalBody input[type=file]').files=transfer.files
  $('#modalBody').querySelectorAll('input[type=checkbox]')[1].checked=true
  await click('Save song')
  await click('Listen Together')
  await click('Create room')
  await click('Play for everyone')
  await wait(()=>$('#audio').currentTime>.1,'host playback')
  await report('owner ready',dialog().match(/Room · ([a-f0-9]{10})/)[1])
  await wait(()=>dialog().includes('Friend · hello')&&dialog().includes('Friend · 🌷')&&dialog().includes('Morning · 1'),'listener events')
  await report('chat, vote and reaction visible to owner')
  await click('End room')
 }else{
  await click('Listen Together')
  if(button('Create room'))throw Error('Listener received owner controls')
  $('input[placeholder="Display name"]').value='Friend'
  $('input[placeholder="Room code"]').value=params.get('listener')
  await click('Join room')
  await wait(()=>$('#audio').currentTime>.1,'listener playback')
  await report('listener playback')
  await click('Suggest song')
  await click('🌷')
  $('input[placeholder="Message the room"]').value='hello'
  await click('Send message')
  await wait(()=>dialog().includes('Room ended'),'room closure')
  await report('closed for listener')
 }
}
run().catch(e=>report('ERROR '+(host?'owner ':'listener ')+e.message))
