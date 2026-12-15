import React,{useEffect,useRef} from 'react'
import {X,Plus,Check,Trash2} from 'lucide-react'
import {Icon,Art,Badge,Empty,useMusic} from './Music'
import {has} from '../hooks/useLibrary'

export function Sheet({dialog}){
  const {p,lib,open}=useMusic(),ref=useRef()
  const {type,id,track}=dialog
  const list=lib.lists.find(l=>l.id===id)
  const close=()=>open(null)
  useEffect(()=>{ref.current.showModal()},[])
  const title={queue:'Play queue',add:'Add to playlist',create:'New playlist',rename:'Rename playlist',remove:'Delete playlist?',drop:'Remove song?'}[type]
  function submit(e){
    e.preventDefault()
    const name=e.target.elements.title.value.trim()
    if(!name)return
    if(type==='create'){
      const key=lib.create(name,track)
      if(!track)location.hash='/playlist/'+key
    }else lib.rename(id,name)
    close()
  }
  return <dialog ref={ref} onCancel={close} onClick={e=>{if(e.target===ref.current)close()}} aria-label={title}>
    <div className="sheet">
      <div className="sectionHead"><h2>{title}</h2><Icon label="Close" onClick={close}><X/></Icon></div>
      {type==='queue'&&(p.queue.length?p.queue.map((t,i)=><div key={i} className={'mini '+(p.index===i?'current':'')}>
        <Art item={t}/><button className="meta" onClick={()=>{p.start(p.queue,i);close()}}>{t.title}<small>{t.by}</small></button>
        <Badge track={t} full={p.index===i&&p.video}/>
        <Icon label={'Remove '+t.title} disabled={p.index===i} onClick={()=>p.remove(i)}><X/></Icon>
      </div>):<Empty>Add a track to start your queue.</Empty>)}
      {type==='add'&&<>
        <p className="truncate">{track.title} · {track.by}</p>
        <button className="pill" onClick={()=>open({type:'create',track})}><Plus/>New playlist</button>
        {lib.lists.map(l=><button className="choice" key={l.id} disabled={has(l.tracks,track)} onClick={()=>{lib.add(l.id,track);close()}}>
          <span className="truncate">{l.name}</span>{has(l.tracks,track)?<Check/>:<Plus/>}</button>)}
      </>}
      {['create','rename'].includes(type)&&<form onSubmit={submit}>
        <label>Playlist name<input autoFocus name="title" defaultValue={list?.name||''} required maxLength={64} pattern=".*\S.*" placeholder="Late night songs"/></label>
        <button className="pill">{type==='create'?'Create playlist':'Save changes'}</button>
      </form>}
      {['remove','drop'].includes(type)&&<><p>{type==='remove'?'Delete “'+list.name+'” from this browser?':'Remove “'+track.title+'” from '+list.name+'?'}</p>
        <button className="pill" onClick={()=>{
          if(type==='drop')lib.drop(id,track)
          else{lib.remove(id);location.hash='/library'}
          close()
        }}><Trash2/>{type==='drop'?'Remove song':'Delete playlist'}</button></>}
    </div>
  </dialog>
}
