import {json,rows,unique} from './request.js'

const cache=new Map()
export const chartTTL=15*60*1000
async function get(path,signal) {
  for(let attempt=0;;attempt++){
    try{return await json('/deezer/'+path,signal)}
    catch(error){
      if(!error.limited || attempt || signal?.aborted)throw error
      console.warn('Deezer rate limit. Retrying once.',error)
      await new Promise(resolve=>setTimeout(resolve,1100))
      signal?.throwIfAborted()
    }
  }
}
async function list(path,signal,normalize){
  const cached=cache.get(path)
  if(cached?.until>Date.now())return cached.items
  const data=rows(await get(path,signal))
  const items=data.map(item=>{
    if(!item?.id && item?.id!==0)throw Error('Invalid item in '+path.split('?')[0])
    return normalize(item)
  })
  if(items.length && (path==='genre'||path.startsWith('chart/'))){
    if(cache.size>=100)cache.delete(cache.keys().next().value)
    cache.set(path,{items,until:Date.now()+chartTTL})
  }
  return items
}

export const artist = a => a?.id ? {id:String(a.id),name:a.name,art:a.picture_medium||a.picture_big} : null
export const album = a => a?.id ? {id:String(a.id),name:a.title,art:a.cover_big||a.cover_medium,by:a.artist?.name} : null
export function track(t,parent) {
  if(!t?.id||!t.title)throw Error('Invalid track metadata from Deezer.')
  const release=parent||t.album
  return {id:'dz:'+t.id,source:'dz',title:t.title,by:t.artist?.name||release?.artist?.name,
    artistId:String(t.artist?.id || release?.artist?.id || ''),albumId:String(release?.id||''),
    album:release?.title,art:release?.cover_medium||release?.cover_big,duration:Math.min(30,t.duration||30),
    unavailable:!t.preview?.startsWith('https://')}
}
export function albumsFromTracks(tracks) {
  return unique(tracks.map(t=>t.albumId?{id:t.albumId,name:t.album,art:t.art,by:t.by}:null))
}
export const chartTracks=(id,signal)=>list('chart/'+id+'/tracks?limit=50',signal,track)
export const chartArtists=(id,signal)=>list('chart/'+id+'/artists'+(String(id)==='0'?'?limit=20':''),signal,artist)
export const chartAlbums=signal=>list('chart/0/albums?limit=20',signal,album)
export const artistAlbums=(id,signal)=>list('artist/'+id+'/albums',signal,album)
export const artistTop=(id,signal)=>list('artist/'+id+'/top?limit=50',signal,track)
export async function genres(signal) {
  const all=await list('genre',signal,g=>({id:g.id,name:g.name,art:g.picture_medium}))
  return all.filter(g=>Number(g.id)>0)
}
export async function releasesBy(artist,signal){
  const data=await get('search/album?q='+encodeURIComponent(artist.name),signal)
  return unique(rows(data).filter(r=>String(r.artist?.id)===String(artist.id)).map(album))
}
export async function lookup(kind,q,signal) {
  return unique(await list('search/'+kind+'?q='+encodeURIComponent(q),signal,kind==='artist'?artist:album))
}
export async function search(q,signal) {
  const d=rows(await get('search?q='+encodeURIComponent(q),signal))
  return {tracks:d.map(t=>track(t)),artists:unique(d.map(t=>artist(t.artist))),
    albums:unique(d.map(t=>album({...t.album,artist:t.artist})))}
}
export async function detail(kind,id,signal) {
  const value=await get(kind+'/'+id,signal)
  if(!value.id)throw Error('Deezer did not return a valid '+kind+'.')
  if(kind==='artist')return {...artist(value),art:value.picture_big||value.picture_medium}
  const tracks=rows(value.tracks).map(t=>track(t,value))
  if(!tracks.length && value.title){
    // Do not substitute recordings from other editions of the album.
    const matches=await search([value.artist?.name,value.title].filter(Boolean).join(' '),signal)
    tracks.push(...matches.tracks.filter(t=>t.albumId===String(id)))
  }
  return {...album(value),artistId:value.artist?.id,year:value.release_date?.slice(0,4),tracks}
}
export async function preview(id,signal) {
  const value=await get('track/'+id.slice(3),signal)
  if(String(value.id)!==id.slice(3))throw Error('Deezer returned a different recording.')
  return value.preview
}
