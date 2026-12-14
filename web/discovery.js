import {openKaraoke} from './playback.js'
import {fold,parseCommand} from './catalog-v4.js'
import {searchLocal} from './local-search-v8.js'
import {request,studio} from './studio.js'
import {video} from './video.js'

function decode(s){
 return s.replace(/&(?:amp|quot|lt|gt|#39|#x27);/gi,x=>({'&amp;':'&','&quot;':'"','&lt;':'<','&gt;':'>','&#39;':"'",'&#x27;':"'"})[x.toLowerCase()])
}
export function credit(row){
 const channel=decode(row.artist),title=decode(row.title)
 const short=title.replace(/\s*[[(](?:official|lyrics?|music video|audio|visualizer)[^\])]*[\])]\s*$/i,'').trim()
 const parts=short.split(/\s+[-–—]\s+/)
 const tagged=/(?: - Topic|VEVO)$/i.test(channel)
 const name=channel.replace(/(?: - Topic|VEVO)$/i,'').trim()
 const same=parts.length===2&&fold(parts[0]).replaceAll(' ','')===fold(name).replaceAll(' ','')
 return {...row,title,channel,artistName:same?parts[0]:tagged?name:'',song:same?parts[1]:short}
}
export function libraryMatches(tracks,rows,query){
 const eligible=tracks.filter(t=>t.key&&!t.blocked&&!t.metadataOnly&&t.artist&&t.title)
 const exact=[]
 for(const r of rows){
  const names=[fold(r.song),fold(r.title)]
  for(const t of eligible){
   const by=fold(t.artist),title=fold(t.title)
   if(!by||!title)continue
   if((names.includes(title)&&fold(r.artistName)===by)||names.includes(by+' '+title)||names.includes(title+' '+by))exact.push(t)
  }
 }
 const direct=query?searchLocal(eligible,query,6):[]
 return [...new Map([...exact,...direct].map(t=>[t.key,t])).values()].slice(0,6)
}
export function topCredits(rows){
 const seen=new Set()
 return rows.filter(r=>{
  const id=fold(r.artistName)
  if(!id||seen.has(id))return false
  seen.add(id);return true
 }).slice(0,8)
}

