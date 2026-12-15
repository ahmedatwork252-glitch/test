// Only read catalog metadata. Never proxy arbitrary URLs, credentials, audio or redirects.
const deezer=/^\/(?:chart\/\d{1,12}\/(?:tracks|albums|artists)|genre|artist\/\d{1,16}(?:\/(?:top|albums))?|(?:track|album)\/\d{1,16}|search(?:\/(?:artist|album))?)$/
const lyrics=/^\/api\/(?:get|search)$/
export function catalogURL(raw) {
  if (!/^\/(deezer|lrclib)\//.test(raw) || raw.length>2048) return null
  const {pathname,searchParams}=new URL(raw,'http://local')
  const slash=pathname.indexOf('/',1)
  const service=pathname.slice(1,slash),path=pathname.slice(slash)
  if(service==='deezer' ? !deezer.test(path) : service!=='lrclib'||!lyrics.test(path))return null
  const url=new URL(path,service==='deezer'?'https://api.deezer.com':'https://lrclib.net')
  const allowed=service==='deezer'?['q','limit']:['artist_name','track_name','album_name','duration','q']
  for(const [key,value] of searchParams){
    if(!allowed.includes(key)||url.searchParams.has(key)||!value.trim()||value.length>400||
      /[\u0000-\u001f]/.test(value)||key==='limit'&&!/^(?:[1-9]|[1-4]\d|50)$/.test(value))return null
    url.searchParams.set(key,value)
  }
  if(path.startsWith('/search')&&!url.searchParams.has('q'))return null
  return url
}
