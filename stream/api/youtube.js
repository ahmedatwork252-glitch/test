import { allow, reply, upstream } from '../server/request.js'

export default async function youtube(req,res) {
  const p = new URL(req.url,'http://local').searchParams
  const mode = p.get('mode')
  const key = process.env.YOUTUBE_API_KEY?.trim()
  if(mode==='status'){
    if(allow(req,res,'youtube-status',90))reply(res,200,{configured:Boolean(key)})
    return
  }
  if (!allow(req,res,'youtube',8)) return
  const artist = p.get('artist')?.trim(), title = p.get('title')?.trim()
  const search = mode==='search'
  const term = p.get('q')?.trim()
  if(search ? (!term||term.length>220) : (!artist||!title||artist.length>160||title.length>220))
    return reply(res,400,{error:'Enter a song or artist.'})
  if (!key) return reply(res,503,{error:'YouTube key missing on this server. Check the Codespaces secret and restart the Codespace.'})
  const params = new URLSearchParams({
    part:'snippet', q:search?term:artist+' '+title+' official audio', type:'video',
    videoEmbeddable:'true', videoSyndicated:'true', maxResults:search?'8':'1'
  })
  if(search)params.set('videoCategoryId','10')
  try {
    const result = await upstream('https://www.googleapis.com/youtube/v3/search?'+params, {'X-Goog-Api-Key':key})
    const body = await result.json()
    const reason = body?.error?.errors?.[0]?.reason || ''
    if (result.status === 429 || /quota|rateLimit|dailyLimit/i.test(reason))
      return reply(res,429,{error:'YouTube search quota reached. Try again later.'})
    if ([400,401,403].includes(result.status))
      return reply(res,502,{error:'Google rejected the request. Check the key restrictions and enable YouTube Data API v3.'})
    if (!result.ok || body.error) throw Error()
    const videos=(body.items||[]).filter(v=>/^[\w-]{11}$/.test(v?.id?.videoId||'') && v.snippet?.title)
    if(search)return reply(res,200,{videos:videos.map(({id,snippet})=>({
      id:id.videoId,title:snippet.title,channel:snippet.channelTitle,
      art:snippet.thumbnails?.medium?.url || snippet.thumbnails?.default?.url
    }))})
    const video=videos[0]
    if (!video)return reply(res,404,{error:'No embeddable video found for this song.'})
    reply(res,200,{id:video.id.videoId, title:video.snippet.title})
  } catch {
    reply(res,502,{error:'YouTube search failed. Please retry.'})
  }
}
