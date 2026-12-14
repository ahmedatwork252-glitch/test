import assert from 'node:assert/strict'
import {restore} from '../web/library.js'
const t={key:'upload:a',title:'Rose',artist:'Band',source:'upload',genre:'ambient'}
const data={version:1,lists:[{name:'Mix',keys:[t.key,'unknown']}],liked:[t.key],history:[]}
assert.equal(restore(data,[t]).missing,1)
assert.equal(restore(data,[t]).lists[0].tracks[0],t)
assert.throws(()=>restore({...data,liked:[{}]},[t]))
import {suggest} from '../web/taste.js'
assert.deepEqual(suggest([t,{...t,blocked:true},{...t,metadataOnly:true}],'هادئ',[],[]),[t])
assert.deepEqual(suggest([t],'workout',[],[]),[])
assert.equal(suggest([{...t,artist:'B',key:'b'},t],'',[t],[])[0],t)
import {summary,periodKey} from '../web/garden.js'
const month={a:{plays:1,seconds:60,last:5}}
assert.equal(summary({'2026-03':month,'2026-04':month},'2026')[0].seconds,120)
assert.equal(periodKey(new Date(2026,1,1)),'2026-02')
import {joinPCM,leveling,bands} from '../web/sound.js'
assert.equal(bands.length,10)
assert.ok(leveling(.9)<1)
const wav=Buffer.alloc(48)
wav.write('RIFF');wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16)
wav.writeUInt16LE(1,20);wav.writeUInt16LE(2,32);wav.write('data',36);wav.writeUInt32LE(4,40)
wav.writeUInt32LE(123,44)
const joined=await joinPCM([new Blob([wav]),new Blob([wav])])
assert.equal(joined.size,52)
assert.equal(Buffer.from(await joined.arrayBuffer()).readUInt32LE(48),123)
await assert.rejects(joinPCM([new Blob([wav]),new Blob(['bad'])]))
import {stamp} from '../web/verse.js'
const rows=[{text:'one',at:1},{text:'two',at:3}]
assert.equal(stamp(rows,1,2)[1].at,2)
assert.equal(rows[1].at,3)
assert.throws(()=>stamp(rows,1,.5))
import {daily,explain} from '../web/taste.js'
const tracks=Array.from({length:32},(_,i)=>({...t,key:'a:'+i}))
assert.deepEqual(daily(tracks),daily(tracks))
assert.notDeepEqual(daily(tracks,new Date(2026,1,1)),daily(tracks,new Date(2026,1,2)))
assert.ok(daily(tracks).every(x=>tracks.includes(x)))
assert.match(explain(t,{liked:[t]}),/liked/)
import {matrix} from '../web/invite.js'
import {createHash} from 'node:crypto'
assert.throws(()=>matrix('a'.repeat(79)))
assert.equal(createHash('sha256').update(Buffer.from(matrix('https://music.example.org/#join=ab05ba0324').flat())).digest('hex'),'e7f88a331e3b73be11ca18360c30fa48dc512e4141376a413597d942ec5f4ae4')
import {parseCommand} from '../web/catalog-v4.js'
import {searchLocal} from '../web/local-search-v8.js'
assert.equal(parseCommand('التالي').action,'next')
assert.equal(parseCommand('شغل اختبار').action,'play_search')
assert.equal(searchLocal([t],'ambent')[0],t)
import {searchCollections} from '../web/local-search-v8.js'
const album={...t,album:'Blossom'}
assert.equal(searchCollections([album],[],'artists','band')[0].items[0],album)
assert.equal(searchCollections([album],[],'albums','blosom')[0].name,'Blossom')
assert.equal(searchCollections([album],[{keys:[t.key],name:'Rain'}],'playlists','rain')[0].items[0],album)

const wordRows=[{text:'sung',at:1,end:2,words:[{start:1,end:2,text:'sung'}]}]
const moved=stamp(wordRows,0,4)
assert.equal(moved[0].words[0].start,4)
assert.equal(moved[0].words[0].end,5)
assert.equal(wordRows[0].words[0].start,1)
import {fadeGains} from '../web/transport.js'
for(const curve of ['Linear','Smooth','Equal power']){
 const [a,b]=fadeGains(.36,curve)
 assert.ok(curve==='Equal power'?Math.abs(a*a+b*b-1)<1e-8:a+b===1)
 assert.deepEqual(fadeGains(0,curve),[1,0])
}
import {related,mixPrompt} from '../web/taste.js'
assert.equal(related(t,tracks).length,32)
assert.equal(mixPrompt('Make a calm playlist of 6 songs',tracks).tracks.length,6)
assert.equal(parseCommand('Xiga').action,'next')
import {compatibility} from '../web/taste.js'
assert.equal(compatibility(['a','b'],['a','c']),33)
assert.equal(compatibility([],['a']),null)
import {authenticator,code} from '../access.mjs'
const verify=authenticator('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ')
assert.equal(code(Buffer.from('12345678901234567890'),1),'287082')
assert.equal(verify('000000',59000),false)
assert.equal(verify('287082',59000),true)
assert.equal(verify('287082',59000),false)
import {seal,unlock,validateDiary} from '../web/vault.js'
const phrase=crypto.randomUUID()
const payload={...data,diary:validateDiary([{id:t.key,title:'Song',note:'Memory',at:5,art:''}])}
const encrypted=await seal(payload,phrase)
assert.deepEqual(await unlock(encrypted,phrase),payload)
await assert.rejects(unlock(encrypted,crypto.randomUUID()))
const altered=new Uint8Array(await encrypted.arrayBuffer())
altered[altered.length-1]^=1
await assert.rejects(unlock(new Blob([altered]),phrase))
import {setPersonalServer,authorizedStream,disconnectPersonal} from '../web/open-audio-v7.js'
setPersonalServer('https://example.invalid','test','fixture')
const personal={source:'navidrome',id:'abc'}
assert.equal(new URL(authorizedStream(personal,128)).searchParams.get('maxBitRate'),'128')
assert.equal(new URL(authorizedStream(personal,-1)).searchParams.has('maxBitRate'),false)
disconnectPersonal()
import {shortlist} from '../web/taste.js'
const choices=[t,{...t,key:'b',language:'Somali',title:'Light'}, {...t,key:'c',title:'Light',language:'Somali'}, {...t,key:'d',title:'Day',blocked:true}]
assert.deepEqual(shortlist(choices,'calm Somali music').map(x=>x.key),['b'])
assert.deepEqual(shortlist(choices,'dance'),[])
assert.equal(shortlist(choices,'relax',{},[],['upload:a']).length,1)
