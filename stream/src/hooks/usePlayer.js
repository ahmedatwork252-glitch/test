import {useEffect,useRef,useState} from 'react'
import {preview} from '../api/deezer'
import {stream} from '../api/audius'
import {lookup,iframeAPI} from '../api/youtube'
import {step,shuffled} from './queue'

export function usePlayer(){
  const [queue,setQueue]=useState([]), [index,setIndex]=useState(0)
  const [shuffle,setShuffle]=useState(false),[repeat,setRepeat]=useState('off')
  const [playing,setPlaying]=useState(false),[volume,setVolume]=useState(.75)
  const [time,setTime]=useState(0),[duration,setDuration]=useState(0)
  const [video,setVideo]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false)
  const [session,setSession]=useState(null)
  const device=useRef(null), end=useRef(null), level=useRef(volume)
  const song=queue[index]
  function start(list,i=0,full=false) {
    if(!list[i])return
    device.current?.pause()
    setQueue(list);setIndex(i)
    setError('');setBusy(true);setPlaying(false);setTime(0);setDuration(0)
    setVideo(null)
    setSession({t:list[i],full:full||list[i].source==='yt'})
  }
  function play(t,list=[t],full=false){
    list=list.filter(x=>!x.unavailable || (full&&x.id===t.id))
    const n=list.findIndex(x=>x.id===t.id)
    if(n<0) return start([t],0,full)
    if(shuffle) start(shuffled(list,n),0,full)
    else start(list,n,full)
  }
  function move(dir,ended=false){
    const next=step(queue,index,dir,repeat,ended)
    if(next!==-1) start(queue,next,ended && next===index && session?.full)
    else {setPlaying(false);setBusy(false)}
  }
  end.current=()=>move(1,true)
  function flipShuffle(){
    if(!shuffle && song){setQueue(shuffled(queue,index));setIndex(0)}
    setShuffle(!shuffle)
  }
  function enqueue(t){
    if(!song) start([t])
    else setQueue(q=>[...q,t])
  }
  function remove(i){
    if(i===index)return
    setQueue(q=>q.filter((_,j)=>j!==i))
    if(i<index)setIndex(index-1)
  }
  function toggle(){
    if(device.current && error==='Tap Play to start playback.')return device.current.play()
    if(!device.current || error) return start(queue,index,!!session?.full)
    if(playing) device.current.pause()
    else device.current.play()
  }
  function seek(pos){device.current?.seek(pos);setTime(pos)}
  function loud(v){level.current=v;setVolume(v);device.current?.volume(v)}
  function closeVideo(){
    device.current?.pause()
    setSession(null);setVideo(null);setPlaying(false);setTime(0);setDuration(0);setBusy(false);setError('')
  }

  useEffect(()=>{
    if(!session)return
    const {t,full}=session
    const controller=new AbortController(), {signal}=controller
    let media,yt,interval,timeout
    const fail=message=>{
      if(signal.aborted)return
      setError(message);setBusy(false);setPlaying(false)
    }
    const background=()=>{if(document.hidden && full) yt?.pauseVideo?.()}
    const offline=()=>{if(full) closeVideo()}
    document.addEventListener('visibilitychange',background)
    window.addEventListener('offline',offline)
    async function audio(){
      const dz=t.source==='dz'
      const src=dz ? await preview(t.id,signal) : stream(t.id)
      if(signal.aborted)return
      if(!src || !src.startsWith('https://'))return fail('Preview unavailable. Try Play full song.')
      // Audius streams may redirect to independent content nodes.
      const a=media=new Audio()
      if(!dz)a.crossOrigin='anonymous'
      const run=()=>a.play().catch(e=>{
        if(signal.aborted||a!==media)return
        if(e.name==='NotAllowedError'){clearTimeout(timeout);setBusy(false);setError('Tap Play to start playback.')}
        else if(e.name!=='NotSupportedError')fail('Playback interrupted. Try again.')
      })
      device.current={play:run,pause:()=>a.pause(),seek:s=>{a.currentTime=s},volume:v=>{a.volume=v}}
      a.volume=level.current
      clearTimeout(timeout)
      timeout=setTimeout(()=>{
        a.onerror=null
        a.pause();a.removeAttribute('src');a.load()
        fail('This stream timed out. Tap Play to retry.')
      },20000)
      a.onplaying=()=>{clearTimeout(timeout);setBusy(false);setPlaying(true);setError('')}
      a.onpause=()=>setPlaying(false)
      a.onloadedmetadata=()=>setDuration(dz?Math.min(30,a.duration):a.duration)
      a.ontimeupdate=()=>{
        setTime(a.currentTime)
        if(dz && a.currentTime>=30 && a.duration>30){a.pause();a.onended=null;end.current()}
      }
      a.onended=()=>end.current()
      a.onerror=()=>{
        clearTimeout(timeout)
        console.error('Audio playback failed',t.id,a.error)
        fail(dz?'Preview unavailable. Try Play full song.':'Audius cannot stream this track right now.')
      }
      a.src=src
      run()
    }
    async function youtube(){
      const result=t.source==='yt'?{id:t.videoId,title:t.title}:await lookup(t,signal)
      if(!/^[\w-]{11}$/.test(result.id||''))throw Error('Invalid video selection.')
      if(signal.aborted)return
      setVideo(result)
      const YT=await iframeAPI()
      if(signal.aborted)return
      if(document.hidden || document.querySelector('dialog[open]'))return closeVideo()
      const host=document.getElementById('yt-host')
      const slot=document.createElement('div')
      host.replaceChildren(slot)
      timeout=setTimeout(()=>fail('Player timed out. Check your connection.'),15000)
      yt=new YT.Player(slot,{
        width:'100%',height:'100%',videoId:result.id,
        playerVars:{controls:1,playsinline:1,origin:location.origin},
        events:{
          onReady:({target:p})=>{
            if(signal.aborted)return
            clearTimeout(timeout);setBusy(false)
            device.current={play:()=>p.playVideo(),pause:()=>p.pauseVideo(),
              seek:s=>p.seekTo(s,true),volume:v=>{p.setVolume(v*100);if(v)p.unMute()}}
            p.setVolume(level.current*100)
            interval=setInterval(()=>{
              if(!signal.aborted){setTime(p.getCurrentTime()||0);setDuration(p.getDuration()||0)}
            },300)
            if(!document.hidden && !document.querySelector('dialog[open]'))p.playVideo()
          },
          onStateChange:({data})=>{
            if(signal.aborted)return
            if(data===1&&(document.hidden||document.querySelector('dialog[open]'))){yt.pauseVideo();return}
            setPlaying(data===1)
            if(data===1)setError('')
            if(data===0)end.current()
          },
          onError:()=>{clearTimeout(timeout);fail('This video cannot play here. Choose another result.')}
        }
      })
    }
    const overlays=new MutationObserver(()=>{
      if(full && document.querySelector('dialog[open]'))yt?.pauseVideo?.()
    })
    if(full)overlays.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open']})
    const task=full?youtube():audio()
    task.catch(e=>{
      if(!signal.aborted)console.error('Could not start playback',t.id,e)
      fail(e.name==='Error'?e.message:'Could not reach the music service. Try again.')
    })
    return ()=>{
      overlays.disconnect();controller.abort();clearInterval(interval);clearTimeout(timeout)
      document.removeEventListener('visibilitychange',background)
      window.removeEventListener('offline',offline)
      if(media){
        media.onplaying=media.onpause=media.ontimeupdate=media.onloadedmetadata=media.onerror=media.onended=null
        media.pause();media.removeAttribute('src');media.load()
      }
      yt?.destroy()
      device.current=null
    }
  },[session])
  return {queue,index,song,playing,volume,time,duration,shuffle,repeat,busy,error,video,
    full:!!session?.full,start,play,enqueue,remove,move,toggle,seek,loud,closeVideo,flipShuffle,
    cycle:()=>setRepeat({off:'all',all:'one',one:'off'}[repeat])}
}
