import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { createClient } from './client.mjs'

const { game, get } = await createClient()
const { drawActor } = get('engine/scene')
const { loadNPC } = get('assets/npcs')
const { champions, target } = get('assets/models')
const { packScene, unpackScene } = get('multiplayer/link')
const { landing } = get('balance/enemies')
const { bali } = get('bosses/bali')
game.elapsed = .4
const boss = { type: 6, id: 1, state: 'walk', aim: .5, phase: .4, blink: 0, swing: 0,
  x: 0, y: 0, z: 0, tx: 3, tz: 6, fromX: 0, fromZ: 0, cycle: 0, time: 0, hp: 7200, max: 7200 }
function pose(e, visible = true) {
  const calls = []
  const draw = (mesh, ...args) => {
    for (const n of args) if (typeof n === 'number') assert(Number.isFinite(n))
    calls.push([mesh,...args])
  }
  draw.inView = () => visible
  drawActor(draw,e,e.aim)
  return calls
}
function leap(time) {
  const e = {...boss,state:'leap',time}
  bali(e,0,7,e.aim,true)
  return e
}
const warning = calls => calls.filter(([m]) => m === target)
const part = (calls,name) => calls.find(([m]) => m.part === name)
const apex = leap(.45)
assert(pose(boss).some(([m]) => m === champions[3]))
const before = warning(pose(apex))
assert.deepEqual(before, [[target,boss.tx,0,boss.tz,boss.aim,landing,false,0,1]])
assert(await loadNPC(6, async url => {
  const b = readFileSync('public' + url)
  return { ok: true, arrayBuffer: async () => b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength) }
}))
const walk = pose(boss), ready = pose(leap(.9)), air = pose(apex)
const land = pose({ ...boss,state:'recover',time:.83 })
assert.equal(air.filter(([m]) => m.triangles).length,11)
assert(!air.some(([m]) => m === champions[3]))
assert(part(ready,'Body')[2] < part(walk,'Body')[2])
assert(part(land,'Body')[2] < part(walk,'Body')[2])
assert(part(air,'BootR')[2] > part(walk,'BootR')[2] + apex.y)
assert(part(air,'Hair')[7] < part(walk,'Hair')[7])
assert(part(air,'ForeL')[2] > part(walk,'ForeL')[2] + apex.y)
assert.equal(warning(land).length,0)
for (const time of [1.15,1,.9,.73,.45,.23,.04]) {
  const e = leap(time)
  const hidden = pose(e,false)
  assert.deepEqual(warning(pose(e)),before)
  assert.deepEqual(warning(hidden),before)
  assert(!hidden.some(([m]) => m.triangles))
  const [guest] = unpackScene(JSON.parse(JSON.stringify(packScene([e],[],[],[],[])))).enemies
  for (const name of ['BootL','Body','Head','Hair','ForeR']) {
    const hostPart = part(pose(e),name), guestPart = part(pose(guest),name)
    for (const i of [1,2,3,4,7]) assert(Math.abs(hostPart[i]-guestPart[i]) < .006)
  }
}
console.log('Bali wind-up, leap, hair, landing circle, guest animation and fallback OK')
