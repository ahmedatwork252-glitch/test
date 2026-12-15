import {useEffect,useState} from 'react'
export function useResource(key,fetcher,delay=0) {
  const [version,setVersion]=useState(0)
  const [state,setState]=useState({})
  useEffect(()=>{
    if (!key) return
    const controller=new AbortController()
    const timer=setTimeout(async()=>{
      try {
        const data=await fetcher(controller.signal)
        if (!controller.signal.aborted) setState({key,version,data})
      } catch {
        if (!controller.signal.aborted) setState({key,version,error:true})
      }
    },delay)
    return ()=>{clearTimeout(timer);controller.abort()}
  },[key,version,delay])
  return { ...(key && state.key===key && state.version===version ? state : {loading:!!key}),
    retry:()=>setVersion(n=>n+1) }
}
