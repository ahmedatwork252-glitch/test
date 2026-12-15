import catalog from '../../api/catalog.js'
import youtube from '../../api/youtube.js'

export const config={path:['/deezer/*','/lrclib/*','/api/youtube']}
export default async function music(request,context){
  const url=new URL(request.url)
  const req={url:url.pathname+url.search,method:request.method,
    headers:Object.fromEntries(request.headers),socket:{remoteAddress:context.ip}}
  const headers=new Headers()
  let response
  const res={setHeader:(key,value)=>headers.set(key,value),
    end:body=>{response=new Response(body,{status:res.statusCode,headers})}}
  await (url.pathname==='/api/youtube'?youtube:catalog)(req,res)
  return response
}
