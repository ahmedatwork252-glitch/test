import React,{useState,useEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {House,Search as Lens,ChartNoAxesColumn,LayoutGrid,LibraryBig,Plus,ListMusic,Heart,Headphones,ChevronLeft,X,PanelRight} from 'lucide-react'
import {Home,Search,Browse,Detail} from './pages/Catalog'
import {Library} from './pages/Library'
import {Music,Icon} from './components/Music'
import {Player} from './components/Player'
import {Sheet} from './components/Sheet'
import {useResource} from './hooks/useResource'
import {useLibrary} from './hooks/useLibrary'
import {usePlayer} from './hooks/usePlayer'
import * as dz from './api/deezer'
import * as au from './api/audius'
import {chartPicks} from './api/recovery'
import './style.css'

const nav=[['home','Home',House],['search','Search',Lens],['charts','Charts',ChartNoAxesColumn],
  ['genres','Genres',LayoutGrid],['independent','Audius',Headphones],['library','Library',LibraryBig],['liked','Liked songs',Heart]]
function route(){return location.hash.slice(2)||'home'}
function App(){
  const [path,navigate]=useState(route),[page,id]=path.split('/')
  const [query,write]=useState(''),[tab,setTab]=useState('All')
  const [dialog,open]=useState(null)
  const lib=useLibrary(),p=usePlayer()
  const chart={
    tracks:useResource('chart-tracks',s=>dz.chartTracks(0,s),0,dz.chartTTL),
    artists:useResource('chart-artists',s=>dz.chartArtists(0,s),0,dz.chartTTL),
    albums:useResource('chart-albums',dz.chartAlbums,0,dz.chartTTL)
  }
  const genres=useResource('genres',dz.genres,0,dz.chartTTL)
  const indie=useResource('indie',s=>au.tracks('',s))
  const missing=chart.tracks.data?.length===0
  const backup=useResource(missing&&chart.artists.data&&'chart-picks',
    signal=>chartPicks(chart.artists.data,signal),0,dz.chartTTL)
  if(missing){
    const picks=backup.data?.tracks
    const fromAudius=(backup.error||chart.artists.error||picks?.length===0)&&indie.data?.length
    const wait=chart.artists.loading||backup.loading||(!picks?.length&&indie.loading)
    const problem=backup.error||chart.artists.error||indie.error
    chart.songs={
      data:fromAudius?indie.data:picks,loading:!fromAudius&&wait,
      error:!picks?.length&&!fromAudius&&problem,source:fromAudius?'audius':'artists',
      retry:()=>{chart.tracks.retry();chart.artists.retry();if(indie.error)indie.retry()}
    }
    chart.related=backup.data?.albums
  }else chart.songs=chart.tracks
  const input=useRef(),appDepth=useRef(0)
  useEffect(()=>{
    const change=()=>{appDepth.current++;navigate(route());open(null);window.scrollTo(0,0)}
    window.addEventListener('hashchange',change)
    return ()=>window.removeEventListener('hashchange',change)
  },[])
  useEffect(()=>{if(page==='search')input.current.focus()},[page])
  function search(text){
    write(text)
    if(page!=='search'){setTab('All');location.hash='/search'}
  }
  function panel(){
    if(page==='search')return <Search {...{query,tab,setTab}}/>
    if(['library','liked','playlist'].includes(page))return <Library {...{page,id}}/>
    if(['charts','artists','albums','genres','independent'].includes(page))return <Browse page={page}/>
    if(['artist','album','genre','audius'].includes(page)&&/^[\w-]+$/.test(id||''))return <Detail {...{page,id}}/>
    return <Home/>
  }
  return <Music.Provider value={{chart,genres,indie,p,lib,open}}>
    <div className={'shell '+(p.video?'watching':'')}>
      <aside>
        <a className="logo" href="#/home"><img src="/tulip.svg" alt=""/>Mahawi<span>Play</span></a>
        <nav>{nav.map(([key,label,IconType])=><a key={key} href={'#/'+key} data-key={key}
          aria-current={page===key?'page':undefined} onClick={()=>{if(key==='search')input.current.focus()}}>
          <IconType/>{label}</a>)}</nav>
        <div className="playlists">
          <div className="flex items-center justify-between"><span className="eyebrow">Playlists</span>
            <Icon label="Create playlist" onClick={()=>open({type:'create'})}><Plus/></Icon></div>
          {lib.lists.map(l=><a key={l.id} href={'#/playlist/'+l.id} aria-current={id===l.id?'page':undefined}><ListMusic/><span className="truncate">{l.name}</span></a>)}
          {!lib.lists.length&&<button className="newList" onClick={()=>open({type:'create'})}><Plus/>New playlist</button>}
        </div>
      </aside>
      <main>
        <header>
          <a className="mobileLogo" aria-label="Home" href="#/home"><img src="/tulip.svg" alt=""/></a>
          {page!=='home'&&<Icon label="Back" onClick={()=>appDepth.current>0?history.back():location.hash='/home'}><ChevronLeft/></Icon>}
          <label className="search"><Lens/><input ref={input} value={page==='search'?query:''} onChange={e=>search(e.target.value)}
            onKeyDown={e=>{if(e.key==='Enter')search(e.target.value)}} maxLength="100" aria-label="Search music" placeholder="Search songs, artists, albums"/>
            {page==='search'&&query&&<Icon label="Clear search" onClick={()=>search('')}><X/></Icon>}</label>
          <a className="saved" href="#/liked" aria-label="Liked songs"><Heart/><span>Liked songs</span></a>
          <Icon label="Open queue" onClick={()=>open({type:'queue'})}><PanelRight/></Icon>
        </header>
        {lib.warning&&<p className="failure">Browser storage unavailable. Changes will only last for this session.</p>}
        {panel()}
        <footer>Music and artwork from <a href="https://www.deezer.com/">Deezer</a> · <a href="https://audius.co/">Audius</a> · Video by <a href="https://www.youtube.com/">YouTube</a> · <a href="/notices.txt">Notices</a></footer>
      </main>
      <Player/>
      {dialog&&<Sheet key={dialog.type} dialog={dialog}/>}
    </div>
  </Music.Provider>
}
createRoot(document.getElementById('root')).render(<App/>)
