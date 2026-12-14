// Only parsed user commands can call player methods. Never evaluate model output.
export function parsePlayback(input){
 const q=String(input).trim().replace(/[.!?؟]+$/,'').replace(/^(?:tulip[, ]+)?(?:(?:please|can you|could you|would you)\s+)*/i,'').replace(/\s+please$/i,'')
 const actions=[
  ['pause',/^(?:pause|stop|jooji|توقف|إيقاف|أوقف)(?: the (?:music|video|song))?$/i],
  ['resume',/^(?:play|resume|continue|sii wad|استمر|تابع|شغل)$/i],
  ['next',/^(?:skip|next|skip to next|xiga|التالي)(?: song| track| video)?$/i],
  ['previous',/^(?:previous|back|kii hore|السابق)(?: song| track| video)?$/i],
  ['mute',/^(?:mute|كتم|aamus)$/i],['unmute',/^(?:unmute|إلغاء الكتم)$/i]
 ]
 for(const [action,pattern] of actions)if(pattern.test(q))return {action}
 const n=q.replace(/[٠-٩]/g,x=>String(x.charCodeAt(0)-1632)).match(/^(?:(?:set|change|turn) (?:the )?)?(?:volume|sound|الصوت|codka)(?: to| at)?\s*(\d{1,3})\s*(?:%|٪|percent)?$/i)
 if(n)return {action:'volume',value:Math.min(100,+n[1])}
 if(/^(?:volume up|louder|codka kordhi|ارفع الصوت)$/i.test(q))return {action:'adjust',value:10}
 if(/^(?:volume down|quieter|codka yaree|اخفض الصوت)$/i.test(q))return {action:'adjust',value:-10}
 if(/^(?:play|show me) (?:the )?(?:top artists?|top songs|music chart|trending|my mix|my favorites|the lyrics|lyrics)$/i.test(q))return null
 const m=q.match(/^(play|watch|put on|show me|ii daar|شغل|شغّل|اعرض|karaoke|video|audio)\s+(.+)$/i)
 if(!m)return null
 let text=m[2].trim().replace(/^(?:the )?(?:song|track)\s+(?=.+\s+by\s+)/i,'')
 const prefix=text.match(/^(?:the )?(music video|video|audio|karaoke|فيديو|صوت|كاريوكي|muuqaal|cod)(?: version)?(?: of| for)?\s+(.+)$/i)
 if(prefix)text=prefix[2]
 const tail=text.match(/\s+(?:(?:as|in|on) )?(audio only|audio|youtube|video|karaoke|فيديو|صوت|كاريوكي|muuqaal|cod)$/i)
 if(tail)text=text.slice(0,-tail[0].length)
 const type=tail?.[1]||prefix?.[1]||m[1]
 const mode=/karaoke|كاريوكي/i.test(type)?'karaoke':/video|watch|youtube|فيديو|muuqaal/i.test(type)?'video':/audio|صوت|^cod$/i.test(type)?'audio':'auto'
 if(!text||/^(?:it|that|again|the previous one|(?:the )?(?:first|second|third|1|2|3)(?: one)?|something by .+|by .+)$/i.test(text))return null
 const pair=text.match(/^(.+?)\s+(?:by|بصوت|oo uu qaado|oo ay qaaddo)\s+(.+)$/i)
 const clean=value=>value.trim().replace(/^["“](.*)["”]$/,'$1')
 return {action:'play_song',mode,title:clean(pair?pair[1]:text),artist:clean(pair?pair[2]:'')}
}

export async function music_control(command,device){
 const {action,value}=command
 if(!device)return 'Choose a recording first.'
 if(action==='resume'||action==='pause'){
  try{await (action==='resume'?device.play():device.pause())}
  catch{return 'Press Play on the player to continue.'}
  return device.isVideo?'Check the video controls for playback status.':device.paused()?'Playback paused.':'Playing.'
 }
 if(action==='previous'||action==='next'){
  return device.step(action==='next'?1:-1)?'Track change requested.':'No more recordings in this direction.'
 }
 if(action==='volume'||action==='adjust'){
  if(!Number.isFinite(value))return 'Choose a volume between 0 and 100.'
  const target=Math.round(Math.max(0,Math.min(100,(action==='adjust'?device.volume():0)+value)))
  device.setVolume(target)
  if(target)device.mute(false)
  return 'Volume requested at '+target+'%.'
 }
 if(action==='mute'||action==='unmute'){
  device.mute(action==='mute')
  return action==='mute'?'Mute requested.':'Sound requested.'
 }
 return 'Try pause, resume, skip or volume 50.'
}

export function audioDevice(audio,change,setVolume){
 return {
  play:()=>audio.play(),pause:()=>audio.pause(),paused:()=>audio.paused,
  step:change,volume:()=>audio.volume*100,setVolume:n=>setVolume(n/100),mute:v=>{audio.muted=v}
 }
}
export function videoDevice(player,change){
 return {
  isVideo:true,play:()=>player.playVideo(),pause:()=>player.pauseVideo(),step:change,
  volume:()=>player.getVolume(),setVolume:v=>player.setVolume(v),
  mute:v=>v?player.mute():player.unMute()
 }
}

export function openKaraoke(){
 document.getElementById('fullLyrics').classList.add('karaoke')
 document.getElementById('lyricFull').click()
}