export function discovery({el,btn,modal,audio,settings,render,tracks,playTrack,answer,chat,companion,submit}){
 const locale=navigator.language.match(/-([A-Z]{2})$/)?.[1]||'US'
 let region=locale
 try{const saved=localStorage.getItem('mp8:chartRegion');if(/^[A-Z]{2}$/.test(saved))region=saved}catch{}
 let cache,pending,previous='',last=[],lastLocal=[],offer=''
 const popular=()=>{
  if(cache?.until>Date.now())return Promise.resolve(cache.rows)
  if(!pending)pending=request('youtube',{chart:true,region}).then(data=>{
   const rows=data.map(credit)
   cache={until:Date.now()+900000,rows}
   return rows
  }).finally(()=>{pending=null})
  return pending
 }
 function watch(t,queue=last){
  if(chat.open)chat.close()
  video({modal,el,btn,audio,render,settings,selected:t,queue})
 }
 function card(t,queue){
  const button=btn('',()=>watch(t,queue),'ytCard')
  const art=el('div','ytArt')
  if(t.art){
   const img=el('img');img.alt='';img.src=t.art;img.loading='lazy';img.referrerPolicy='no-referrer'
   art.append(img)
  }
  art.append(el('span','','▶ YouTube'))
  button.append(art,el('strong','',t.title),el('small','',t.channel))
  return button
 }
 function artistButtons(rows){
  const list=el('div','quick ytArtists')
  for(const t of topCredits(rows))list.append(btn(t.artistName,()=>{if(!document.getElementById('ytEnabled').checked)return answer('Enable YouTube search to find this artist.');submit('Find '+t.artistName)}))
  return list
 }
 function home(root){
  if(!studio.youtube)return
  const section=el('section','section youtubeShelf'),head=el('div','section-head')
  head.append(el('h2','','Popular on YouTube'),btn('Search YouTube',()=>video({modal,el,btn,audio,render,settings})))
  const location=btn(region,()=>{
   const v=modal('YouTube music chart')
   const label=el('label','field','Two-letter country code')
   const input=el('input');input.maxLength=2;input.value=region;label.append(input)
   const error=el('p','sub','Availability depends on YouTube. Search works independently of the chart.')
   v.append(label,error,btn('Show chart',()=>{
    const next=input.value.trim().toUpperCase()
    if(!/^[A-Z]{2}$/.test(next)){error.textContent='Enter a two-letter code such as KE or US.';return}
    region=next;cache=null;pending=null
    try{localStorage.setItem('mp8:chartRegion',region)}catch{}
    v.closest('dialog').close();render()
   },'primary'))
  })
  location.setAttribute('aria-label','Change chart region · '+region)
  location.disabled=!!pending
  head.querySelector('h2').append(location)
  const rail=el('div','ytRail','Loading music…')
  section.append(head,rail);root.append(section)
  popular().then(rows=>{
   if(!section.isConnected)return
   rail.replaceChildren(...rows.slice(0,10).map(t=>card(t,rows)))
   if(!rows.length)rail.textContent='No music chart for this region. Try Search YouTube.'
   const names=topCredits(rows)
   if(names.length){
    const chips=el('div','quick ytArtists')
    for(const t of names)chips.append(btn(t.artistName,()=>video({modal,el,btn,audio,render,settings,query:t.artistName})))
    section.append(el('h3','','Artists in this chart'),chips)
   }
  }).catch(()=>{rail.textContent='Chart unavailable. Try another region or search YouTube.'}).finally(()=>{location.disabled=false})
 }
 function reset(){previous='';last=[];lastLocal=[];offer=''}
 async function handle(q,cloud,yt,panel){
  const epoch=companion.epoch
  const current=()=>chat.open&&companion.epoch===epoch
  const speak=text=>{
   if(!current())return
   if(cloud)previous=(q.slice(0,260)+' — '+text).slice(0,600)
   answer(text)
  }
  const intent=parseCommand(q)
  const language=/[\u0600-\u06ff]/.test(q)?'ar':/\b(hees|heesta|salaan|ii|yaa|kale|daar|raadi|maxaad|fanaaniinta)\b/i.test(q)?'so':'en'
  const localize=(en,so,ar)=>language==='ar'?ar:language==='so'?so:en
  if(!['none','search','play_search'].includes(intent.action)||/^(?:find by lyrics|lyrics containing|create|generate|make|samee|أنشئ|اصنع)\b/i.test(q))return false
  if(q.length>400){speak('Please keep your request under 400 characters.');return true}
  const yes=/^(?:yes|sure|yes please|go ahead|haan|نعم)[.!]?$/i.test(q)
  if(yes&&offer==='artist')q='more by them'
  else if(yes&&offer==='play')q='play it'
  offer=''
  const first=last[0]
  const artist=lastLocal[0]?.artist||first?.artistName
  if(/^(who (sings|sang|is the artist)|whose song|who is this by|من يغني|yaa qaaday)/i.test(q)&&!/(?:sings|sang)\s+(?!it|this|that)/i.test(q)){
   if(artist)offer='artist'
   speak(artist?localize('The artist is '+artist+'. Want more by them?','Waxaa qaadaya '+artist+'. Heeso kale ma kuu raadiyaa?','الفنان هو '+artist+'. هل تريد المزيد من أغانيه؟'):first?'The channel is '+first.channel+'. I can’t confirm the performer.':'Which song do you mean?');return true
  }
  const pick=q.match(/^(?:play|open|watch) (?:the )?(first|second|third|1|2|3|it|that)(?: one)?[.!]?$/i)
  if(pick&&(first||lastLocal.length)){
   const i=({second:1,third:2,2:1,3:2})[pick[1].toLowerCase()]||0
   if(lastLocal[i]&&!/^watch/i.test(q)){chat.close();playTrack(lastLocal[i],lastLocal)}
   else if(last[i])watch(last[i])
   else speak('I don’t have that many results. Try the first one.')
   return true
  }
  const more=/^(more|another|something else|more like this|غيرها|kale)$/i.test(q)
  if(more&&!first)return false
  let chart=/\b(?:top artists?|trending|popular songs|music chart|top songs)\b|أفضل الفنانين|fanaaniinta ugu/i.test(q)
  const again=more||/more (?:songs )?(?:by|from) (?:them|him|her|that artist)/i.test(q)
  let query=again?(artist||first?.channel):intent.query
  const greet=/^(hello|hi|hey|salaan|مرحبا|how are you|who are you|thanks|thank you|help|what can you do)[!?. ]*$/i.test(q)
  if(!yt&&intent.query&&!again)return false
  const mix=/^(?:surprise me|focus|relax|daily mix|my mix|recommend for me)$/i.test(q)
  if(mix&&tracks().length){last=[];lastLocal=[];return false}
  if(chart&&!yt){
   speak(studio.youtube?'Select YouTube above, then ask for the top artists again.':'Connect YouTube in Settings to explore the music chart.')
   return true
  }
  if(!chart&&!query&&cloud){
   document.getElementById('djAnswer').textContent='Thinking…'
   const {turn}=await request('dj-talk',{prompt:q,previous}).catch(()=>({}))
   if(!current()||!document.getElementById('djEnabled').checked)return true
   if(turn?.kind==='chat'){speak(turn.reply);return true}
   if(!turn&&!greet&&!/^(?:can you |please )?(?:find|play|search|recommend|suggest|show me|put on)\s/i.test(q)){
    speak('Gemini couldn’t answer just now. Try “find” followed by the song or artist.')
    return true
   }
   if(turn?.kind==='popular')chart=true
   if(turn?.kind==='music')query=turn.query
  }
  if(chart&&!yt){speak('Enable YouTube in Mahawi to check the chart.');return true}
  if(greet&&!query){
   speak(localize(/thank/i.test(q)?'Anytime! Want one more song?':'What are you in the mood for today?','Maxaad maanta jeclaan lahayd inaad dhageysato?','ماذا تحب أن تسمع اليوم؟'))
   return true
  }
  if(!query&&!chart&&!yt)return false
  if(!query&&!chart&&!mix&&!/^(?:please |can you |could you |would you )?(?:play|find|search|recommend|suggest|show me|put on|شغل|ابحث|ii daar|ii raadi)\s/i.test(q)&&!/^.+ on youtube[.!]?$/i.test(q)){
   speak('Tell me “find” and the song title, or turn on Gemini DJ to chat with me.')
   return true
  }
  query=(query||q).replace(/^(?:(?:please|can you|could you|would you)\s+)*(?:play|find|search for|put on|show me|give me|suggest|recommend)\s+(?:me\s+)?/i,'').replace(/\s+on youtube[.!?]*$/i,'').trim().slice(0,120)
  if(!query)return false
  panel.replaceChildren()
  const useYT=yt&&document.getElementById('ytEnabled').checked
  let rows=[],error=false
  if(useYT){
   document.getElementById('djAnswer').textContent=chart?'Checking the music chart…':'Looking on YouTube and in your library…'
   try{rows=chart?await popular():(await request('youtube',{query})).map(credit)}
   catch{error=true}
   if(!current()||!document.getElementById('ytEnabled').checked)return true
  }
  if(more)rows=rows.filter(r=>!last.some(old=>old.id===r.id))
  const local=libraryMatches(tracks(),rows,chart?'':query).filter(t=>!more||!lastLocal.some(x=>x.key===t.key))
  if(!local.length&&!rows.length&&!useYT){
   if(cloud&&query&&!intent.query){speak('No match in your lists. Enable YouTube search to check there.');return true}
   return false
  }
  last=rows;lastLocal=local
  if(local.length){
   panel.append(el('strong','','In your song lists'))
   local.forEach((t,i)=>panel.append(btn((i+1)+' · '+t.title+' — '+t.artist,()=>{chat.close();playTrack(t,local)})))
  }
  if(rows.length){
   const names=topCredits(rows)
   if(names.length)panel.append(el('strong','',chart?'Artists in the YouTube chart · '+region:'Artists from the results'),artistButtons(rows))
   const rail=el('div','ytRail');rail.append(...rows.slice(0,8).map(t=>card(t,rows)))
   panel.append(el('strong','','YouTube · online only'),rail)
  }
  const t=local[0],r=rows[0]
  if(t&&!chart)offer='play'
  if(chart&&r){
   const names=topCredits(rows).slice(0,3).map(t=>t.artistName)
   speak(names.length?'On the '+region+' music chart I found '+names.join(', ')+'. Which artist should we explore?':'Here’s the '+region+' music chart. Pick a video to watch.')
  }else if(t)speak(localize((error?'YouTube didn’t respond, but I found ':'I found ')+t.title+' by '+t.artist+' in your song lists. Want me to play it?','Waxaan helay '+t.title+' oo uu qaado '+t.artist+'. Ma kuu daaraa?','وجدت '+t.title+' بصوت '+t.artist+' في مكتبتك. هل أشغّلها؟'))
  else if(r)speak(localize(r.artistName?'Try '+r.song+' by '+r.artistName+'. I found it on YouTube.':'I found '+r.title+' on the YouTube channel '+r.channel+'.','Waxaan helay '+r.title+' oo ku jirta kanaalka '+r.channel+'.','وجدت '+r.title+' على قناة '+r.channel+'.'))
  else speak(error?'YouTube is unavailable and I couldn’t match that locally. Try again shortly.':'I couldn’t match that. Can you give me a few words from the title or the artist’s name?')
  document.getElementById('djAnswer').scrollIntoView({block:'nearest'})
  return true
 }
 async function play_song(spec,allowVideo){
  const {title,artist,mode}=spec
  const epoch=companion.epoch
  const valid=()=>chat.open&&epoch===companion.epoch
  const matches=(name,by)=>fold(name)===fold(title)&&(!artist||fold(by)===fold(artist))
  const audioMatches=tracks().filter(t=>!t.blocked&&!t.metadataOnly&&matches(t.title,t.artist))
  async function playAudio(t){
   chat.close()
   if(await playTrack(t,audioMatches)&&mode==='karaoke')openKaraoke()
  }
  if(mode!=='video'&&audioMatches.length===1){await playAudio(audioMatches[0]);return true}
  const panel=document.getElementById('djResults')
  if(mode!=='video'&&audioMatches.length>1){
   panel.replaceChildren(...audioMatches.map(t=>btn(t.title+' · '+t.artist+' · '+t.source,()=>playAudio(t))))
   answer('I found several versions. Which one?')
   return true
  }
  // Audio-only and karaoke requests must never use a hidden video.
  if(mode==='audio'||mode==='karaoke')return false
  if(!allowVideo){
   if(mode==='video'){answer('Enable YouTube in TULIP to find a video.');return true}
   return false
  }
  let rows
  try{rows=(await request('youtube',{query:[title,artist].filter(Boolean).join(' ').slice(0,120)})).map(credit)}
  catch{rows=[]}
  if(!valid()||!document.getElementById('ytEnabled').checked)return true
  if(!rows.length){
   if(mode!=='video')return false
   answer('No playable video returned. Check your connection or try a different title.')
   return true
  }
  const exact=rows.filter(r=>matches(r.song,r.artistName)||(artist&&fold(r.song)===fold(artist+' '+title)))
  last=rows;lastLocal=[];offer=''
  if(exact.length===1){watch(exact[0],rows);return true}
  const rail=el('div','ytRail')
  rail.append(...rows.map(t=>card(t,rows)))
  panel.replaceChildren(rail)
  answer(exact.length?'Several versions match. Pick one to play.':'I couldn’t confirm an exact match. Do any of these look right?')
  return true
 }
 return {home,handle,reset,play_song}
}
