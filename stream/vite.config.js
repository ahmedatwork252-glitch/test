import {Agent} from 'node:https'
import { defineConfig, loadEnv } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import deezer from './api/deezer.js'
import youtube from './api/youtube.js'
import { catalogURL } from './server/catalog.js'

function setup(server) {
  server.middlewares.use((req,res,next) => {
    const route = req.url.split('?')[0]
    if (route.startsWith('/deezer/') || route.startsWith('/lrclib/')) {
      if (req.method !== 'GET' || !catalogURL(req.url)) {
        res.writeHead(400,{'Content-Type':'application/json'})
        return res.end(JSON.stringify({error:'Invalid catalog request.'}))
      }
      // Never pass a Codespaces session or application credentials to a provider.
      for(const key of Object.keys(req.headers)) {
        if(!['accept','accept-encoding','user-agent','host'].includes(key)) delete req.headers[key]
      }
    }
    const run = route === '/api/deezer' ? deezer : route === '/api/youtube' ? youtube : null
    if (!run) return next()
    run(req,res).catch(next)
  })
}

const agent=new Agent({keepAlive:true,timeout:20000,proxyEnv:process.env.NODE_USE_ENV_PROXY==='1'?process.env:undefined})
const proxy = {
  '/deezer': {target:'https://api.deezer.com',changeOrigin:true,agent,rewrite:p=>p.replace(/^\/deezer/,'')},
  '/lrclib': {target:'https://lrclib.net',changeOrigin:true,agent,rewrite:p=>p.replace(/^\/lrclib/,'')}
}
export default defineConfig(({mode}) => {
  process.env.YOUTUBE_API_KEY ||= loadEnv(mode, process.cwd(),'YOUTUBE_API_KEY').YOUTUBE_API_KEY || ''
  if(mode==='development')console.log('[MahawiPlay] YouTube key '+(process.env.YOUTUBE_API_KEY.trim()?'detected':'missing'))
  const codespace=process.env.CODESPACE_NAME
  const domain=process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN
  const allowedHosts=codespace && domain ? [codespace+'-5173.'+domain] : []
  return {
    server:{host:true,port:5173,strictPort:true,allowedHosts,proxy},
    preview:{proxy},
    plugins:[tailwindcss(), {name:'mahawi-api',configureServer:setup,configurePreviewServer:setup}]
  }
})
