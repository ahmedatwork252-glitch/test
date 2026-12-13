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
  $('#modalBody').querySelectorAll('input[type=checkbox]')[0].checked=true
  await click('Save song')
  await click('Listen Together')
  await click('Create room')
  await click('Play for everyone')
  await wait(()=>$('#audio').currentTime>.1,'host playback')
  await report('owner ready',dialog().match(/Room · ([a-f0-9]{10})/)[1])
  await wait(()=>dialog().includes('Friend · hello')&&dialog().includes('Friend · 🌷')&&dialog().includes('Morning · 1'),'listener events')
  await report('chat, vote and reaction visible to owner')
  $('#audio').pause()
  $('#audio').currentTime=12
  await wait(()=>dialog().includes('Friend · synchronized'),'listener pause and seek')
  await click('End room')
  await wait(()=>button('Create room'),'ended')
  $('#modalClose').click()
  $('#detailMore').click()
  await click('Save offline')
  await wait(()=>document.body.dataset.page==='library','offline library')
  $('#lyricFull').click()
  const imported=new DataTransfer()
  imported.items.add(new File(['[00:00.00]بداية\n[00:25.00]Second line'],'test.lrc',{type:'text/plain'}))
  $('#lrc').files=imported.files
  $('#lrc').dispatchEvent(new Event('change'))
  await wait(()=>$('#fullLyricsLines .current-line')?.textContent==='بداية','Arabic lyric')
  if(getComputedStyle($('#fullLyricsLines .line')).direction!=='rtl')throw Error('Arabic direction mismatch')
  $('#fullLyricsLines .line:last-child').click()
  await wait(()=>$('#audio').currentTime>=24.9,'lyric jump')
  $('#fullLyricsClose').click()
  $('#profile').click()
  await click('Sound studio')
  await click('Enable equalizer')
  await wait(()=>document.querySelectorAll('.band').length===10,'equalizer')
  $('#modalClose').click()
  $('#profile').click()
  await click('Appearance')
  await click('Petal')
  if(document.body.dataset.theme!=='Petal')throw Error('Theme mismatch')
  $('#modalClose').click()
  const local=await wait(()=>[...document.querySelectorAll('#view button')].find(b=>b.textContent==='Local Music'),'local filter')
  local.click()
  const offline=await wait(()=>$('#view .trackrow .meta'),'indexed audio')
  offline.click()
  await wait(()=>$('#audio').src.startsWith('blob:')&&$('#audio').currentTime>.1,'local playback')
  await report('offline playback from IndexedDB')
  $('#nav [data-page="search"]').click()
  const search=await wait(()=>$('#liveSearch'),'search field')
  search.value='Fixtur'
  search.form.requestSubmit()
  await wait(()=>$('#view .trackrow .meta')?.textContent.includes('Morning'),'typo match')
  const artists=[...document.querySelectorAll('#view .chips button')].find(x=>x.textContent==='Artists')
  artists.click()
  await wait(()=>$('#view .tile')?.textContent.includes('Fixture'),'local artist')
  $('#view .tile').click()
  await wait(()=>$('#view .trackrow .meta')?.textContent.includes('Morning'),'artist collection')
  await report('local artist and typo search passed')
  await report('lyrics, offline copy, sound and appearance passed')
 }else{
  await click('Listen Together')
  if(button('Create room'))throw Error('Listener received owner controls')
  $('input[placeholder="Display name"]').value='Friend'
  $('input[placeholder="Room code"]').value=params.get('listener')
  await click('Join room')
  await wait(()=>$('#audio').currentTime>.1,'listener playback')
  if(document.documentElement.scrollWidth>innerWidth+1)throw Error('Narrow viewport overflow')
  await report('listener playback')
  await click('Suggest song')
  await click('🌷')
  $('input[placeholder="Message the room"]').value='hello'
  await click('Send message')
  await wait(()=>$('#audio').paused&&Math.abs($('#audio').currentTime-12)<1,'room seek')
  $('input[placeholder="Message the room"]').value='synchronized'
  await click('Send message')
  await wait(()=>dialog().includes('Room ended'),'room closure')
  await report('closed for listener')
 }
}
run().catch(e=>report('ERROR '+(host?'owner ':'listener ')+e.message))
