import {openKaraoke} from './playback.js'
import {lyricsPanel} from './song-lyrics.js'
import {credit} from './discovery.js'
import {request,studio} from './studio.js'
import {video} from './video.js'
import {fold} from './catalog-v4.js'

export function songQuery(title,artist=''){
 const text=title.trim(),by=artist.trim()
 const split=!by&&text.match(/^(.+?)\s+by\s+(.+)$/i)
 return {title:split?split[1]:text,artist:split?split[2]:by}
}
export function songFinder({el,btn,modal,audio,read,dbOperation,imageBox,playTrack,state,settings,render}){
 let active
 function reset(){active=null}
 function search(title,artist){
  const terms=songQuery(title,artist)
  const task=active={...terms,rows:[],loading:!!studio.youtube}
  if(!task.loading)return
  request('youtube',{query:[terms.title,terms.artist].filter(Boolean).join(' ').slice(0,120)}).then(rows=>{
   task.rows=rows.map(credit)
   for(const r of task.rows){
    if(terms.artist&&terms.title&&fold(r.song)===fold(terms.artist+' '+terms.title)){
     r.artistName=terms.artist;r.song=terms.title
    }
   }
  }).catch(()=>{task.error=true}).finally(()=>{
   task.loading=false
   if(task===active&&state.page==='search'&&!state.subpage&&state.filter==='tracks')render()
  })
 }
 function show(container){
  if(!active)return
  const {title,artist,rows,loading,error}=active
  const same=(song,by)=>fold(song)===fold(title)&&(!artist||fold(by)===fold(artist))||
   !artist&&[fold(song+' '+by),fold(by+' '+song)].includes(fold(title))
  const exact=state.results.find(t=>!t.blocked&&!t.metadataOnly&&same(t.title,t.artist))
  const match=rows.find(r=>same(r.song,r.artistName))
  const best=match||rows[0]
  if(!best&&!exact){
   if(loading||error)container.append(el('p','sub',loading?'Checking online recordings…':'Online videos unavailable. Other results are below.'))
   return
  }
  const box=el('section','songSheet'),top=el('div','songHero'),info=el('div','songInfo')
  const t=exact||{title:best.song,artist:best.artistName,art:best.art}
  top.append(imageBox(t.art,'cover songSleeve'))
  info.append(el('small','',exact?'Matching recording':match?'YouTube · online':'YouTube · related result'),el('h2','',t.title),el('p','',t.artist||'Channel · '+(best?.channel||'Unknown')))
  const watch=r=>video({modal,el,btn,audio,settings,render,selected:r,queue:rows})
  if(exact){
   info.append(btn('Play song',()=>playTrack(t,state.results),'primary'))
   info.append(btn('Karaoke',async()=>{
    if(state.current?.key===t.key&&!audio.paused||await playTrack(t,state.results))openKaraoke()
   }))
  }else info.append(btn('Watch here',()=>watch(best),'primary'))
  top.append(info);box.append(top)
  const signature=[t.title,t.artist,t.key||best?.id].join('|')
  if(active.preview?.signature!==signature){
   const saved=exact?(state.current?.key===t.key&&state.lyricsRaw||dbOperation('readonly',s=>s.get(t.key),'lyrics').catch(()=>null)):null
   const lyrics=el('div')
   lyricsPanel(lyrics,t,saved,el,read('autoLyrics',true))
   active.preview={signature,lyrics}
  }
  box.append(active.preview.lyrics)
  container.append(box)
  const others=rows.filter(r=>exact||r!==best)
  if(others.length){
   const rail=el('div','ytRail')
   for(const r of others){
    const card=btn('',()=>watch(r),'ytCard')
    card.append(imageBox(r.art,'ytArt'),el('strong','',r.title),el('small','',r.channel))
    rail.append(card)
   }
   container.append(el('h3','','YouTube · play here'),rail)
  }
 }
 return {show,reset,search}
}
