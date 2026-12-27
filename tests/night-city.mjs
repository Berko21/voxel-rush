import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createClient} from './client.mjs'
const host=await createClient(), guest=await createClient()
const h=host.get('engine/wall-marks'),g=guest.get('engine/wall-marks')
host.game.elapsed=guest.game.elapsed=5;h.resetMarks();g.resetMarks()
const hit=(h,x,z,y,vx,vz)=>h.wallContact({x,z,y,vx,vz,vy:0},.005)
hit(h,7.17,18,1.65,40,0)
assert.equal(host.game.wallMarks.length,1)
assert.equal(host.game.wallMarks[0][4],3)
assert(host.game.wallMarks[0][1]<7&&host.game.wallMarks[0][1]>6.3)
hit(h,7.17,14,1.65,40,0) // opening
hit(h,7.17,18,8.65,40,0) // not a registered wall
hit(h,.2,0,0,0,40) // floor
assert.equal(host.game.wallMarks.length,1)
const model=async url=>{const b=readFileSync('public'+url);return {ok:true,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}}
assert(await host.get('assets/block21').loadBlock21(model))
assert(await host.get('assets/district').loadDistrict(model))
hit(h,7.17,18,1.65,40,0);assert.equal(host.game.wallMarks.length,2)
hit(h,7.03,18,1.45,-40,0);assert.equal(host.game.wallMarks.at(-1)[4],1)
const rows=JSON.parse(JSON.stringify(h.recentMarks()))
g.readMarks(rows); g.readMarks(rows);g.readMarks([[500,1,2,3,0,42],[700,-90,1,1,3,5]])
assert.equal(guest.game.wallMarks.length,3)
assert.deepEqual(JSON.parse(JSON.stringify(guest.game.wallMarks)),rows)
for(let i=0;i<80;i++)hit(h,7.09,18+i*.002,1.43,40,0)
assert.equal(host.game.wallMarks.length,72)
assert.equal(h.recentMarks().length,4);host.game.elapsed=6;assert.equal(h.recentMarks(),undefined)
let drawn=0;function draw(){drawn++}draw.inView=()=>true
h.drawMarks(draw);assert.equal(drawn,72);host.game.elapsed=73;h.drawMarks(draw);assert.equal(drawn,72)
const {shadowFrame}=host.get('engine/night-fx')
for(const z of [-70,-14,0,14,70])for(const x of [-70,-14,0,14,70]){
 const a=shadowFrame(x,z,0,1.8,.65,0,1),b=shadowFrame(x-.01,z,0,1.8,.65,0,1)
 assert(a.m.every(Number.isFinite));assert(Math.hypot(a.m[6]-b.m[6],a.m[8]-b.m[8])<.3)
}
console.log('Night city: actual facade / doorway, replica/repeat, capped decals, expiry, stable directional shadows OK')
