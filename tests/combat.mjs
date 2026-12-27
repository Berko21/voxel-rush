import { strict as assert } from 'node:assert'
import { createClient } from './client.mjs'
import { guns } from '../game/balance/weapons.js'
import { stats } from '../game/balance/enemies.js'
const { game, get } = await createClient()
const { field } = get('enemies/navigation')
const { tick } = get('engine/loop')
const { collect } = get('player/pickups')
const { updateBullet } = get('weapons/projectiles')
function setup(t, z) {
  game.mode = 'play'
  game.stage = t > 2 ? (t - 2) * 10 : 3
  game.hero = game.p = {
    hp: 100,
    max: 100,
    immune: 0,
    armor: 0,
    x: 0,
    z: 0,
    y: 0,
    yaw: 0,
    speed: 5.7,
    vy: 0,
    kx: 0,
    kz: 0,
    sync: 0,
    vamp: 0,
    damage: 1,
    rate: 1,
    velocity: 1,
    grenades: 2,
  }
  game.elapsed =
    game.points =
    game.kills =
    game.bob =
    game.hit =
    game.info =
    game.kick =
    game.hurt =
    game.shake =
    game.throwWait =
    game.siren =
    game.cool =
    game.reloading =
    game.weaponDelay =
      0
  game.bullets = []
  game.loot = []
  game.particles = []
  game.rings = []
  game.bombs = []
  game.stains = []
  game.slot = 0
  game.ammo = guns.map((g) => [g.mag, 100])
  game.waiting = []
  game.rest = 0
  const e = {
    x: 0,
    z,
    y: 0,
    type: t,
    ...stats(t, game.stage),
    wait: 0,
    time: 0,
    state: 'walk',
    aim: 0,
    swing: 0,
    cycle: 0,
    blink: 0,
    phase: 0,
  }
  game.enemies = [e]
  field(game.p)
  return e
}
const run = (n) => {
  for (let i = 0; i < n; i++) tick(0.01)
}
let e = setup(2, 9)
run(32)
assert.equal(e.state, 'aim')
assert.equal(game.bullets.length, 0)
game.p.x = 2
run(100)
assert.equal(game.p.hp, 100)
e = setup(2, 9)
run(180)
assert(game.p.hp < 100)
e = setup(3, 9)
run(1)
assert.equal(e.state, 'dashWarn')
run(84)
assert.equal(e.state, 'dash')
run(55)
assert.equal(e.state, 'lift')
run(102)
assert(game.bullets.some((b) => b.stone))
const before = game.p.hp
run(60)
assert(game.p.hp < before)
e = setup(4, 3.2)
run(1)
assert.equal(e.state, 'swing')
assert(e.time >= 0.4 && e.time < 0.8)
run(17)
game.keys.add('KeyS')
run(31)
game.keys.clear()
assert.equal(game.p.hp, 100)
e = setup(4, 3.2)
run(55)
assert(game.p.hp < 100)
e = setup(4, 7)
e.water = 0
run(60)
assert.equal(e.state, 'jetWarn')
run(40)
assert(game.bullets.some((b) => b.water))
e = setup(6, 9)
run(60)
assert(e.y > 2)
run(61)
assert(game.p.hp < 100 && game.p.sync === 1 && Math.hypot(game.p.kx, game.p.kz) > 0)
e = setup(6, 9)
run(4)
game.p.x = 4
run(119)
assert.equal(game.p.hp, 100)
assert.equal(game.p.sync, 0)
e = setup(6, 9)
run(4)
game.p.immune = 4
run(119)
assert.equal(game.p.hp, 100)
assert.equal(game.p.sync, 0)
const kit = { x: 0, z: 0, k: 0, home: 0 }
assert(collect(kit, 500))
game.p.hp = 60
assert(!collect(kit, 0.01))
assert.equal(game.p.hp, 82)
const drop = { x: 20, z: 0, k: 1, life: 30 }
assert(collect(drop, 29.5))
assert(!collect(drop, 0.51))
for (let t = 3; t <= 6; t++) {
  e = setup(t, 9)
  game.p.hp = 10000
  game.p.max = 10000
  run(1500)
  assert([game.p.hp, game.p.z, game.p.x, e.x, e.z, e.y].every(Number.isFinite))
}
e = setup(0, 2)
e.x = 2
game.elapsed = 1
e.history = [
  { x: 0, z: 2, y: 0, t: 0.91 },
  { x: 2, z: 2, y: 0, t: 1 },
]
const prior = e.hp
const shot = () => ({ x: 0, y: 1, z: 1.4, age: 0, vx: 0, vy: 0, vz: 50, damage: 10 })
assert.equal(updateBullet(shot(), 0.02), true)
assert.equal(e.hp, prior)
assert.equal(updateBullet({ ...shot(), delay: 0.1 }, 0.02), false)
assert.equal(e.hp, prior - 10)
console.log('Compensated shot and uncompensated miss OK')
console.log(
  'Shooter delay, dodge, charge, throw, sweep, water, jump, knockback, pickups and long combat OK',
)

for (const [type, reach] of [[1,40],[2,34]]) {
  e = setup(type,reach+.2)
  run(1)
  assert.equal(e.state,'walk')
  assert.equal(game.bullets.length,0)
  e = setup(type,reach-.2)
  run(1)
  if (type === 2) {
    assert.equal(e.time,.37)
    run(38)
    assert.ok(e.wait > .79 && e.wait <= 1.26)
  }
  assert.equal(game.bullets.length,1)
}
setup(0,30)
game.keys.add('Space')
game.p.levels = {66:1}
run(170)
assert.ok(game.p.y > 0 && !game.p.airUsed)
game.keys.clear()
run(90)
assert.equal(game.p.y,0)
const { up } = get('player/input')
game.jumpId = 42
run(165)
up({ pointerId:12 })
assert.equal(game.jumpId,42)
assert.ok(game.p.y > 0)
up({ pointerId:42 })
run(90)
assert.equal(game.p.y,0)
console.log('Held jump, release, multi-touch, drone and shooter range OK')

setup(0, 12)
const { swap, weaponTick } = get('weapons/guns')
for (const slot of [0,1]) {
  game.slot = slot
  for (const invalid of [2,3,-1]) {
    swap(invalid)
    assert.equal(game.slot,slot)
  }
  game.ammo[0] = [0,0]
  game.ammo[1] = [0,0]
  game.p.reserve = 4.99
  game.reloading = 0
  weaponTick(.02)
  assert.equal(game.slot,slot)
  assert.equal(game.ammo[slot][1],guns[slot].mag)
  assert(game.reloading > 0)
}
console.log('Living players use rifles only, including emergency reload OK')
