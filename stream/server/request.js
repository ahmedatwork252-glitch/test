// Per-instance burst control. Set a platform-level limit as well for public deployments.
const visitors = new Map()
export function reply(res, status, value) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'private, no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.end(JSON.stringify(value))
}
export function allow(req, res, service, limit) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    reply(res, 405, {error:'GET required.'})
    return false
  }
  if (req.headers['sec-fetch-site'] === 'cross-site') {
    reply(res, 403, {error:'Open MahawiPlay to search.'})
    return false
  }
  const ip = (process.env.VERCEL && req.headers['x-vercel-forwarded-for']) || req.socket?.remoteAddress || 'local'
  const key = service + ':' + ip
  const now = Date.now()
  if (visitors.size > 4000) {
    for (const [id, value] of visitors) if (value.end <= now) visitors.delete(id)
  }
  let bucket = visitors.get(key)
  if (!bucket || now >= bucket.end) {
    bucket = {end:now + 60000, count:0}
    if (visitors.size >= 5000) visitors.delete(visitors.keys().next().value)
    visitors.set(key, bucket)
  }
  if (++bucket.count > limit) {
    res.setHeader('Retry-After', String(Math.ceil((bucket.end-now)/1000)))
    reply(res, 429, {error:'Too many requests. Try again in a minute.'})
    return false
  }
  return true
}
export function upstream(url, headers={}) {
  return fetch(url, {redirect:'error', signal:AbortSignal.timeout(11000),
    headers:{Accept:'application/json', ...headers}})
}
