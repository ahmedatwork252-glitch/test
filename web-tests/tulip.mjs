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
