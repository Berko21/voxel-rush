import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { createClient } from './client.mjs'

const { game, get } = await createClient()
const { drawActor } = get('engine/scene')
const { loadNPC } = get('assets/npcs')
const { champions, stripe, rock, target } = get('assets/models')
game.elapsed = .7
function pose(state, time, swing = 0) {
  const calls = []
  const e = { type: 3, x: 1, y: 0, z: 3, state, time, swing, phase: .3, aim: .75, blink: 0, tx: 7, tz: 8 }
  drawActor((mesh, ...args) => {
    for (const n of args) if (typeof n === 'number') assert(Number.isFinite(n))
    calls.push([mesh, ...args])
  }, e, e.aim)
  return calls
}
const warning = calls => calls.filter(([m]) => [stripe, rock, target].includes(m))
const dash = warning(pose('dashWarn', .6))
const times = [1.35, 1.1, .9, .72, .45, .05]
const before = times.map(t => warning(pose('lift', t)))
assert(pose('walk', 0).some(([m]) => m === champions[0]))
assert(await loadNPC(3, async url => {
  const b = readFileSync('public' + url)
  return { ok: true, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }
}))
assert.deepEqual(dash, warning(pose('dashWarn', .6)))
assert.equal(dash.length, 1)
for (const [i, t] of times.entries()) {
  const calls = pose('lift', t)
  assert.deepEqual(warning(calls), before[i])
  const [,x,y,z] = calls.find(([m]) => m === rock)
  const fists = calls.filter(([m]) => m.part === 'FistL' || m.part === 'FistR')
  assert.equal(fists.length, 2)
  for (const [,a,b,c] of fists) {
    const distance = Math.hypot(a-x,b-y,c-z)
    assert(distance > .78 && distance < 1.25)
  }
}
for (const state of ['walk','dashWarn','dash','swing','recover']) {
  const parts = pose(state,.25,.12).filter(([m]) => m.triangles)
  assert.equal(parts.length, 10)
  assert(parts.every(([m]) => m.triangles.every(Number.isFinite)))
}
console.log('Ernarius poses, both fists, dash stripe, boulder and target OK')
