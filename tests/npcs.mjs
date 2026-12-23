import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { createClient } from './client.mjs'

const { get, game } = await createClient()
const { loadNPC } = get('assets/npcs')
const { drawActor } = get('engine/scene')
const { bots, line, telegraph } = get('assets/models')
function actor(type, state = 'walk', swing = 0, visible = true) {
  const calls = []
  const e = { type, x: 0, y: type === 1 ? 3.14 : 0, z: 5, state, swing, phase: 0,
    aim: Math.PI, tx: 0, tz: -4, blink: 0 }
  const draw = (mesh, ...args) => {
    assert(mesh && (mesh.length || mesh.triangles.length))
    for (const v of args) if (typeof v === 'number') assert(Number.isFinite(v))
    calls.push([mesh, ...args])
  }
  draw.inView = () => visible
  drawActor(draw, e, 0)
  return calls
}
game.elapsed = 0
for (const type of [0, 1, 2]) assert(actor(type).some(([mesh]) => mesh === bots[type]))
const warning = (calls) => calls.filter(([mesh]) => mesh === line || mesh === telegraph)
const before = warning(actor(2, 'aim'))
assert.equal(before.length, 2)
const fetchLocal = async (url) => {
  const buf = readFileSync('public' + url)
  return { ok: true, arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length) }
}
assert.equal(await loadNPC(2, async () => ({ ok: false })), false)
assert(actor(2).some(([mesh]) => mesh === bots[2]))
for (const type of [0, 1, 2]) {
  assert(await loadNPC(type, fetchLocal))
  const parts = actor(type).slice(1)
  const count = parts.reduce((n, [m]) => n + m.triangles.length / 18, 0)
  assert(count > 300 && count < 5500)
  for (const [mesh] of parts) assert(mesh.triangles.every(Number.isFinite))
  game.elapsed = .153
  const step = actor(type).slice(1)
  assert(parts.every(([m], i) => m === step[i][0]))
  assert(parts.some((call, i) => call.slice(1).some((v, j) => v !== step[i][j+1])))
  game.elapsed = 0
  console.log(['Runner', 'Drone', 'Shooter'][type], parts.length, 'parts,', count, 'triangles')
}
assert.deepEqual(warning(actor(2, 'aim')), before)
const offscreen = actor(2, 'aim', 0, false)
assert.deepEqual(warning(offscreen), before)
assert(!offscreen.some(([mesh]) => mesh.triangles))
assert.notDeepEqual(actor(0), actor(0, 'walk', .12))
assert.notDeepEqual(actor(2), actor(2, 'walk', .08))
console.log('Fallback, motion, shared geometry and shooter warning OK')
