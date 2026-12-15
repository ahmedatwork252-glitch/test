export async function json(url,signal) {
  const timeout = AbortSignal.timeout(15000)
  const response = await fetch(url,{signal:signal?AbortSignal.any([signal,timeout]):timeout,cache:'no-store'})
  const data = await response.json()
  if (!response.ok || data.error) throw Error(typeof data.error === 'string' ? data.error : 'Music service unavailable.')
  return data
}
export const rows = value => Array.isArray(value?.data) ? value.data : []
export const unique = list => [...new Map(list.filter(Boolean).map(x=>[x.id,x])).values()]
