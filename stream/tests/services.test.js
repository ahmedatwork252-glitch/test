import test from 'node:test'
import assert from 'node:assert/strict'
import deezer,{deezerURL} from '../api/deezer.js'
import youtube from '../api/youtube.js'
import {step,shuffled} from '../src/hooks/queue.js'
import {playable,stream} from '../src/api/audius.js'
import {chartTracks,albumsFromTracks,track,preview,artistTop,chartArtists,genres} from '../src/api/deezer.js'
import {metadata} from '../src/hooks/useLibrary.js'

async function call(fn,query='',method='GET',headers={}) {
  const res={headers:{},setHeader(k,v){this.headers[k]=v},end(s){this.body=JSON.parse(s)}}
  await fn({url:'/api/test?'+query,method,headers},res)
  return res
}
test('Deezer proxy has a fixed origin and no arbitrary path or media forwarding',async()=>{
  for(const query of ['resource=album&id=../1','resource=track&id=1%2Fpreview','resource=search&q=','resource=https://example.com','resource=search&q='+'a'.repeat(101)])
    assert.equal((await call(deezer,query)).statusCode,400)
  const url=deezerURL(new URLSearchParams({resource:'search-album',q:'A & B',url:'https://example.com'}))
  assert.equal(url.href,'https://api.deezer.com/search/album?q=A+%26+B&limit=20')
  assert.equal((await call(deezer,'resource=chart','POST')).statusCode,405)
  assert.equal((await call(deezer,'resource=chart','GET',{'sec-fetch-site':'cross-site'})).statusCode,403)
})
test('catalog handles quota and application errors even under HTTP 200',async t=>{
  t.mock.method(globalThis,'fetch',async()=>Response.json({error:{code:4}}))
  assert.equal((await call(deezer,'resource=chart')).statusCode,429)
})
test('optional YouTube key stays server side, handles quota and returns top video',async t=>{
  const old=process.env.YOUTUBE_API_KEY
  t.after(()=>{if(old===undefined)delete process.env.YOUTUBE_API_KEY;else process.env.YOUTUBE_API_KEY=old})
  const q='artist=Pink+Cloud&title=Test'
  delete process.env.YOUTUBE_API_KEY
  assert.equal((await call(youtube,q)).statusCode,503)
  process.env.YOUTUBE_API_KEY='fixture'
  let quota=false
  t.mock.method(globalThis,'fetch',async (url,opts)=>{
    const p=new URL(url).searchParams
    assert.equal(opts.headers['X-Goog-Api-Key'],'fixture')
    assert.equal(p.get('q'),'Pink Cloud Test official audio')
    assert.equal(p.get('maxResults'),'1')
    assert.equal(p.get('videoEmbeddable'),'true')
    assert(!url.includes('fixture'))
    if(quota)return Response.json({error:{errors:[{reason:'quotaExceeded'}]}},{status:403})
    return Response.json({items:[{id:{videoId:'aAbBcCdDeEf'},snippet:{title:'Top'}}]})
  })
  const ok=await call(youtube,q)
  assert.deepEqual(ok.body,{id:'aAbBcCdDeEf',title:'Top'})
  assert.equal(ok.headers['Cache-Control'],'private, no-store')
  quota=true
  assert.equal((await call(youtube,q)).statusCode,429)
})
test('Deezer preview URL never persists and missing album charts use distinct releases',async t=>{
  const song={id:9,title:'Light',duration:213,preview:'https://preview.example',artist:{name:'A',id:3},album:{id:1,title:'Lights'}}
  const item=track(song)
  assert.equal(item.duration,30)
  assert(!JSON.stringify(metadata(item)).includes('preview.example'))
  t.mock.method(globalThis,'fetch',async()=>Response.json({data:[song,song]}))
  const tracks=await chartTracks(0)
  assert.equal(albumsFromTracks(tracks).length,1)
})
test('Audius filters gated tracks and validates stream ids',()=>{
  const track={id:'abc',title:'Sample',user:{name:'A'}}
  assert.ok(playable(track))
  for(const restriction of [{is_stream_gated:true},{access:{stream:false}},{is_streamable:false},{is_unlisted:true}])
    assert.ok(!playable({...track,...restriction}))
  assert.throws(()=>stream('au:../file'))
  assert.equal(stream('au:abc'),'https://api.audius.co/v1/tracks/abc/stream?app_name=MahawiPlay')
})
test('queue order, shuffle, repeat and manual skip',()=>{
  const list=[1,2,3,4]
  const mix=shuffled(list,2)
  assert.equal(mix[0],3)
  assert.deepEqual([...mix].sort(),list)
  assert.equal(step(list,3,1,'off',true),-1)
  assert.equal(step(list,3,1,'all',true),0)
  assert.equal(step(list,1,1,'one',true),1)
  assert.equal(step(list,1,1,'one'),2)
  assert.equal(step(list,0,-1,'off'),3)
})

