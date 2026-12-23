import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { createClient } from './client.mjs'

const { game, get } = await createClient()
const { drawActor } = get('engine/scene')
const { loadNPC } = get('assets/npcs')
const { safeZone, champions } = get('assets/models')
const { shockHit, chinazavr } = get('bosses/chinazavr')
const { packScene, unpackScene } = get('multiplayer/link')
const boss = { type: 5, id: 2, x: 1, y: 0, z: 4, aim: .5, blink: 0, swing: 0,
  phase: .3, time: 0, cycle: 0, state: 'walk', hp: 6150, max: 6150, power: 39 }
game.elapsed = .3
function pose(e, visible = true) {
  const calls = []
  const draw = (mesh, ...args) => {
    for (const value of args) if (typeof value === 'number') assert(Number.isFinite(value))
    calls.push([mesh, ...args])
  }
  draw.inView = () => visible
  drawActor(draw, e, e.aim)
  return calls
}
const warning = calls => calls.filter(([mesh]) => mesh === safeZone)
const part = (calls, name) => calls.find(([mesh]) => mesh.part === name)
const jump = { ...boss, state: 'jump', cycle: 2, y: 1.36, time: .47 }
const before = warning(pose(jump))
assert.deepEqual(before, [[safeZone, boss.x, 0, boss.z, boss.aim]])
assert(pose(boss).some(([mesh]) => mesh === champions[2]))
assert(await loadNPC(5, async url => {
  const bytes = readFileSync('public'+url)
  return {ok: true, arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)}
}))
const walk = pose(boss)
const air = pose(jump)
assert.equal(air.filter(([m]) => m.triangles).length, 10)
assert(!air.some(([m]) => m === champions[2]))
assert.deepEqual(warning(air), before)
assert.deepEqual(warning(pose(jump, false)), before)
assert(!pose(jump, false).some(([m]) => m.triangles))
assert(part(air,'BootL')[2] > part(walk,'BootL')[2] + 1.36)
assert(part(air,'GloveR')[2] > part(walk,'GloveR')[2] + 1.36)
const [guest] = unpackScene(JSON.parse(JSON.stringify(packScene([jump],[],[],[],[])))).enemies
assert.deepEqual(pose(guest), air)
for (const cycle of [0,1,2]) {
  game.rings = []
  const e = { ...jump, cycle, time: 0, y: 0 }
  assert.equal(warning(pose(e)).length, cycle === 2 ? 1 : 0)
  chinazavr(e, .01, 5, e.aim, true)
  assert.equal(e.state, 'recover')
  assert(part(pose(e),'Body')[2] < part(walk,'Body')[2])
  const [ring] = game.rings
  assert.equal(ring.high, cycle === 2)
  assert.equal(ring.angle, jump.aim)
  ring.radius = 5
  const hit = (a, y) => shockHit(ring, {
    x: e.x+5*Math.sin(e.aim+a), y, z: e.z+5*Math.cos(e.aim+a),
  })
  if (ring.high) {
    assert(!hit(.54,0))
    assert(hit(.56,1))
  } else {
    assert(hit(0,0))
    assert(!hit(0,.5))
  }
}
console.log('Chinazavr jump, landing, wave collision, safe sector, guest pose and fallback OK')
