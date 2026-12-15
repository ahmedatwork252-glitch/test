import React from 'react'
import {Play,AudioLines,ArrowUpRight} from 'lucide-react'
import {Resource,Section,Cards,Tracks,Art,Empty,useMusic} from '../components/Music'
import {YouTubeFallback} from '../components/YouTubeFallback'
import {useResource} from '../hooks/useResource'
import * as dz from '../api/deezer'
import * as au from '../api/audius'
import {artistPicks,genrePicks} from '../api/recovery'

function Hero({tracks,indie,source}){
  const {p}=useMusic()
  const list=tracks?.filter(t=>!t.unavailable)
  const songs=list?.length?list:indie
  return <div className="hero">
    <div className="eyebrow"><AudioLines size={17}/> Chart spotlight</div>
    <h1>In full bloom<span>.</span></h1>
    <p>Discover the sound of today.</p>
    <div className="flex gap-3 items-center">
      <button className="pill" disabled={!songs?.length} onClick={()=>p.play(songs[0],songs)}><Play fill="currentColor"/>{list?.length?(source==='audius'?'Play Audius':source?'Play picks':'Play chart'):indie?.length?'Play Audius':'Play chart'}</button>
      <a className="more" href="#/genres">Browse genres <ArrowUpRight size={16}/></a>
    </div>
  </div>
}
function RecoveryNote({retry,children}){
  return <div className="catalogNote">{children}<button onClick={retry}>Retry Deezer</button></div>
}

function ChartSections({page='home'}){
  const {chart}=useMusic()
  const home=page==='home'
  const songs=chart.songs
  const alternate=!!songs.source
  const heading=alternate?(songs.source==='audius'?'Trending on Audius':'Songs by popular artists'):(home?'Trending now':'Top tracks')
  const derived=chart.albums.data?.length===0
  const albums=derived?(chart.related||dz.albumsFromTracks(songs.data||[])):chart.albums.data
  const albumSection=derived&&alternate&&!albums.length&&!songs.loading&&page!=='albums'?null:
    <Section title={derived?(alternate?'Albums by popular artists':'Albums behind the hits'):'Top albums'} href={home?'#/albums':null}>
      <Resource state={derived?songs:chart.albums} name={derived?'Chart tracks':'Deezer albums'}>
        {()=> !albums.length?<Empty>No albums returned. <button onClick={chart.albums.retry}>Retry Deezer</button></Empty>:<Cards kind="album" all={!home} items={home?albums.slice(0,7):albums}/>}
      </Resource>
    </Section>
  return <>
    {(home||page==='charts')&&<Section title={heading} href={home?'#/charts':null} subtitle={home||alternate?null:'Deezer charts'}>
      <Resource state={songs} name="Chart tracks">{list=><>
        {alternate&&<RecoveryNote retry={songs.retry}>Deezer returned an empty track chart.</RecoveryNote>}
        {list.length?<Tracks list={list} limit={home?5:undefined}/>:<Empty>No songs available. <a href="#/search">Search music</a></Empty>}
      </>}</Resource>
    </Section>}
    {['charts','albums'].includes(page)&&albumSection}
    {(home||['charts','artists'].includes(page))&&<Section title="Popular artists" href={home?'#/artists':null}>
      <Resource state={chart.artists} name="Deezer artists">{artists=>
        <Cards kind="artist" all={!home} items={home?artists.slice(0,8):artists}/>}
      </Resource>
    </Section>}
    {home&&albumSection}
  </>
}
export function Home(){
  const {chart,indie,genres}=useMusic()
  return <>
    <Hero tracks={chart.songs.data} indie={indie.data} source={chart.songs.source}/>
    <ChartSections/>
    <Section title="Explore genres" href="#/genres"><Resource state={genres} name="Deezer genres">{g=><Cards items={g.slice(0,8)} kind="genre"/>}</Resource></Section>
    {chart.songs.source!=='audius'&&<Section title="Independent on Audius" href="#/independent"><Resource state={indie} name="Audius">{list=><Tracks list={list} limit={5}/>}</Resource></Section>}
  </>
}
export function Browse({page}){
  const {genres,indie}=useMusic()
  if(page==='genres')return <Section title="Explore genres"><Resource state={genres} name="Deezer genres">{g=><Cards items={g} all kind="genre"/>}</Resource></Section>
  if(page==='independent')return <Section title="Independent on Audius" subtitle="Full tracks · Trending on Audius"><Resource state={indie} name="Audius">{list=><Tracks list={list}/>}</Resource></Section>
  return <ChartSections page={page}/>
}