import {catalogURL} from '../server/catalog.js'
import catalog from '../api/catalog.js'
import netlify from '../netlify/functions/music.mjs'

test('chart cache expires after 15 minutes, missing previews stay visible, track refresh bypasses cache',async t=>{
  let now=1
  t.mock.method(Date,'now',()=>now)
  const calls=[]
  t.mock.method(globalThis,'fetch',async url=>{
    calls.push(url)
    if(url==='/deezer/track/5')return Response.json({id:5,preview:'https://example.org/'+calls.length})
    return Response.json({data:[{id:5,title:'Mock',preview:null}]})
  })
  const chart=await chartTracks(132)
  assert.equal(chart.length,1)
  assert.equal(chart[0].unavailable,true)
  now+=14*60000
  await chartTracks(132)
  assert.equal(calls.length,1)
  now+=60001
  await chartTracks(132)
  assert.deepEqual(calls,Array(2).fill('/deezer/chart/132/tracks?limit=50'))
  assert.notEqual(await preview('dz:5'),await preview('dz:5'))
})
test('quota codes retry exactly once and missing lists throw',async t=>{
  let calls=0
  t.mock.method(globalThis,'fetch',async url=>{
    calls++
    if(url.includes('artist/75798/top'))return Response.json({error:{code:4,message:'quota'}})
    if(url.endsWith('/genre'))return new Response('slow down',{status:429})
    return Response.json({unexpected:[]})
  })
  await assert.rejects(artistTop(75798),/quota/)
  assert.equal(calls,2)
  await assert.rejects(genres(),/rate limit/)
  assert.equal(calls,4)
  await assert.rejects(chartArtists(132),/data array/)
  assert.equal(calls,5)
})
test('production proxies preserve query parameters and restrict the destination',async t=>{
  for(const path of ['/deezer/track/1/stream','/deezer/chart/0/tracks?limit=500','/lrclib/api/publish','/other/api/get'])
    assert.equal(catalogURL(path),null)
  const calls=[]
  t.mock.method(globalThis,'fetch',async (url,opts)=>{
    calls.push(url.href)
    assert.equal(opts.headers.Cookie,undefined)
    return Response.json({data:[]})
  })
  const res={setHeader(){},end(s){this.body=JSON.parse(s)}}
  await catalog({method:'GET',headers:{},url:'/api/catalog?route=deezer/chart/0/tracks&limit=50'},res)
  assert.equal(res.statusCode,200)
  for(const path of ['/deezer/search?q=A+%26+B','/lrclib/api/get?artist_name=A&track_name=B&duration=198']){
    const result=await netlify(new Request('https://example.org'+path),{ip:'local'})
    assert.equal(result.status,200)
  }
  assert.deepEqual(calls,['https://api.deezer.com/chart/0/tracks?limit=50','https://api.deezer.com/search?q=A+%26+B','https://lrclib.net/api/get?artist_name=A&track_name=B&duration=198'])
})

