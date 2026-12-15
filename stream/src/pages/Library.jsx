import React from 'react'
import {Heart,Plus,ListMusic,Pencil,Trash2,Play} from 'lucide-react'
import {Tracks,Empty,Icon,Section,useMusic} from '../components/Music'

export function Library({page,id}){
  const {lib,p,open}=useMusic()
  const liked=page==='liked'
  if(page==='library')return <Section title="Your library" subtitle="Saved on this browser">
    <button className="pill" onClick={()=>open({type:'create'})}><Plus/>New playlist</button>
    <div className="collections">
      <a href="#/liked"><Heart fill="currentColor"/>Liked songs<small>{lib.likes.length}</small></a>
      {lib.lists.map(l=><a key={l.id} href={'#/playlist/'+l.id}><ListMusic/><span className="truncate">{l.name}</span><small>{l.tracks.length}</small></a>)}
    </div>
  </Section>
  const list=liked?{tracks:lib.likes,name:'Liked songs'}:lib.lists.find(x=>x.id===id)
  if(!list)return <Empty><a href="#/library">Return to your library</a></Empty>
  const playable=list.tracks.filter(t=>!t.unavailable)
  return <>
    <div className="eyebrow">{liked?'Your library':'Playlist'}</div><h1>{list.name}</h1>
    <div className="flex items-center gap-3 my-5">
      <button className="pill" disabled={!playable.length} onClick={()=>p.play(playable[0],playable)}><Play fill="currentColor"/>Play</button>
      {!liked&&<><Icon label="Rename playlist" onClick={()=>open({type:'rename',id})}><Pencil/></Icon>
        <Icon label="Delete playlist" onClick={()=>open({type:'remove',id})}><Trash2/></Icon></>}
    </div>
    {list.tracks.length?<Tracks list={list.tracks} playlistId={liked?null:id}/>:<Empty>
      {liked?'Tap a heart to save a song.':'Use the plus on a track to add it here.'}<a href="#/search">Find music</a>
    </Empty>}
  </>
}
