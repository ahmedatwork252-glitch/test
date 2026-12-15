import { allow, reply, upstream } from '../server/request.js'

export default async function youtube(req,res) {
  if (!allow(req,res,'youtube',8)) return
  const p = new URL(req.url,'http://local').searchParams
  const artist = p.get('artist')?.trim(), title = p.get('title')?.trim()
  if (!artist || !title || artist.length > 160 || title.length > 220)
    return reply(res,400,{error:'A track and artist are required.'})
  const key = process.env.YOUTUBE_API_KEY
  if (!key) return reply(res,503,{error:'YouTube is not configured. Use the preview or try Audius.'})
  const params = new URLSearchParams({
    part:'snippet', q:artist+' '+title+' official audio', type:'video',
    videoEmbeddable:'true', videoSyndicated:'true', maxResults:'1'
  })
  try {
    const result = await upstream('https://www.googleapis.com/youtube/v3/search?'+params, {'X-Goog-Api-Key':key})
    const body = await result.json()
    const reason = body?.error?.errors?.[0]?.reason || ''
    if (result.status === 429 || /quota|rateLimit|dailyLimit/i.test(reason))
      return reply(res,429,{error:'YouTube search quota reached. Previews and Audius are still available.'})
    if (!result.ok || body.error) throw Error()
    const video = body.items?.[0]
    if (!/^[\w-]{11}$/.test(video?.id?.videoId || ''))
      return reply(res,404,{error:'No embeddable video found for this song.'})
    reply(res,200,{id:video.id.videoId, title:video.snippet.title})
  } catch {
    reply(res,502,{error:'YouTube search failed. Try a preview or Audius instead.'})
  }
}
