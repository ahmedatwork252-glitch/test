import {optimizeCover} from './local-tags-v8.js'
import {summary,periodKey} from './garden.js'
export function aura(items){
 const key=items.slice(0,5).map(x=>x.artist).join('•')
 return [...key].reduce((n,c)=>(n*31+c.codePointAt(0))%360,322)
}
export function keepsake({read,write,el,btn,modal,state,allTracks,collection,dbOperation,saveState}){
 function open(title,tracks){
  document.getElementById('modal').close();collection(title,tracks)
 }
 function stories(prefix=periodKey()){
  const log=read('months',{}),list=summary(log,prefix)
  const v=modal('Listening stories'),page=el('section','story'),count=el('small')
  const names=new Map()
  for(const t of list)names.set(t.artist,(names.get(t.artist)||0)+t.seconds)
  const minutes=Math.round(list.reduce((n,x)=>n+x.seconds,0)/60)
  const cards=[[prefix,minutes+' minutes',list.length+' songs'],['Top artist',[...names].sort((a,b)=>b[1]-a[1])[0]?.[0],names.size+' artists'],['On repeat',list[0]?.title,list[0]?.artist],['Music aura',aura(list)+'°','Your top artists set this color']]
  let i=0,timer
  function display(){
   const [k,t,caption]=cards[i]
   page.style.setProperty('--hue',(aura(list)+i*43)%360)
   page.replaceChildren(el('small','',k),el('h2','',t||'Start listening'),el('p','',caption||''))
   count.textContent=(i+1)+' / '+cards.length
   if(!read('reduce',false)&&!matchMedia('(prefers-reduced-motion:reduce)').matches)page.animate([{opacity:.3,transform:'scale(.965)'},{opacity:1,transform:'scale(1)'}],{duration:420})
  }
  const advance=d=>{i=(i+d+cards.length)%cards.length;display()}
  const row=el('div','quick')
  row.append(btn('Previous',()=>advance(-1)),btn('Play story',e=>{
   const b=e.currentTarget
   if(timer){clearInterval(timer);timer=null;b.textContent='Play story';return}
   b.textContent='Pause'
   timer=setInterval(()=>{if(!page.isConnected||!page.closest('dialog').open){clearInterval(timer);return}advance(1)},4500)
  }),btn('Next',()=>advance(1)))
  const periods=el('select');periods.setAttribute('aria-label','Story period')
  for(const value of new Set([prefix,periodKey(),...Object.keys(log).sort().reverse(),...Object.keys(log).map(x=>x.slice(0,4))])){
   const o=el('option','',value);o.value=value;periods.append(o)
  }
  periods.onchange=()=>stories(periods.value)
  v.append(periods,page,count,row)
  display()
 }
 async function diary(t){
  const v=modal('Music diary'),box=el('div'),msg=el('p','sub')
  v.append(msg,box)
  try{
   const entries=await dbOperation('readonly',s=>s.getAll(),'diary')
   if(!t){
    if(!entries.length)msg.textContent='Open a song’s options to add your first memory.'
    for(const e of entries.sort((a,b)=>b.at-a.at)){
     const item=allTracks().find(x=>x.key===e.id)
     box.append(btn(e.title+' · '+new Date(e.at).toLocaleDateString(),()=>diary(item||{key:e.id,title:e.title})))
    }
    return
   }
   const existing=entries.find(x=>x.id===t.key),note=el('textarea'),image=el('img','diary-image'),file=el('input')
   let art=existing?.art||''
   if(art)image.src=art
   image.hidden=!art;image.alt='Personal memory'
   file.type='file';file.accept='image/jpeg,image/png,image/webp'
   note.maxLength=3000;note.rows=5;note.dir='auto';note.value=existing?.note||'';note.placeholder='What do you remember?'
   file.onchange=async()=>{
    const url=await optimizeCover(file.files[0])
    if(!url){msg.textContent='Choose a smaller image (up to 5 MB).';return}
    image.src=art=url;image.hidden=false
   }
   box.append(el('h3','',t.title),note,image,file,btn('Remove photo',()=>{image.hidden=true;art=''}),
    btn('Save on this device',async()=>{
     try{await dbOperation('readwrite',s=>s.put({id:t.key,title:t.title,note:note.value,art,at:Date.now()}),'diary');msg.textContent='Saved privately on this device.'}catch{msg.textContent='Storage unavailable.'}
    }))
   if(existing)box.append(btn('Delete memory',async()=>{if(confirm('Delete this memory?')){await dbOperation('readwrite',s=>s.delete(t.key),'diary');diary()}}))
  }catch{msg.textContent='Browser storage unavailable.'}
 }
 function explore(){
  const v=modal('For you'),pool=allTracks().filter(t=>!t.blocked&&!t.metadataOnly&&!state.hidden.includes(t.key))
  const today=new Date(),log=read('months',{}),seen=new Set(state.history.map(t=>t.artist))
  const old=new Set()
  for(const [month,tracks] of Object.entries(log)){
   if(month.slice(-2)!==periodKey(today).slice(-2)||Number(month.slice(0,4))>=today.getFullYear())continue
   for(const [key,item] of Object.entries(tracks)){
    if((item.days||[new Date(item.last).getDate()]).includes(today.getDate()))old.add(key)
   }
  }
  const gems=pool.filter(t=>!seen.has(t.artist)&&!state.events[t.key]?.plays).sort((a,b)=>(a.plays??Infinity)-(b.plays??Infinity))
  const genres=new Map()
  for(const t of pool)if(t.genre){if(!genres.has(t.genre))genres.set(t.genre,[]);genres.get(t.genre).push(t)}
  v.append(btn('Listening stories',()=>stories()),btn('Music diary',()=>diary()),btn('Hidden gems · '+gems.length,()=>open('New to you',gems.slice(0,25))),
   btn('On this day · '+old.size,()=>open('On this day',pool.filter(t=>old.has(t.key)))),
   el('p','sub','On this day uses locally recorded listening dates. Hidden gems highlights artists outside your recent history.'),
   el('h3','','Organized by genre'))
  for(const [name,tracks] of genres){
   const row=el('div','quick')
   row.append(btn(name+' · '+tracks.length,()=>open(name,tracks)),btn('Save playlist',e=>{
    state.lists.push({id:crypto.randomUUID(),name,tracks,keys:tracks.map(t=>t.key)})
    saveState();e.currentTarget.disabled=true
   }));v.append(row)
  }
 }
 return {diary,explore}
}
