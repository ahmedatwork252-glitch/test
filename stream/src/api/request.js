export async function json(url,signal) {
  const timeout=AbortSignal.timeout(20000)
  const response=await fetch(url,{signal:signal?AbortSignal.any([signal,timeout]):timeout,cache:'no-store'})
  const data=await response.json().catch(cause=>{
    if(response.status===429)return null
    throw Error('Expected JSON from '+url.split('?')[0]+' (HTTP '+response.status+'). Check the proxy.',{cause})
  })
  if(!response.ok || !data || data.error){
    const reason=data?.error
    const message=typeof reason==='string'?reason:reason?.message
    const code=Number(reason?.code)
    const limited=response.status===429 || (url.startsWith('/deezer/') && code===4)
    const error=Error(message || (limited?'Provider rate limit reached.':'Music service unavailable (HTTP '+response.status+').'))
    throw Object.assign(error,{status:response.status,code,limited,endpoint:url.split('?')[0]})
  }
  return data
}
export function rows(value){
  if(!Array.isArray(value?.data))throw Error('The music service returned an invalid list. Expected a data array.')
  return value.data
}
export const unique = list => [...new Map(list.filter(Boolean).map(x=>[x.id,x])).values()]
