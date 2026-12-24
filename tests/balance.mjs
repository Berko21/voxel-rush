import { strict as assert } from 'node:assert'
import { plan, stats } from '../game/balance/enemies.js'
import { rarity } from '../game/balance/rarity.js'
import { supply } from '../game/maps/supply.js'
import { houses, blocked } from '../game/maps/city.js'
import * as meshes from '../game/assets/models.js'
for (const v of Object.values(meshes).flat(2))
  if (v instanceof Float32Array) assert(v.length % 24 === 0 && v.every(Number.isFinite))
for (const [wave, hp] of [
  [10, 3600],
  [20, 4725],
  [30, 6150],
  [40, 7200],
]) {
  assert.deepEqual(plan(wave), [wave / 10 + 2])
  assert.equal(stats(plan(wave)[0], wave).hp, hp)
}
for (const [wave, bosses] of [
  [50, [4]],
  [60, [5, 3]],
  [70, [3, 4]],
  [80, [4, 5, 3]],
])
  assert.deepEqual(
    plan(wave).filter((t) => t >= 3),
    bosses,
  )
assert(stats(4, 20).speed > 5.21)
for (const w of [1, 2, 5, 8, 10, 15, 20, 25, 30, 40, 55]) {
  const count = [0, 0, 0, 0]
  for (let i = 0; i < 1000; i++) count[rarity(w, i / 1000)]++
  assert.deepEqual(
    count,
    w % 10 === 0 ? [0, 370, 450, 180] : w % 5 === 0 ? [250, 450, 240, 60] : w % 2 ? [650, 250, 90, 10] : [850, 150, 0, 0],
  )
}
let loot = []
supply(loot, houses, 1)
assert.equal(new Set(loot.map((o) => o.home)).size, 4)
loot.pop()
supply(loot, houses, 2)
supply(loot, houses, 3)
assert.equal(loot.length, 3)
supply(loot, houses, 4)
assert.equal(loot.length, 4)
for (let w = 5; w < 100; w++) {
  if (w % 2 === 1) loot.pop()
  supply(loot, houses, w)
  assert(loot.length <= 4)
  for (const o of loot) {
    const h = houses.find((h) => o.home === h.id)
    assert(h && !blocked(o.x, o.z, 0.5) && Math.abs(o.x - h.x) < h.w && Math.abs(o.z - h.z) < h.d)
  }
}
console.log('Models, boss schedule, HP, reward odds and medkit distribution OK')

const { bakeStreet, lampX, lampZ, tileSize } = await import('../game/engine/lighting.js')
const light = bakeStreet()
assert.equal(light.length, tileSize * tileSize * 4)
const sample = (x, z) => {
  const cell = (n) => Math.floor(((n + 14) * tileSize) / 28)
  const i = (cell(z) * tileSize + cell(x)) * 4
  return light.slice(i, i + 4)
}
const lit = sample(lampX, lampZ)
assert(lit[0] > lit[2] && lit[0] > sample(0, 0)[0])
assert(sample(-8.53, 8.51)[3] < sample(0, 0)[3])
assert(sample(13, 0)[2] > sample(13, 0)[0])
console.log('Warm lamps, cool asphalt and contact shadows OK')
