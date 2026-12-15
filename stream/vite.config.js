import { defineConfig, loadEnv } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import deezer from './api/deezer.js'
import youtube from './api/youtube.js'

function setup(server) {
  server.middlewares.use((req,res,next) => {
    const route = req.url.split('?')[0]
    const run = route === '/api/deezer' ? deezer : route === '/api/youtube' ? youtube : null
    if (!run) return next()
    run(req,res).catch(next)
  })
}
export default defineConfig(({mode}) => {
  process.env.YOUTUBE_API_KEY ||= loadEnv(mode, process.cwd(),'YOUTUBE_API_KEY').YOUTUBE_API_KEY || ''
  return {plugins:[tailwindcss(), {name:'mahawi-api',configureServer:setup,configurePreviewServer:setup}]}
})
