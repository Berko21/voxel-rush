import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { createClient } from './client.mjs'

const { get } = await createClient()
const { city, houses, obstacles, chunks, clear, blocked } = get('maps/city')
const { x, z } = houses.find(h => h.id === 21)
assert.deepEqual([x, z, houses.length, obstacles.length], [14, 14, 30, 456])
const layout = JSON.stringify([houses, obstacles])
function scene(distance) {
  const calls = []
  city((mesh, a, _, b) => {
    if (a === x && b === z) calls.push(mesh)
    else assert(!mesh.triangles)
  }, { x, z: z - distance, yaw: 0, pitch: 0 })
  return calls
}
const fallback = scene(18)
assert.equal(fallback.length, 3)
assert.equal(fallback[0], chunks[21].mesh)
const { loadBlock21 } = get('assets/block21')
assert.equal(await loadBlock21(async () => ({ok:false})), false)
assert.deepEqual(scene(18), fallback)
assert(await loadBlock21(async url => {
  const b = readFileSync('public' + url)
  return { ok:true, arrayBuffer:async () => b.buffer.slice(b.byteOffset, b.byteOffset+b.byteLength) }
}))
const near = scene(18), far = scene(50)
assert.equal(near[0], fallback[0])
assert(!near.includes(fallback[2]))
assert.equal(near.length, 4)
assert.equal(far.length, 2)
assert.equal(far[1], near[2])
assert.equal(scene(80).length, 0)
let total = 0
for (const {triangles: t} of near.slice(2)) {
  assert(t.length && t.every(Number.isFinite))
  total += t.length/18
  for (let i = 0; i < t.length; i += 6) {
    if (t[i+1] < 4.79 && t[i+1] > .06) {
      assert(Math.abs(t[i]) >= 2.349 && Math.abs(t[i+2]) >= 2.349, 'clear passage below lintel')
    }
  }
}
assert(total < 12000)
assert.equal(JSON.stringify([houses, obstacles]), layout)
for (const s of [-1,1]) {
  assert(clear(x,z,x+s*9,z,1.9) && clear(x,z,x,z+s*8,1.9))
  assert(blocked(x+7*s,z+4) && blocked(x+4,z+6*s))
}
console.log('Block 21 fallback, distance detail, four entrances and original collisions OK', total, 'triangles')
