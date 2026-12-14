import assert from 'node:assert/strict'
import {choose} from '../gemini.mjs'
const data={prompt:'relax',tracks:[{title:'A',url:'private-file',art:'private-cover'},{title:'B'}]}
const mock=async(url,opts)=>{
 assert(!url.includes('test-key'))
 assert.equal(opts.headers['x-goog-api-key'],'test-key')
 assert(!opts.body.includes('private-'))
 return Response.json({candidates:[{content:{parts:[{text:'[1,1,99,-1,"0",0]'}]}}]})
}
assert.deepEqual(await choose(data,'test-key',mock),[1,0])
assert.deepEqual(await choose(data,'',mock),[])
assert.deepEqual(await choose(data,'test-key',async()=>({ok:false})),[])
console.log('DJ filtering and fallback passed')
