// In-app song sheet. Lyrics previews are never cached or treated as timing data.
import {norm,parseLyrics,lookupLyrics} from './lyrics.js'
export function matchLyrics(rows,title,artist){
 const matches=rows.filter(r=>norm(r.trackName)===norm(title)&&norm(r.artistName)===norm(artist)&&r.plainLyrics)
 return matches.length&&matches.every(r=>r.plainLyrics===matches[0].plainLyrics)?matches[0].plainLyrics:null
}
export function lyricsPanel(root,t,raw,el,enabled){
 const block=el('section','songWords'),label=el('h3','','Lyrics'),lines=el('div','songLines','Checking for lyrics…')
 lines.dir='auto'
 block.append(label,lines);root.append(block)
 async function load(){
  const saved=await raw
  if(saved){
   lines.textContent=saved.plainLyrics||parseLyrics(saved).map(x=>x.text).join('\n')
   if(lines.textContent){label.textContent='Lyrics · saved';return}
  }
  if(!enabled||!t.artist||!t.title||t.source==='local'||t.source==='upload'){
   lines.textContent=t.source==='local'||t.source==='upload'?'Play this song and import an LRC file to add lyrics.':'No verified lyrics available.'
   return
  }
  if(t.duration>0){
   const exact=await lookupLyrics(t,t.duration)
   lines.textContent=exact?.plainLyrics||parseLyrics(exact).map(x=>x.text).join('\n')
  }else{
   const query=new URLSearchParams({track_name:t.title,artist_name:t.artist})
   const res=await fetch('https://lrclib.net/api/search?'+query,{signal:AbortSignal.timeout(8000)})
   if(res.ok)lines.textContent=matchLyrics(await res.json(),t.title,t.artist)||''
   else lines.textContent=''
  }
  if(lines.textContent)label.textContent='Lyrics · LRCLIB'
  else lines.textContent='No exact lyrics match available.'
 }
 load().catch(()=>{lines.textContent='Lyrics unavailable right now.'})
}
