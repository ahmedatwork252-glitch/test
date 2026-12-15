import React,{useState} from 'react'
import {SquarePlay} from 'lucide-react'
import {useResource} from '../hooks/useResource'
import {searchVideos,status} from '../api/youtube'
import {Art,Empty,Resource,useMusic} from './Music'

// Status is a local boolean check. Only a deliberate click sends a search to Google.
export function YouTubeFallback({query}){
  const {p}=useMusic()
  const [submitted,setSubmitted]=useState('')
  const key=useResource('youtube-status',status)
  const matches=useResource(submitted && submitted===query && submitted,s=>searchVideos(submitted,s))
  return <div className="ytFallback">
    <Resource state={key} name="YouTube status">{({configured})=><>
      <div className="catalogNote">
        <strong>YouTube</strong>
        {configured?'Key detected on server':'Key missing on server'}
        {!configured&&<button onClick={key.retry}>Check again</button>}
        {configured&&query&&submitted!==query&&
          <button onClick={()=>setSubmitted(query)}>Search YouTube</button>}
      </div>
      {!configured&&<small>Set YOUTUBE_API_KEY in Codespaces secrets, then stop and restart your Codespace.</small>}
      <Resource state={matches} name="YouTube search">{list=>list.length?
        list.map((video,i)=><button className="ytMatch" key={video.id} onClick={()=>p.start(list,i,true)}>
          <Art item={video}/>
          <span className="meta"><strong>{video.title}</strong><small>{video.by} · YouTube</small></span>
          <SquarePlay/>
        </button>):<Empty>No embeddable music videos found.</Empty>}</Resource>
    </>}</Resource>
  </div>
}
