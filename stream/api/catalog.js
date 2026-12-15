import {catalogURL} from '../server/catalog.js'
import {allow,reply,upstream} from '../server/request.js'

export default async function catalog(req,res){
  if(!allow(req,res,'catalog',90))return
  const input=new URL(req.url,'http://local')
  // Vercel rewrites supply "route". Netlify invokes the same handler on the original path.
  let raw=input.pathname+input.search
  if(input.pathname==='/api/catalog'){
    const route=input.searchParams.get('route')
    input.searchParams.delete('route')
    if(!route||/[?#]/.test(route))return reply(res,400,{error:'Invalid route.'})
    raw='/'+route+'?'+input.searchParams
  }
  const url=catalogURL(raw)
  if(!url)return reply(res,400,{error:'Invalid catalog request.'})
  try{
    const response=await upstream(url,{'User-Agent':'MahawiPlay/1.0 (https://github.com/ahmedatwork252-glitch/test)'})
    if(response.status===429)return reply(res,429,{error:'Provider rate limit reached.'})
    const data=await response.json()
    reply(res,response.status,data)
  }catch(error){
    console.error('Catalog request failed',url.pathname,error.message)
    reply(res,502,{error:'The music provider could not be reached.'})
  }
}
