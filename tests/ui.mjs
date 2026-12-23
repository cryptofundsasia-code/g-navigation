// Exercise event handlers without requiring a browser or network.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read = name => readFileSync(new URL('../watch/'+name,import.meta.url),'utf8')
const html=read('index.html')
const fields={}
function get(id) {
  assert(html.includes('id="'+id+'"'))
  return fields[id] ??= {classList:{toggle(){},add(){},remove(){}}}
}
globalThis.document={getElementById:get, querySelector:()=>({classList:{add(){},remove(){}}})}
globalThis.fetch=async()=>({text:async()=>read('route.ndjson')})
await import('../watch/app.mjs')
assert.equal(fields.step.textContent,'BẢN TIN 1 / 8')
fields.next.onclick()
fields.next.onclick()
assert.equal(fields.dist.textContent,'45 m')
assert.equal(fields.buzz.textContent,'Có')
for(let i=0;i<5;i++)fields.next.onclick()
assert.equal(fields.state.textContent,'Đã kết thúc')
fields.play.onclick()
fields.play.onclick()
assert.equal(fields.step.textContent,'BẢN TIN 1 / 8')
await fields.file.onchange({target:{files:[{size:1,text:async()=>'!'}]}})
assert(fields.err.textContent.includes('NDJSON'))