import {artistPicks,genrePicks,chartPicks} from '../src/api/recovery.js'
test('a valid empty chart is not cached and the next attempt can recover',async t=>{
  let calls=0
  t.mock.method(globalThis,'fetch',async()=>Response.json({data:++calls===1?[]:[{id:4,title:'Record'}]}))
  assert.deepEqual(await chartTracks(439),[])
  assert.equal((await chartTracks(439)).length,1)
  assert.equal(calls,2)
})
test('empty rankings recover deduplicated songs and albums for the exact artist ID',async t=>{
  const a={id:'27',name:'Artist'}
  const match={id:1,title:'First',artist:a,album:{id:45,title:'Album'}}
  const other={id:2,title:'Wrong',artist:{...a,id:'7'},album:{id:46,title:'Other'}}
  t.mock.method(globalThis,'fetch',async()=>Response.json({data:[other,match,match]}))
  for(const {tracks,albums} of [await artistPicks(a,[]),await chartPicks([a])]){
    assert.deepEqual(tracks.map(t=>t.id),['dz:1'])
    assert.equal(tracks[0].unavailable,true)
    assert.deepEqual(albums.map(a=>a.id),['45'])
  }
})
test('empty artist search can recover songs from the artist’s album',async t=>{
  const a={id:'123',name:'Singer'}
  const album={id:42,title:'Record',artist:a}
  t.mock.method(globalThis,'fetch',async url=>{
    if(url.startsWith('/deezer/search/album'))return Response.json({data:[album]})
    if(url==='/deezer/album/42')return Response.json({...album,tracks:{data:[{id:6,title:'Test',artist:a}]}})
    return Response.json({data:[]})
  })
  const result=await artistPicks(a,[])
  assert.equal(result.tracks[0].albumId,'42')
  assert.equal(result.albums[0].id,'42')
})
test('genre recovery checks the returned genre and playback restrictions',async t=>{
  const base={id:'abc',title:'Some song',genre:'Pop',user:{id:'abc',name:'Artist'}}
  t.mock.method(globalThis,'fetch',async url=>{
    assert.equal(new URL(url).searchParams.get('genre'),'Pop')
    return Response.json({data:[base,{...base,genre:'Rock'},{...base,is_streamable:false}]})
  })
  assert.deepEqual((await genrePicks('Pop',[])).map(t=>t.id),['au:abc'])
})

test('YouTube status is local and direct music search requires no Deezer record',async t=>{
  const old=process.env.YOUTUBE_API_KEY
  t.after(()=>{if(old===undefined)delete process.env.YOUTUBE_API_KEY;else process.env.YOUTUBE_API_KEY=old})
  let calls=0
  t.mock.method(globalThis,'fetch',async(url,opts)=>{
    calls++
    const params=new URL(url).searchParams
    assert.equal(params.get('videoCategoryId'),'10')
    assert.equal(params.get('q'),'Adele')
    assert.equal(params.get('videoEmbeddable'),'true')
    assert.equal(opts.headers['X-Goog-Api-Key'],'fixture-test-123')
    return Response.json({items:[{id:{videoId:'aAbBcCdDeEf'},snippet:{title:'Music',channelTitle:'Channel'}},{id:{videoId:'invalid'}}]})
  })
  process.env.YOUTUBE_API_KEY=' '
  assert.deepEqual((await call(youtube,'mode=status')).body,{configured:false})
  assert.equal((await call(youtube,'mode=search&q=Adele')).statusCode,503)
  process.env.YOUTUBE_API_KEY='fixture-test-123'
  assert.deepEqual((await call(youtube,'mode=status')).body,{configured:true})
  assert.equal(calls,0)
  const results=await call(youtube,'mode=search&q=Adele')
  assert.equal(calls,1)
  assert.deepEqual(results.body,{videos:[{id:'aAbBcCdDeEf',title:'Music',channel:'Channel'}]})
})
