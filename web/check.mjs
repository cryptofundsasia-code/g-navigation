import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {layer,modes,sources,requestRoute,search} from './sources.mjs'
import {decode,prepare,parseRoute} from './route.mjs'
const demo=JSON.parse(readFileSync('mobile/phone/src/main/assets/demo.json'))
const t=prepare(demo)
assert.equal(t.frame(t.total).remaining,0)
assert.equal(t.frame(t.d[7]).step.i,8)
assert(t.match([0,0]).error>1000)
assert(t.match(demo.points[3]).error<.001)
assert.throws(()=>prepare({...demo,steps:[]}))
assert.throws(()=>decode('~'))
assert.equal(sources.length,17)
assert.equal(new Set(sources.map(x=>x[0])).size,17)
assert.equal(layer('taiwan',[{Longitude:'121.5',Latitude:'25.2',Address:'A'}]).features[0].properties.name,'A')
assert.throws(()=>layer('taiwan',[{Longitude:500,Latitude:2}]))
assert.throws(()=>layer('roads',{features:[{geometry:{type:'Point',coordinates:[1,2]}}]}))
let url
globalThis.fetch=async u=>{url=u;return {ok:true,json:async()=>({features:[]})}}
for(const mode of modes){
 await requestRoute([1,2],[3,4],mode)
 const data=JSON.parse(url.searchParams.get('json'))
 assert.equal(data.costing,mode);assert.equal(data.locations[0].lat,2)
}
await search('Hà Nội',[105,20]);assert.equal(url.hostname,'photon.komoot.io')
await search('Hà Nội',[105,20],'demo');assert.equal(url.hostname,'api.geoapify.com')
const route=parseRoute({trip:{legs:[{summary:{time:600},shape:'_p~iF~ps|U_ulLnnqC_mqNvxq`@',maneuvers:[{begin_shape_index:1,type:11}]}]}})
assert.equal(prepare(route).frame(0).step.turn,'right')
assert.deepEqual(route.points[0],[-12.02,3.85])
console.log('Web route, providers and credits OK')
