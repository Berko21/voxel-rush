import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { createClient } from './client.mjs'

const { game, get } = await createClient()
const { drawActor } = get('engine/scene')
const { loadNPC } = get('assets/npcs')
const { line, telegraph, sector, champions, pipe } = get('assets/models')
const { sweep } = get('balance/enemies')
game.elapsed = .25
function pose(state, time = 0, swing = 0, visible = true) {
  const calls = []
  const draw = (mesh, ...args) => {
    for (const x of args) if (typeof x === 'number') assert(Number.isFinite(x))
    calls.push([mesh, ...args])
  }
  draw.inView = () => visible
  drawActor(draw, { type: 4, state, time, x: 0, y: 0, z: 0, aim: 0, phase: .4,
    ...(state.startsWith('jet') ? { tx: 0, ty: 1, tz: 9 } : {}), blink: 0, swing }, 0)
  return calls
}
const warnings = calls => calls.filter(([m]) => [sector,line,telegraph].includes(m))
const weapon = calls => calls.find(([m]) => m.part === 'Pipe')
const states = ['swing', 'jetWarn', 'jet']
const before = states.map(state => warnings(pose(state)))
assert(pose('walk').some(([m]) => m === champions[1]))
assert(pose('swing').some(([m]) => m === pipe))
assert.equal(before[0][0][5], sweep)
assert(await loadNPC(4, async url => {
  const b = readFileSync('public' + url)
  return {ok:true, arrayBuffer:async () => b.buffer.slice(b.byteOffset,b.byteOffset+b.length)}
}))
for (const [i,state] of states.entries()) {
  assert.deepEqual(warnings(pose(state)),before[i])
  const hidden = pose(state,0,0,false)
  assert.deepEqual(warnings(hidden),before[i])
  assert(!hidden.some(([m]) => m.triangles))
}
const walk = pose('walk')
assert(walk.filter(([m]) => m.triangles).length >= 8)
assert(!walk.some(([m]) => m === pipe || m === champions[1]))
assert(weapon(pose('swing',.3))[4] > weapon(walk)[4])
assert(weapon(pose('recover',.2,.12))[4] < 0)
const [,x,y,z,yaw,, ,tilt] = weapon(pose('jet',.31))
assert(Math.abs(x) < .001 && Math.abs(yaw) < .001)
assert(Math.abs(y - (1.58 + z * Math.tan(tilt))) < .001)
assert(Math.abs(Math.tan(tilt) - (1-1.58)/9) < .001)
const { packScene, unpackScene } = get('multiplayer/link')
for (const ty of [1, 1.83]) {
  const enemy = { type: 4, x: 0, y: 0, z: 0, aim: 0, blink: 0, phase: 0, swing: 0,
    state: 'jet', time: .49, tx: 0, ty, tz: 7, hp: 4725, max: 4725 }
  const packet = packScene([enemy], [], [], [], [])
  assert.equal(packet.units[0].length, ty === 1 ? 16 : 17)
  const [remote] = unpackScene(JSON.parse(JSON.stringify(packet))).enemies
  const pipePose = actor => {
    const calls = []
    drawActor((...args) => calls.push(args),actor,0)
    return weapon(calls).slice(1)
  }
  assert.deepEqual(pipePose(remote), pipePose(enemy))
}
console.log('Kirillitsa model, fallback, pipe swing, water alignment and warnings OK')
