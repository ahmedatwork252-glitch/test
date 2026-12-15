import React from 'react'
import {Play,AudioLines,ArrowUpRight} from 'lucide-react'
import {Resource,Section,Cards,Tracks,Art,Empty,useMusic} from '../components/Music'
import {useResource} from '../hooks/useResource'
import * as dz from '../api/deezer'
import * as au from '../api/audius'

function Hero({tracks,indie}){
  const {p}=useMusic()
  const list=tracks?.filter(t=>!t.unavailable)
  const songs=list?.length?list:indie
  return <div className="hero">
    <div className="eyebrow"><AudioLines size={17}/> Chart spotlight</div>
    <h1>In full bloom<span>.</span></h1>
    <p>Discover the sound of today.</p>
    <div className="flex gap-3 items-center">
      <button className="pill" disabled={!songs?.length} onClick={()=>p.play(songs[0],songs)}><Play fill="currentColor"/>{list?.length?'Play chart':indie?.length?'Play Audius':'Play chart'}</button>
      <a className="more" href="#/genres">Browse genres <ArrowUpRight size={16}/></a>
    </div>
  </div>
}
export function Home(){
  const {chart,indie,genres}=useMusic()
  return <>
    <Hero tracks={chart.data?.tracks} indie={indie.data}/>
    <Resource state={chart} name="Deezer chart">{d=><>
      <Section title="Trending now" href="#/charts"><Tracks list={d.tracks} limit={5}/></Section>
      <Section title="Popular artists" href="#/artists"><Cards items={d.artists.slice(0,8)} kind="artist"/></Section>
      <Section title={d.derived?'Albums behind the hits':'Top albums'} href="#/albums"><Cards items={d.albums.slice(0,7)} kind="album"/></Section>
    </>}</Resource>
    <Section title="Explore genres" href="#/genres"><Resource state={genres} name="Deezer genres">{g=><Cards items={g.slice(0,8)} kind="genre"/>}</Resource></Section>
    <Section title="Independent on Audius" href="#/independent"><Resource state={indie} name="Audius">{list=><Tracks list={list} limit={5}/>}</Resource></Section>
  </>
}
export function Browse({page}){
  const {chart,genres,indie}=useMusic()
  if(page==='genres')return <Section title="Explore genres"><Resource state={genres} name="Deezer genres">{g=><Cards items={g} all kind="genre"/>}</Resource></Section>
  if(page==='independent')return <Section title="Independent on Audius" subtitle="Full tracks · Trending on Audius"><Resource state={indie} name="Audius">{list=><Tracks list={list}/>}</Resource></Section>
  return <Resource state={chart} name="Deezer charts">{d=><>
    {page==='charts'&&<Section title="Top tracks" subtitle="Deezer charts"><Tracks list={d.tracks}/></Section>}
    {['charts','albums'].includes(page)&&<Section title={d.derived?'Albums behind the hits':'Top albums'}><Cards kind="album" all items={d.albums}/></Section>}
    {['charts','artists'].includes(page)&&<Section title="Popular artists"><Cards kind="artist" all items={d.artists}/></Section>}
  </>}</Resource>
}
export function Detail({page,id}){
  const {p,genres}=useMusic()
  const state=useResource(page+id,signal=>page==='genre'?dz.charts(id,signal):page==='audius'?au.profile(id,signal):dz.detail(page,id,signal))
  return <Resource name={page==='audius'?'Audius':'Deezer'} state={state}>{data=>{
    const genre=genres.data?.find(g=>String(g.id)===id)
    const item=page==='genre'?genre:data
    const songs=data.tracks.filter(t=>!t.unavailable)
    return <>
      <div className="detail">
        <Art item={item} round={page==='artist'||page==='audius'}/>
        <div><div className="eyebrow">{page==='audius'?'Audius artist':page}</div>
          <h1>{item?.name||'Genre'}</h1>
          {data.artistId&&<a href={'#/artist/'+data.artistId}>{data.by} · {data.year}</a>}
          {songs.length>0&&<button className="pill" onClick={()=>p.play(songs[0],songs)}><Play fill="currentColor"/>{page==='audius'?'Play tracks':'Play previews'}</button>}
        </div>
      </div>
      {data.tracks.length>0?<Section title={page==='album'?'Track list':'Top tracks'}><Tracks list={data.tracks}/></Section>:<Empty>No tracks available for this selection.</Empty>}
      {data.artists?.length>0&&<Section title="Artists"><Cards kind="artist" all items={data.artists}/></Section>}
      {data.albums?.length>0&&<Section title={data.derived?'Albums behind the hits':'Top albums'}><Cards kind="album" all items={data.albums}/></Section>}
    </>
  }}</Resource>
}
export function Search({query,tab,setTab}){
  const q=query.trim()
  const dzTracks=useResource(q&&['All','Tracks'].includes(tab)&&q,s=>dz.search(q,s),380)
  const indie=useResource(q&&['All','Tracks','Audius'].includes(tab)&&q,s=>au.tracks(q,s),380)
  const artists=useResource(q&&tab==='Artists'&&q,s=>dz.lookup('artist',q,s),380)
  const albums=useResource(q&&tab==='Albums'&&q,s=>dz.lookup('album',q,s),380)
  if(!q)return <><h1>Search music</h1><p className="hint">Enter a song, artist or album above.</p><Browse page="genres"/></>
  return <>
    <div className="filters">{['All','Tracks','Artists','Albums','Audius'].map(t=>
      <button key={t} aria-pressed={tab===t} onClick={()=>setTab(t)}>{t}</button>)}</div>
    <Resource state={dzTracks} name="Deezer search">{d=><>
      <Section title="Tracks"><Tracks list={d.tracks} limit={tab==='All'?5:20}/></Section>
      {tab==='All'&&d.artists.length>0&&<Section title="Artists"><Cards items={d.artists} kind="artist"/></Section>}
      {tab==='All'&&d.albums.length>0&&<Section title="Albums"><Cards items={d.albums} kind="album"/></Section>}
    </>}</Resource>
    <Resource state={artists} name="Artist search">{d=><Section title="Artists"><Cards items={d} all kind="artist"/></Section>}</Resource>
    <Resource state={albums} name="Album search">{d=><Section title="Albums"><Cards items={d} all kind="album"/></Section>}</Resource>
    <Resource state={indie} name="Audius search">{list=><Section title="Audius tracks"><Tracks list={list}/></Section>}</Resource>
  </>
}
