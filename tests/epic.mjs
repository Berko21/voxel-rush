import assert from 'node:assert/strict'
import { createClient } from './client.mjs'

const { get, game } = await createClient()
const { catalog, level } = get('balance/perks')
assert.equal(catalog.filter(q => q.tier === 2).length, 20, 'Epic selection')
const { active, combos } = get('balance/builds')
const { armShot, bulletEffects, elementalHit, pulse, targets, tickFields } = get('upgrades/epic')
const { inflict, statusTick } = get('upgrades/elements')
const { healPlayer } = get('upgrades/healing')
const { clearVisuals, supportTick, visuals, readVisuals } = get('upgrades/support')
const { passiveHit, harm, strike } = get('engine/damage')
const { afterWave } = get('upgrades/effects')
const { grenadeTick } = get('weapons/grenades')
const { fire, weaponTick } = get('weapons/guns')
const { guns } = get('balance/weapons')
const { drawSupport } = get('assets/support')
const player = (...keys) => ({
  x: 0, y: 0, z: 0, pitch: 0, yaw: 0, armor: 0, hp: 90, max: 100, damage: 1, vamp: 0,
  immune: 0, rate: 1, velocity: 1,
  levels: Object.fromEntries(keys.map(key => [catalog.find(c => c.key === key).id, 1])),
})
function enemy(x, z, hp = 100, type = 0) {
  const e = { x, y: 0, z, type, hp, max: hp, state: 'walk', id: 1 + game.enemies.length }
  game.enemies.push(e)
  return e
}
function setup(p, guest = null) {
  clearVisuals()
  Object.assign(game, { hero: p, p, friend: guest, mode: 'play', stage: 4, elapsed: 2, rest: 0,
    room: guest && { hits: 0, peer: { touch: false } }, slot: 0, ammo: guns.map(g => [g.mag, 100]),
    bullets: [], particles: [], stains: [], enemies: [], kills: 0, points: 0, loot: [],
    bossKills: 0, reloading: 0, kick: 0, throwWait: 0, weaponDelay: 0, cool: 0 })
}
assert.equal(combos.length, 27)
const elements = player('fire', 'ice', 'toxin', 'shock')
setup(elements)
assert.ok(active(elements, 'lord'))
for (let i = 1; i <= 10; i++) assert.equal(armShot(elements, 0, false).elements, i === 10)
const target = enemy(0, 2, 1000)
const nearby = enemy(1, 2, 1000)
const bystander = enemy(2, 2, 1000)
const outside = enemy(0, 6, 1000)
const flags = inflict(target, elements, 100, false, () => .99, true)
elementalHit(target, 100, false, flags)
assert.equal(target.hp, 890) // Thermal shock plus doubled electric damage.
assert.equal(nearby.hp, 900)
assert.equal(bystander.hp, 900)
assert.equal(outside.hp, 1000)
assert.equal(target.neuro, 2)
statusTick(target, 1, passiveHit)
assert.equal(target.hp, 850)
passiveHit(target, 900, false)
assert.equal(game.zones.length, 1)
tickFields(.5)
assert.equal(nearby.hp, 880)
for (let i = 0; i < 5; i++) tickFields(.5)
assert.equal(game.zones.length, 0)
assert.equal(nearby.hp, 780)

const ally = player('ice', 'vamp')
ally.vamp = 1
setup(player('fire'), ally)
const victim = enemy(0, 2, 55)
inflict(victim, game.hero, 100, false, () => 0)
const mixed = inflict(victim, ally, 100, true, () => 0)
elementalHit(victim, 100, true, mixed)
assert.equal(game.kills, 1)
assert.equal(ally.hp, 91)
assert.equal(game.hero.hp, 90)
passiveHit(victim, 999, true)
assert.equal(game.kills, 1)

