import {useEffect,useState} from 'react'
export function useResource(key,fetcher,delay=0,refreshMs=0) {
  const [version,setVersion]=useState(0)
  const [state,setState]=useState({})
  useEffect(()=>{
    if (!key) {setState({});return}
    const controller=new AbortController()
    const timer=setTimeout(async()=>{
      try {
        const data=await fetcher(controller.signal)
        if (!controller.signal.aborted) setState({key,version,data})
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error('Music request failed',key,error)
          setState({key,version,error})
        }
      }
    },delay)
    return ()=>{clearTimeout(timer);controller.abort()}
  },[key,version,delay])
  useEffect(()=>{
    if(!refreshMs||!key||state.data==null)return
    // Refresh long-lived chart views on the next visit, never poll a hidden tab.
    const expires=Date.now()+refreshMs
    function revisit(){
      if(!document.hidden && Date.now()>=expires)setVersion(n=>n+1)
    }
    window.addEventListener('hashchange',revisit)
    document.addEventListener('visibilitychange',revisit)
    return ()=>{
      window.removeEventListener('hashchange',revisit)
      document.removeEventListener('visibilitychange',revisit)
    }
  },[key,refreshMs,state])
  return { ...(key && state.key===key && state.version===version ? state : {loading:!!key}),
    retry:()=>setVersion(n=>n+1) }
}
