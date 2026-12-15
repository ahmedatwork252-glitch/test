import React, {useState,createContext,useContext} from 'react'
import {Play,Pause,Heart,Plus,ListPlus,Trash2,ChevronRight,Music2,SquarePlay,Headphones} from 'lucide-react'
import {has} from '../hooks/useLibrary'
import {clock} from '../hooks/queue'

export const Music=createContext(null)
export const useMusic=()=>useContext(Music)
export function Icon({label,active,children,...props}){
  return <button type="button" title={label} aria-label={label} className={'icon '+(active?'active':'')} {...props}>{children}</button>
}
export function Art({item,round=false}){
  const [failed,setFailed]=useState('')
  const url=item?.art
  return <span className={'art '+(round?'round':'')} style={{'--tone':(item?.name||item?.title||'M').charCodeAt(0)*17%360}}>
    {url?.startsWith('https://')&&failed!==url ? <img src={url} referrerPolicy="no-referrer" loading="lazy" alt="" onError={()=>setFailed(url)}/> : <Music2/>}
  </span>
}
export function Badge({track,full}){
  const text=full||track.source==='yt'?'Full (YouTube)':track.source==='au'?'Full (Audius)':track.unavailable?'No preview':'Preview'
  return <span className={'badge '+(full?'youtube':track.source)}>{text}</span>
}
export function Like({track}){
  const {lib}=useMusic(), liked=has(lib.likes,track)
  return <Icon label={liked?'Unlike '+track.title:'Like '+track.title} active={liked} onClick={()=>lib.like(track)}>
    <Heart fill={liked?'currentColor':'none'}/>
  </Icon>
}
export function Track({track:t,list,index,playlistId}){
  const {p,open}=useMusic(), current=p.song?.id===t.id, running=current&&p.playing
  return <li className={'track '+(current?'current':'')}>
    <span className="rank">{String(index+1).padStart(2,'0')}</span>
    <button className="cover" disabled={t.unavailable&&!running} aria-label={(running?'Pause ':'Play ')+t.title} onClick={()=>current?p.toggle():p.play(t,list)}>
      <Art item={t}/><span>{running?<Pause/>:<Play/>}</span>
    </button>
    <div className="meta">
      <button disabled={t.unavailable&&!running} onClick={()=>current?p.toggle():p.play(t,list)}>{t.title}</button>
      <div className="byline">
        <a href={'#/'+(t.source==='au'?'audius':'artist')+'/'+t.artistId}>{t.by}</a>
        {t.albumId&&<a className="mobileAlbum" href={'#/album/'+t.albumId}> · {t.album}</a>}
      </div>
    </div>
    {t.albumId?<a className="albumName truncate" href={'#/album/'+t.albumId}>{t.album}</a>:<span className="albumName truncate">{t.genre}</span>}
    <Badge track={t} full={current&&!!p.video}/>
    <span className="length">{clock(current&&p.video?p.duration:t.duration)}</span>
    <div className="actions">
      {t.source==='dz' && <Icon label={'Play full song on YouTube · '+t.title} onClick={()=>p.play(t,list,true)}><SquarePlay/></Icon>}
      <Like track={t}/>
      <Icon disabled={t.unavailable} label={'Add to queue · '+t.title} onClick={()=>p.enqueue(t)}><ListPlus/></Icon>
      <Icon label={'Add to playlist · '+t.title} onClick={()=>open({type:'add',track:t})}><Plus/></Icon>
      {playlistId&&<Icon label={'Remove from playlist · '+t.title} onClick={()=>open({type:'drop',id:playlistId,track:t})}><Trash2/></Icon>}
    </div>
  </li>
}
export function Tracks({list,limit,playlistId}){
  if(!list?.length)return <Empty/>
  return <ol>{list.slice(0,limit).map((t,i)=><Track key={t.id} track={t} list={list} index={i} playlistId={playlistId}/>)}</ol>
}
export function Empty({children='No tracks were returned for this selection.'}){
  return <div className="empty"><Headphones/>{children}</div>
}
export function Section({title,href,children,subtitle}){
  return <section><div className="sectionHead"><div><h2>{title}</h2>{subtitle&&<small>{subtitle}</small>}</div>
    {href&&<a className="see" href={href}>See all <ChevronRight size={16}/></a>}</div>{children}</section>
}
export function Cards({items,kind,all=false}){
  return items?.length?<div className={'cards '+(all?'all ':'')+kind}>
    {items.map(item=><a key={item.id} href={'#/'+kind+'/'+item.id} className="card">
      <Art item={item} round={kind==='artist'}/><strong>{item.name}</strong>{item.by&&<small>{item.by}</small>}
    </a>)}</div>:<Empty>No {kind}s available for this selection.</Empty>
}
export function Resource({state,name,children}){
  if(state.loading)return <div className="skeleton" role="status" aria-label={'Loading '+name}>{[1,2,3,4].map(i=><i key={i}/>)}</div>
  if(state.error)return <div className="failure" role="alert">{name} could not load. {state.error.message} <button onClick={state.retry}>Retry</button></div>
  return state.data!=null?children(state.data):null
}
