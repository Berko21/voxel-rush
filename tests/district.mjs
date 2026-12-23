import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { createClient } from './client.mjs'

const { get } = await createClient()
const { chunks, houses, obstacles, blocked, clear, city } = get('maps/city')
const { loadDistrict } = get('assets/district')
const { setQuality } = get('engine/quality')
const layout = JSON.stringify([houses, obstacles])
assert.deepEqual([chunks.length, houses.length, obstacles.length], [36, 30, 456])
const scene = (lot, distance) => {
  const calls = []
  city((mesh, x, _, z) => {
    if (x === lot.x && z === lot.z) calls.push(mesh)
  }, { x: lot.x, z: lot.z - distance, yaw: 0, pitch: 0 })
  return calls
}
const district = chunks.filter(c => !c.park && c.id !== 21)
assert.equal(new Set(district.map(c => c.kind)).size, 9)
assert.equal(new Set(district.map(c => c.sign)).size, 29)
assert.equal(await loadDistrict(async () => ({ ok: false })), false)
for (const c of district) assert(scene(c, 15).includes(c.fallback))
assert(await loadDistrict(async url => {
  const b = readFileSync('public' + url)
  return { ok: true, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }
}))
const shared = new Map()
for (const c of chunks) {
  const { x, z, d, park } = c
  const near = scene(c, 15), far = scene(c, 49)
  assert(near.includes(c.mesh) && far.includes(c.mesh))
  assert.equal(scene(c, 80).length, 0)
  assert(c.street.length && c.street.every(Number.isFinite))
  assert(near.includes(c.street) && !far.includes(c.street))
  for (const s of [-1, 1]) {
    assert(clear(x, z, x + s * 9, z, 1.9) && clear(x, z, x, z + s * 9, 1.9))
    if (!park) assert(blocked(x + 7 * s, z + 4) && blocked(x + 4, z + s * d))
  }
  if (park || c.id === 21) continue
  assert(!near.includes(c.fallback))
  const layers = near.filter(m=>m.triangles)
  assert.equal(layers.length, 2)
  assert(far.includes(layers[0]) && !far.includes(layers[1]))
  if (shared.has(c.kind)) assert.equal(shared.get(c.kind), layers[0])
  shared.set(c.kind, layers[0])
  const vertices = layers[0].triangles
  assert(vertices.length / 18 < 3100)
  for (const { triangles: t } of layers) {
    assert(t.length && t.every(Number.isFinite))
    for (let i = 0; i < t.length; i += 6) {
      if (t[i + 1] >= 4.79 || t[i + 1] < 0.06) continue
      assert(Math.abs(t[i]) >= 2.349 && Math.abs(t[i + 2]) >= 2.349, c.kind + ' entrance')
      assert(Math.abs(t[i + 2]) <= d + 0.6 && Math.abs(t[i]) <= 7.6, c.kind + ' footprint')
    }
  }
  for (const s of [-1, 1]) for (const axis of [0, 2]) {
    const at = axis === 0 ? 7 : d
    let wall = false
    for (let i = 0; i < vertices.length; i += 6)
      if (Math.abs(vertices[i + axis] - s * (at + 0.275)) < 0.001 && vertices[i + 1] < 0.06) wall = true
    assert(wall, c.kind + ' wall')
  }
}
setQuality('low')
for (const c of district) assert.equal(scene(c, 32).filter(m=>m.triangles).length, 1)
assert.equal(layout, JSON.stringify([houses, obstacles]))
console.log('36 lots, shared meshes, details, 120 doorways, collision walls and fallback OK')
