import {lookupLyrics,parseLRC,lineAt} from './lyrics.js'
import {matchLyrics} from './song-lyrics.js'

// Read only official playback position and duration. No access to audio or video data.
export function lyricCandidate(track){
 if(track.artistName&&track.song)return {title:track.song,artist:track.artistName}
 // Label channels sometimes credit the performer only in the video title.
 const pair=track.song?.split(/\s+[-–—]\s+/)
 if(pair?.length===2&&pair.every(s=>s.trim()))return {title:pair[1].trim(),artist:pair[0].trim()}
 return null
}
export function videoKaraoke({root,track,el,btn,player}){
 const box=el('section','videoKaraoke expanded')
 const heading=el('div','vkHead'),status=el('small','vkStatus','Waiting for playback…')
 const lines=el('div','songLines vkLines'),tools=el('div','vkTools')
 const file=el('input')
 file.type='file';file.accept='.lrc';file.hidden=true
 const importButton=btn('Import LRC',()=>file.click())
 const focus=btn('Compact',()=>{
  const large=box.classList.toggle('expanded')
  focus.textContent=large?'Compact':'Expand'
  focus.setAttribute('aria-pressed',String(large))
  follow=true;sync(true)
 })
 focus.setAttribute('aria-pressed','true')
 heading.append(el('strong','','Karaoke'),focus,importButton,file)
 const shift=el('input'),offsetLabel=el('label','','Timing (s) ')
 shift.type='number';shift.step='0.1';shift.min='-120';shift.max='120';shift.value='0'
 offsetLabel.append(shift)
 const resume=btn('Follow',()=>{follow=true;sync(true)})
 tools.append(offsetLabel,resume)
 tools.hidden=true
 lines.dir='auto';lines.tabIndex=0
 box.append(heading,status,lines,tools);root.replaceChildren(box)
 let rows=[],position=-2,offset=0,follow=true,dead=false,started=false,manual=false
 const controller=new AbortController()
 let automatic=true,waitingForClock=false
 try{automatic=localStorage.getItem('mp8:autoLyrics')!=='false'}catch{}
 const known=lyricCandidate(track)
 if(!automatic||!known){
  status.textContent=automatic?'Artist unconfirmed · import timed lyrics':'Automatic lyrics off · import timed lyrics'
  lines.hidden=true
 }
 function clock(){
  const p=player()
  if(!p?.getCurrentTime)return null
  const url=p.getVideoUrl?.()
  if(url){
   try{const id=new URL(url).searchParams.get('v');if(id&&id!==track.id)return null}catch{return null}
  }
  return p
 }
 function sync(force=false){
  const p=clock()
  if(!p||!rows.length)return
  const now=p.getCurrentTime()
  if(!Number.isFinite(now))return
  const next=lineAt(rows,now,offset)
  if(next!==position||force){
   const old=lines.children[position]
   if(old){old.removeAttribute('aria-current');old.querySelectorAll('.sung').forEach(x=>x.classList.remove('sung'))}
   position=next
   const current=lines.children[next]
   if(current){
    current.setAttribute('aria-current','true')
    if(follow)lines.scrollTop=current.offsetTop-(lines.clientHeight-current.offsetHeight)/2
   }else if(follow&&next<0)lines.scrollTop=0
  }
  const row=rows[next]
  if(row?.words.length)row.words.forEach((word,i)=>{
   lines.children[next].children[i].classList.toggle('sung',word.start<=now+offset/1000)
  })
 }
 function display(parsed,source){
  rows=parsed;position=-2;follow=true
  lines.hidden=false;tools.hidden=false;status.textContent=source+' · Tap a line to jump'
  lines.replaceChildren(...rows.map(row=>{
   const line=btn('',()=>{
    const p=clock()
    if(!p?.seekTo){status.textContent='Start the video to use timing controls.';return}
    follow=true
    p.seekTo(Math.max(0,row.at-offset/1000),true)
   },'vkLine')
   line.dir='auto'
   if(row.words.length)for(const word of row.words)line.append(el('span','',word.text))
   else line.textContent=row.text||'♪'
   return line
  }))
  sync(true)
 }
 shift.oninput=()=>{offset=Math.max(-120,Math.min(120,Number(shift.value)||0))*1000;sync(true)}
 for(const event of ['wheel','touchmove','keydown'])lines.addEventListener(event,()=>{follow=false},{passive:true})
 file.onchange=async()=>{
  const f=file.files[0];file.value=''
  if(!f)return
  try{
   if(f.size>2000000||!f.name.toLowerCase().endsWith('.lrc'))throw Error()
   const parsed=parseLRC(await f.text())
   if(dead)return
   if(!parsed.length||parsed.length>5000||parsed.some(row=>!Number.isFinite(row.at)))throw Error()
   manual=true;controller.abort();display(parsed,'Imported LRC')
  }catch{status.textContent='Choose a timed .lrc file under 2 MB.'}
 }
 async function lookup(duration){
  started=true
  status.textContent='Matching lyrics…'
  const t=known
  const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(12000)])
  try{
   const raw=duration?await lookupLyrics(t,duration,signal):null
   if(dead||manual)return
   const parsed=parseLRC(raw?.syncedLyrics||'')
   if(parsed.length&&parsed.length<=5000){display(parsed,'LRCLIB');return}
   let plain=raw?.plainLyrics
   if(!plain){
    const query=new URLSearchParams({track_name:t.title,artist_name:t.artist})
    const r=await fetch('https://lrclib.net/api/search?'+query,{signal})
    if(r.ok)plain=matchLyrics(await r.json(),t.title,t.artist)
   }
   if(dead||manual)return
   status.textContent=plain?'LRCLIB · Text only. Import LRC to sync.':'No timed match. Import LRC to sync.'
   lines.textContent=plain||'';lines.hidden=!plain
  }catch{
   if(!dead&&!manual){lines.hidden=true;status.textContent='Lyrics unavailable. Import LRC to sync.'}
  }finally{if(!duration)waitingForClock=true}
 }
 const since=Date.now()
 function tick(){
  if(dead||!box.isConnected||document.hidden)return
  if((!started||waitingForClock)&&!manual&&automatic&&known){
   const duration=clock()?.getDuration?.()
   if(Number.isFinite(duration)&&duration>0){waitingForClock=false;lookup(duration)}
   else if(!started&&Date.now()-since>10000)lookup(0)
  }
  sync()
 }
 const timer=setInterval(tick,150)
 return ()=>{dead=true;clearInterval(timer);controller.abort()}
}
