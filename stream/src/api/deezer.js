import {json,rows,unique} from './request.js'
function get(resource,params,signal) {
  return json('/api/deezer?'+new URLSearchParams({resource,...params}),signal)
}
export const artist = a => a?.id ? {id:String(a.id),name:a.name,art:a.picture_medium||a.picture_big} : null
export const album = a => a?.id ? {id:String(a.id),name:a.title,art:a.cover_big||a.cover_medium,by:a.artist?.name} : null
export function track(t,parent) {
  const release = parent || t.album
  return {id:'dz:'+t.id,source:'dz',title:t.title,by:t.artist?.name||release?.artist?.name,
    artistId:String(t.artist?.id || release?.artist?.id || ''), albumId:String(release?.id||''),
    album:release?.title,art:release?.cover_medium||release?.cover_big, duration:Math.min(30,t.duration||30),
    preview:t.preview || '',unavailable:!t.preview}
}
export async function charts(id,signal) {
  const d = await get(id?'genre':'chart',id?{id}:{},signal)
  const songs = rows(d.tracks)
  const albums = rows(d.albums).map(album).filter(Boolean)
  return {tracks:songs.map(t=>track(t)),artists:rows(d.artists).map(artist).filter(Boolean),
    albums:albums.length ? albums : unique(songs.map(t=>album({...t.album,artist:t.artist}))),
    derived:!albums.length}
}
export async function genres(signal) {
  return rows(await get('genres',{},signal)).filter(g=>Number(g.id)>0).map(g=>({id:g.id,name:g.name,art:g.picture_medium}))
}
export async function lookup(kind,q,signal) {
  const list = rows(await get('search-'+kind,{q},signal))
  return unique(list.map(kind==='artist'?artist:album))
}
export async function search(q,signal) {
  const d = rows(await get('search',{q},signal))
  return {tracks:d.map(t=>track(t)),artists:unique(d.map(t=>artist(t.artist))),
    albums:unique(d.map(t=>album({...t.album,artist:t.artist})))}
}
export async function detail(kind,id,signal) {
  if (kind==='artist') {
    const [a,top] = await Promise.all([get('artist',{id},signal),get('top',{id},signal)])
    return {...artist(a),art:a.picture_big,tracks:rows(top).map(t=>track(t))}
  }
  const a = await get('album',{id},signal)
  return {...album(a),artistId:a.artist?.id,year:a.release_date?.slice(0,4),tracks:rows(a.tracks).map(t=>track(t,a))}
}
export async function preview(id,signal) {
  return (await get('track',{id:id.slice(3)},signal)).preview
}