const pilot = player('drone', 'turret', 'ice', 'vamp')
pilot.vamp = 1
setup(player(), pilot)
enemy(0, 3, 10)
const slow = enemy(0, 4, 400)
supportTick(.02)
assert.equal(game.helpers.length, 2)
assert.equal(pilot.hp, 91)
assert.equal(game.hero.hp, 90)
assert.equal(slow.hp, 377)
assert.ok(pilot.droneUnit.wait < .8)
pilot.x = 2
supportTick(.7)
assert.equal(slow.frozen, 2)
assert.equal(pilot.turretUnit.x, 0)
const frame = JSON.parse(JSON.stringify(visuals()))
assert.ok(frame.trails.length && !JSON.stringify(frame).includes('wait'))
clearVisuals()
readVisuals(frame)
const meshes = []
drawSupport(m => meshes.push(m))
assert.ok(meshes.length >= 4 && meshes.every(m => m.length % 24 === 0 && m.every(Number.isFinite)))
supportTick(12)
assert.equal(game.helpers.length, 1)
assert.equal(pilot.turretUnit, null)
readVisuals({})
assert.equal(game.helpers.length, 0)

const p = player('bounce', 'pierce', 'blast', 'fire', 'chainBolt')
setup(p)
const first = enemy(0, 2, 500), second = enemy(0, 3, 500)
const b = { damage: 100, pierce: 1, explosive: true }
bulletEffects(first, p, b, 100)
assert.equal(first.hp, 420)
assert.equal(second.hp, 320)
assert.equal(game.zones.length, 1)
bulletEffects(second, p, b, 100)
assert.equal(first.hp, 420)
assert.equal(game.zones.length, 1)
assert.deepEqual([...targets(first, 3, [first])], [second])
const shooter = player('blast', 'seek', 'overload', 'last', 'headhunter')
setup(shooter)
for (let i = 1; i <= 8; i++) {
  const shot = armShot(shooter, 0, i === 8)
  assert.equal(shot.explosive, i === 5)
  assert.equal(shot.seek, i === 8)
  assert.equal(shot.jackpot, i === 8)
}
game.ammo[0][0] = 0
game.reloading = .01
weaponTick(.02)
for (let i = 0; i < 4; i++) {
  fire()
  assert.equal(game.bullets[i].damage, guns[0].damage * (i < 3 ? 2 : 1))
}
game.ammo[0][0] = 1
strike(enemy(0, 3, 5), 20, 0, 1, 3, true, false, { slot: 0 })
assert.equal(game.ammo[0][0], 10)

const tank = player('reactive', 'overflow', 'shield', 'mirror', 'survivor')
setup(tank)
healPlayer(tank, 30)
assert.equal(tank.armor, 10)
const gunner = enemy(0, 2)
harm(25, tank, gunner.id, true)
assert.equal(gunner.hp, 75)
assert.equal(tank.armor, 10)
harm(20, tank)
assert.ok(gunner.z > 2)
tank.immune = 0
harm(1000, tank)
assert.equal(tank.hp, 1)
afterWave(tank)
weaponTick(1)
harm(1000, tank)
assert.equal(tank.hp, 0)
const mage = player('aura', 'chainBolt', 'gravity', 'grind')
setup(mage)
const close = enemy(0, 2), far = enemy(0, 5)
pulse(mage, 1, false)
assert.equal(close.hp, 70)
assert.equal(far.hp, 70)
const boss = enemy(0, 4, 500, 3)
grenadeTick({ x: 0, y: .25, z: 0, vx: 0, vy: 0, vz: 0, life: .5, gravity: 1, singularity: true }, .02)
assert.ok(close.z < 2)
assert.equal(boss.z, 4)
passiveHit(close, 80, false)
assert.equal(game.detonations.length, 1)
tickFields(.02)
assert.equal(game.detonations.length, 0)
assert.equal(level(mage, 'grind'), 1)
console.log('Epic shots, helpers, duo ownership, status pairs, armor, grenade and bounded effects OK')
