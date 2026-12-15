import test from 'node:test'
import assert from 'node:assert/strict'
import deezer,{deezerURL} from '../api/deezer.js'
import youtube from '../api/youtube.js'
import {step,shuffled} from '../src/hooks/queue.js'
import {playable,stream} from '../src/api/audius.js'
import {charts,track} from '../src/api/deezer.js'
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
  t.mock.method(globalThis,'fetch',async()=>Response.json({tracks:{data:[song,song]},albums:{data:[]}}))
  const chart=await charts()
  assert.equal(chart.derived,true)
  assert.equal(chart.albums.length,1)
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
