import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {receiver} from '../watch/receiver.mjs'
const frames = readFileSync(new URL('../watch/route.ndjson', import.meta.url),'utf8').trim().split('\n').map(x=>JSON.parse(x))
let count=0, buzz=0
const send=receiver(42,()=>count++,()=>buzz++)
for (const f of frames) {
  for (const bad of [{session:1},{v:2},{turn:'constructor'},{meters:-1},{speed:NaN}])
    assert.equal(send({...f,...bad}),false)
  assert.equal(send(f),true)
  assert.equal(send(f),false)
}
assert.equal(send({...frames[0],seq:99}),false)
assert.equal(count,8)
assert.equal(buzz,3)
