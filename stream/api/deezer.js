import { allow, reply, upstream } from '../server/request.js'

// Only allow catalog endpoints. The browser cannot specify a host, URL or media path.
export function deezerURL(params) {
  const resource = params.get('resource')
  const id = params.get('id') || ''
  const term = params.get('q')?.trim()
  const numeric = /^\d{1,16}$/.test(id)
  let path
  switch (resource) {
    case 'chart': path = '/chart/0'; break
    case 'genres': path = '/genre'; break
    case 'genre': if (numeric) path = '/chart/' + id; break
    case 'artist': if (numeric) path = '/artist/' + id; break
    case 'top': if (numeric) path = '/artist/' + id + '/top'; break
    case 'album': if (numeric) path = '/album/' + id; break
    case 'track': if (numeric) path = '/track/' + id; break
    case 'search-artist':
    case 'search-album':
    case 'search':
      if (term && term.length <= 100 && !/[\u0000-\u001f]/.test(term)) path = '/search' + (resource==='search'?'':'/'+resource.slice(7))
      break
  }
  if (!path) return null
  const url = new URL(path, 'https://api.deezer.com')
  if (term && resource.startsWith('search')) url.searchParams.set('q',term)
  if (resource.startsWith('search') || ['top','chart','genre'].includes(resource)) url.searchParams.set('limit','20')
  return url
}

export default async function deezer(req,res) {
  if (!allow(req,res,'deezer',90)) return
  const url = deezerURL(new URL(req.url,'http://local').searchParams)
  if (!url) return reply(res,400,{error:'Invalid catalog request.'})
  try {
    const response = await upstream(url)
    const data = await response.json()
    if (response.status === 429 || data?.error?.code === 4)
      return reply(res,429,{error:'Deezer is busy. Try again shortly.'})
    if (data?.error?.code === 800 || response.status === 404)
      return reply(res,404,{error:'This release is unavailable in the current catalog.'})
    if (!response.ok || !data || data.error) throw Error()
    reply(res,200,data)
  } catch {
    reply(res,502,{error:'Could not reach Deezer. Try again or explore Audius.'})
  }
}