export function Detail({page,id}){
  const {p,genres}=useMusic()
  const genre=page==='genre',artist=page==='artist'
  const info=useResource(!genre&&page+id,s=>page==='audius'?au.profile(id,s):dz.detail(page,id,s))
  const top=useResource((genre||artist)&&page+id,s=>genre?dz.chartTracks(id,s):dz.artistTop(id,s))
  const artists=useResource(genre&&id,s=>dz.chartArtists(id,s))
  const albums=useResource(artist&&id,s=>dz.artistAlbums(id,s))
  const empty=top.data?.length===0
  const genreName=genres.data?.find(g=>String(g.id)===id)?.name
  const artistBackup=useResource(artist&&empty&&info.data&&!albums.loading&&'artist-picks-'+id,
    s=>artistPicks(info.data,albums.data||[],s))
  const genreBackup=useResource(genre&&empty&&!genres.loading&&!artists.loading&&'genre-picks-'+id,
    s=>genrePicks(genreName,artists.data||[],s))
  const backup=genre?genreBackup:artistBackup
  const waiting=empty&&(genre?(artists.loading||genres.loading):(info.loading||albums.loading))
  const tracks=empty?(genre?genreBackup.data:artistBackup.data?.tracks):genre||artist?top.data:info.data?.tracks
  const retry=()=>{top.retry();if(artist)albums.retry();if(genre)artists.retry()}
  const result=empty?{...backup,data:tracks,loading:waiting||backup.loading,
    retry,error:backup.error||info.error}:top
  const audius=tracks?.[0]?.source==='au'
  const heading=page==='album'?'Track list':!empty?'Top tracks':
    audius?(genre?'Trending on Audius':'Matching name on Audius'):genre?'Songs by featured artists':'Songs by this artist'
  const releases=albums.data?.length?albums.data:artistBackup.data?.albums?.length?
    artistBackup.data.albums:dz.albumsFromTracks(tracks||[])
  const songs=tracks?.filter(t=>!t.unavailable)||[]
  const related=genre?dz.albumsFromTracks(tracks||[]):[]
  return <>
    <Resource name={page==='audius'?'Audius':'Deezer details'} state={genre?genres:info}>{data=>{
      const item=genre?data.find(g=>String(g.id)===id):data
      return <div className="detail">
        <Art item={item} round={artist||page==='audius'}/>
        <div><div className="eyebrow">{page==='audius'?'Audius artist':page}</div>
          <h1>{item?.name||'Genre'}</h1>
          {item?.artistId&&<a href={'#/artist/'+item.artistId}>{item.by} · {item.year}</a>}
          {songs.length>0&&<button className="pill" onClick={()=>p.play(songs[0],songs)}><Play fill="currentColor"/>{audius?'Play tracks':'Play previews'}</button>}
        </div>
      </div>
    }}</Resource>
    {(genre||artist||tracks)&&<Section title={heading}>
      {genre||artist?<Resource name="Artist or genre tracks" state={result}>{list=><>
        {empty&&<RecoveryNote retry={retry}>{genre?'Deezer returned an empty genre chart.':'Deezer returned no ranked tracks.'}</RecoveryNote>}
        {list.length?<Tracks list={list}/>:<Empty>No matching recordings available. <a href="#/search">Search music</a></Empty>}
      </>}</Resource>:<Tracks list={tracks}/>}
    </Section>}
    {artist&&empty&&info.data?.name&&<YouTubeFallback key={id} query={info.data.name}/>}
    {genre&&<Section title="Artists"><Resource name="Genre artists" state={artists}>{items=><Cards kind="artist" all items={items}/>}</Resource></Section>}
    {artist&&(albums.loading||albums.error||releases.length>0)&&<Section title="Albums">
      <Resource name="Artist albums" state={albums}>{()=> <Cards kind="album" all items={releases}/>}</Resource>
    </Section>}
    {related.length>0&&<Section title={empty?'Related albums':'Albums behind the hits'}><Cards kind="album" all items={related}/></Section>}
  </>
}
export function Search({query,tab,setTab}){
  const q=query.trim()
  const dzTracks=useResource(q&&['All','Tracks'].includes(tab)&&q,s=>dz.search(q,s),380)
  const indie=useResource(q&&['All','Tracks','Audius'].includes(tab)&&q,s=>au.tracks(q,s),380)
  const artists=useResource(q&&tab==='Artists'&&q,s=>dz.lookup('artist',q,s),380)
  const albums=useResource(q&&tab==='Albums'&&q,s=>dz.lookup('album',q,s),380)
  if(!q)return <><h1>Search music</h1><p className="hint">Enter a song, artist or album above.</p><YouTubeFallback/><Browse page="genres"/></>
  return <>
    <div className="filters">{['All','Tracks','Artists','Albums','Audius'].map(t=>
      <button key={t} aria-pressed={tab===t} onClick={()=>setTab(t)}>{t}</button>)}</div>
    {['All','Tracks'].includes(tab)&&(dzTracks.error||dzTracks.data?.tracks.length===0)&&
      <YouTubeFallback key={q} query={q}/>}
    <Resource state={dzTracks} name="Deezer search">{d=><>
      {d.tracks.length>0?<Section title="Tracks"><Tracks list={d.tracks} limit={tab==='All'?5:20}/></Section>:
        <small>Deezer returned no tracks for this search.</small>}
      {tab==='All'&&d.artists.length>0&&<Section title="Artists"><Cards items={d.artists} kind="artist"/></Section>}
      {tab==='All'&&d.albums.length>0&&<Section title="Albums"><Cards items={d.albums} kind="album"/></Section>}
    </>}</Resource>
    <Resource state={artists} name="Artist search">{d=><Section title="Artists"><Cards items={d} all kind="artist"/></Section>}</Resource>
    <Resource state={albums} name="Album search">{d=><Section title="Albums"><Cards items={d} all kind="album"/></Section>}</Resource>
    <Resource state={indie} name="Audius search">{list=><Section title="Audius tracks"><Tracks list={list}/></Section>}</Resource>
  </>
}
