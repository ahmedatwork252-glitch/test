import assert from 'node:assert/strict'
import {restore} from '../web/library.js'
const t={key:'upload:a',title:'Rose',artist:'Band',source:'upload',genre:'ambient'}
const data={version:1,lists:[{name:'Mix',keys:[t.key,'unknown']}],liked:[t.key],history:[]}
assert.equal(restore(data,[t]).missing,1)
assert.equal(restore(data,[t]).lists[0].tracks[0],t)
assert.throws(()=>restore({...data,liked:[{}]},[t]))
