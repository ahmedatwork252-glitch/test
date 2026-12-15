import {json,rows} from './request.js'
const base='https://api.audius.co/v1'
const app='MahawiPlay'
export const playable = t => /^[\w-]+$/.test(t?.id||'') && t.title && t.user && !t.is_stream_gated &&
  t.is_streamable!==false && t.is_streamable!=='false' && t.access?.stream!==false && t.is_available!==false && !t.is_unlisted
export function stream(id) {
  if (!/^au:[\w-]+$/.test(id)) throw Error('Invalid Audius ID.')
  return base+'/tracks/'+id.slice(3)+'/stream?app_name='+app
}
function normalize(t) {
  return {id:'au:'+t.id,source:'au',title:t.title,by:t.user.name,artistId:t.user.id,
    art:t.artwork?.['480x480']||t.artwork?.['150x150'],duration:t.duration,genre:t.genre}
}
export async function tracks(q,signal) {
  const params = new URLSearchParams({app_name:app,limit:'12'})
  if(q) params.set('query',q)
  const d = await json(base+'/tracks/'+(q?'search':'trending')+'?'+params,signal)
  return rows(d).filter(playable).map(normalize)
}
// The trending endpoint can ignore unsupported genre names. Verify every result.
const genres={'Rap/Hip Hop':'Hip-Hop/Rap',Electro:'Electronic','R&B':'R&B/Soul','Reggae':'Reggae'}
export async function byGenre(name,signal){
  const genre=genres[name]||name
  if(!genre)return []
  const params=new URLSearchParams({app_name:app,limit:'12',genre})
  const data=await json(base+'/tracks/trending?'+params,signal)
  return rows(data).filter(t=>playable(t)&&t.genre?.toLowerCase()===genre.toLowerCase()).map(normalize)
}
export async function byArtist(name,signal){
  const params=new URLSearchParams({app_name:app,limit:'20',query:name})
  const data=await json(base+'/tracks/search?'+params,signal)
  return rows(data).filter(t=>playable(t)&&t.user.is_verified===true&&
    t.user.name?.trim().toLowerCase()===name.trim().toLowerCase()).map(normalize)
}
export async function profile(id,signal) {
  const path=base+'/users/'+encodeURIComponent(id)
  const [user,list]=await Promise.all([json(path+'?app_name='+app,signal),json(path+'/tracks?app_name='+app+'&limit=20',signal)])
  return {name:user.data.name,art:user.data.profile_picture?.['480x480'],tracks:rows(list).filter(playable).map(normalize)}
}
