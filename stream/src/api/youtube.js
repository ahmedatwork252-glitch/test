import {json} from './request.js'
export const lookup = (song, signal) => json('/api/youtube?'+new URLSearchParams({artist:song.by,title:song.title}),signal)
let loading
export function iframeAPI() {
  if (window.YT?.Player) return Promise.resolve(window.YT)
  if (!loading) loading=new Promise((resolve,reject)=>{
    const script=document.createElement('script')
    function fail() {
      clearTimeout(timer)
      script.remove()
      loading=null
      reject(Error('Unable to open the YouTube player.'))
    }
    const timer=setTimeout(fail,12000)
    window.onYouTubeIframeAPIReady=()=>{clearTimeout(timer);resolve(window.YT)}
    script.onerror=fail
    script.src='https://www.youtube.com/iframe_api'
    document.head.append(script)
  })
  return loading
}

export const status=signal=>json('/api/youtube?mode=status',signal)
export async function searchVideos(query,signal){
  const {videos}=await json('/api/youtube?'+new URLSearchParams({mode:'search',q:query}),signal)
  if(!Array.isArray(videos))throw Error('Invalid YouTube response.')
  return videos.map(v=>({source:'yt',id:'yt:'+v.id,videoId:v.id,title:v.title,by:v.channel,art:v.art}))
}
