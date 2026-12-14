// Original user-supplied lines and translations stay on this device.
export function stamp(lines,index,time){
 if(index<0||index>=lines.length||!Number.isFinite(time)||time<0||index&&time<=lines[index-1].at)throw Error('Mark each line later than the previous one.')
 const next=lines.slice()
 const row=lines[index],delta=time-(row.at??time)
 const shift=value=>value==null?value:value+delta
 next[index]={...row,at:time,end:shift(row.end),words:row.words?.map(w=>({...w,start:shift(w.start),end:shift(w.end)}))}
 return next
}
export function verses({state,audio,btn,el,modal,showLyrics,storeLyrics,read,write,jumpLyric}){
 const full=document.getElementById('fullLyrics')
 const blur=el('input');blur.type='range';blur.min=0;blur.max=60
 blur.value=read('blur',30)
 const label=el('label','','Blur');label.append(blur)
 const paint=()=>full.style.setProperty('--blur',blur.value+'px')
 blur.oninput=()=>{paint();write('blur',blur.value)};paint()
 const controls=document.getElementById('fullLyricsOptions')
 for(const [key,title,defaultValue] of [['latin','Arabic transliteration',false],['backing','Backing vocals',true],['translated','Translations',true],['focusLine','Focus current line',false]]){
  const l=el('label','switch',title),x=el('input')
  x.type='checkbox';x.checked=read(key,defaultValue);l.prepend(x);controls.append(l)
  full.classList.toggle(key,x.checked)
  x.onchange=()=>{full.classList.toggle(key,x.checked);write(key,x.checked)}
 }
 const ink=el('input'),inkLabel=el('label','','Highlight')
 ink.type='color';ink.value=read('lyricInk','#ffffff')
 ink.oninput=()=>{full.style.setProperty('--ink',ink.value);write('lyricInk',ink.value)}
 ink.oninput();inkLabel.append(ink);controls.append(inkLabel)
 controls.append(btn('Fullscreen',async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{full.classList.toggle('focusLine')}
 }))
 function editor(){
  const track=state.current,raw=state.lyricsRaw
  const v=modal('Lyrics workshop'),msg=el('p','sub')
  if(!track||!raw){v.append(el('p','','Import lyrics first.'));return}
  let rows=state.lyrics.length?[...state.lyrics]:(raw.plainLyrics||'').split(/\r?\n/).filter(l=>l.trim()).map(text=>({text}))
  if(!rows.length){v.append(el('p','','No lines available.'));return}
  let index=0
  const stage=el('div','verse-stage'),translation=el('textarea'),rights=el('input'),ok=el('label','switch','I have permission to use these translations and share selected lyrics.')
  rights.type='checkbox';ok.prepend(rights)
  translation.placeholder='One translated line per original line';translation.dir='auto';translation.rows=5
  translation.value=(raw.translations||[]).join('\n')
  const refresh=()=>{
   const row=rows[index]
   stage.replaceChildren(el('small','',(index+1)+' / '+rows.length+' · '+(row.at?.toFixed(2)??'—')+' s'),el('h3','',row.text))
  }
  const move=d=>{index=Math.max(0,Math.min(rows.length-1,index+d));refresh()}
  const safe=fn=>async()=>{
   try{if(state.current!==track)throw Error('Song changed. Reopen the workshop.');msg.textContent='';await fn()}
   catch(e){msg.textContent=e.message}
  }
  const buttons=el('div','quick')
  buttons.append(btn('Previous',()=>move(-1)),btn('Next',()=>move(1)),btn('Play / pause',safe(()=>audio.paused?audio.play():audio.pause())),btn('Jump',safe(()=>{if(!Number.isFinite(rows[index].at))throw Error('Mark this line first.');jumpLyric(rows[index].at)})))
  const shade=el('input'),cardStyle=el('label','switch','Card color')
  shade.type='color';shade.value=read('cardColor','#602e50');shade.oninput=()=>write('cardColor',shade.value)
  cardStyle.prepend(shade)
  v.append(stage,buttons,msg,cardStyle,btn('Mark now & advance',safe(()=>{
   rows=stamp(rows,index,audio.currentTime+Number(read('lyricOffset:'+track.key,0))/1000);move(1)
  })),translation,ok,btn('Save timing & translation',safe(async()=>{
   if(rows.some((r,i)=>!Number.isFinite(r.at)||i&&rows[i-1].at>r.at))throw Error('Mark every line in increasing order.')
   const translations=translation.value.trim()?translation.value.split(/\r?\n/):[]
   if(translations.length&&(!rights.checked||translations.length!==rows.length))throw Error('Check permission and enter one translation per line.')
   const data={...raw,timedLines:rows,translations}
   await storeLyrics(track,data)
   if(state.current===track)showLyrics(data)
   document.getElementById('modal').close()
  })),btn('Save selected line as a card',safe(()=>{
   if(!rights.checked)throw Error('Confirm permission first.')
   const canvas=el('canvas');canvas.width=canvas.height=1080
   const c=canvas.getContext('2d'),g=c.createLinearGradient(0,0,1080,1080)
   g.addColorStop(0,shade.value);g.addColorStop(1,'#231127');c.fillStyle=g;c.fillRect(0,0,1080,1080)
   c.textAlign='center';c.fillStyle='#ffbdd6';c.font='bold 34px sans-serif';c.fillText('MahawiPlay',540,150)
   c.font='64px serif';c.fillStyle='white';c.direction=/\p{Script=Arabic}/u.test(rows[index].text)?'rtl':'ltr'
   const lines=['']
   for(const word of rows[index].text.split(/\s+/)){
    const joined=(lines.at(-1)+' '+word).trim()
    if(c.measureText(joined).width>900&&lines.at(-1))lines.push(word)
    else lines[lines.length-1]=joined
   }
   if(lines.length>6)throw Error('Select a shorter line.')
   lines.forEach((l,i)=>c.fillText(l,540,555+(i-(lines.length-1)/2)*85,900))
   c.font='36px sans-serif';c.fillStyle='#aeebc5';c.fillText(track.title+' · '+track.artist,540,930,940)
   const a=el('a');a.download='Mahawi-lyrics.png';a.href=canvas.toDataURL();a.click()
  })))
  refresh()
 }
 document.getElementById('fullLyricsOptions').append(label,btn('Lyrics workshop',editor))
}
