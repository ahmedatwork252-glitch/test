// Use alternate catalog queries only after a successful, genuinely empty list.
// Errors and rate limits on primary requests still go to the normal Retry UI.
import * as dz from './deezer.js'
import * as au from './audius.js'
import {unique} from './request.js'

async function attempt(fetcher,signal,errors){
  try{return await fetcher()}
  catch(error){
    if(signal?.aborted || error.limited)throw error
    console.error('Alternate catalog request failed',error)
    errors.push(error)
    return []
  }
}

async function songsBy(artist,signal){
  const {tracks}=await dz.search(artist.name,signal)
  // Plain search also returns guest appearances and namesakes.
  return unique(tracks.filter(t=>t.artistId===String(artist.id)))
}
// Preserve the order of the chart artists, without claiming these are ranked songs.
export async function picks(artists,signal){
  const errors=[]
  const groups=await Promise.all(artists.slice(0,3).map(a=>attempt(()=>songsBy(a,signal),signal,errors)))
  const tracks=unique(Array.from({length:6},(_,i)=>groups.map(group=>group[i])).flat())
  if(!tracks.length && errors.length)throw errors[0]
  return tracks
}

export async function genrePicks(name,artists,signal){
  const errors=[]
  const tracks=await attempt(()=>au.byGenre(name,signal),signal,errors)
  if(tracks.length)return tracks
  const songs=await picks(artists,signal)
  if(!songs.length && errors.length)throw errors[0]
  return songs
}

export async function artistPicks(artist,albums,signal){
  const errors=[]
  let tracks=await attempt(()=>songsBy(artist,signal),signal,errors)
  let releases=albums.length?albums:dz.albumsFromTracks(tracks)
  if(!releases.length)releases=await attempt(()=>dz.releasesBy(artist,signal),signal,errors)
  if(!tracks.length && releases.length){
    const items=await attempt(async()=> (await dz.detail('album',releases[0].id,signal)).tracks,signal,errors)
    tracks=items.filter(t=>t.artistId===String(artist.id))
  }
  if(!tracks.length)tracks=await attempt(()=>au.byArtist(artist.name,signal),signal,errors)
  if(!tracks.length && errors.length)throw errors[0]
  return {tracks,albums:releases}
}

export async function chartPicks(artists,signal){
  const tracks=await picks(artists,signal)
  let albums=dz.albumsFromTracks(tracks)
  if(!albums.length && artists.length)albums=await dz.releasesBy(artists[0],signal)
  return {tracks,albums}
}
