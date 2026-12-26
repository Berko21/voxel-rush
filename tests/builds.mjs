import assert from 'node:assert/strict'
import { createClient } from './client.mjs'

const { get, game } = await createClient()
const { catalog, level, makeCard } = get('balance/perks')
const { grant, onKill, afterWave, combatTick } = get('upgrades/effects')
const { rollDeal } = get('upgrades/deal')
const fresh = () => ({ levels: {}, hp: 80, max: 100, armor: 0, damage: 1, speed: 5.7, vamp: 0, immune: 0,
  x: 0, y: 0, z: 0, grenades: 1, vy: 0, kx: 0, kz: 0, yaw: 0, pitch: 0 })
const info = key => catalog.find(c => c.key === key)
const card = (p, key) => makeCard(p, info(key), info(key).tier)
function add(p, key, times = 1) {
  for (let i = 0; i < times; i++) grant(p, card(p, key))
}
const full = fresh()
for (const key of ['twins', 'heart', 'justice']) add(full, key)
assert.ok(rollDeal(full, 20, () => .99).some(c => c.tier === 3),
  'A full category should offer a replacement')
const { active, changes, replacements, slots } = get('balance/builds')
const { inflict, statusTick, statusFlags } = get('upgrades/elements')
const { teamWave, teamHit } = get('upgrades/team')
const { harm, passiveHit, strike } = get('engine/damage')
const { updateBullet } = get('weapons/projectiles')
const { guns } = get('balance/weapons')
const { collect } = get('player/pickups')
const { jump } = get('player/input')
const { packScene, unpackScene } = get('multiplayer/link')
assert.deepEqual([0, 1, 2, 3, 4, 5].map(t => catalog.filter(q => q.tier === t).length), [20, 20, 20, 20, 12, 11])
for (const [wave, rare, epic, legend] of [
  [9,6,4,3], [10,7,5,3], [19,7,5,3], [20,7,6,4], [29,7,6,4], [30,7,6,5], [40,7,6,5], [80,7,6,5],
]) {
  const { limit, free } = slots(fresh(),wave)
  assert.deepEqual([...limit].slice(1), [rare,epic,legend,1,3])
  assert.equal(free,wave >= 40)
}
grant(full, card(full, 'army'), 20)
const blood = card(full, 'blood')
assert.throws(() => grant(full, blood, 20), /replacement/)
assert.throws(() => grant(full, blood, 20, info('vamp').id), /replacement/)
assert.equal(full.max, 175)
grant(full, blood, 20, info('heart').id)
assert.equal(full.max, 100)
assert.equal(full.hp, 100)
assert.equal(level(full, 'heart'), 0)
assert.equal(card(full, 'heart'), null)
assert.equal(replacements(full, card(full, 'orbit'), 30).length, 0)
grant(full, card(full, 'orbit'), 30)
assert.equal(slots(full, 40).free, true)
grant(full, card(full, 'devour'), 40)
assert.equal(slots(full, 40).free, false)
assert.equal(slots(full, 40).limit[3], 6)
for (const key of ['vamp', 'last', 'rush', 'fire', 'ice', 'toxin', 'air']) grant(full, card(full, key), 40)
grant(full, card(full, 'shock'), 40, info('orbit').id)
assert.equal(slots(full, 40).limit[1], 8)
assert.equal(slots(full, 40).limit[3], 5)
assert.equal(full.max, 100)
const p = fresh()
for (const key of ['vamp', 'last', 'rush', 'fire', 'ice', 'toxin', 'rage']) add(p, key)
assert.equal(active(p, 'demon'), true)
assert.equal(replacements(p, card(p, 'ice'), 8).length, 0)
p.hp = 10
onKill(p)
assert.equal(p.hp, 13)
assert.match(changes(p, card(p, 'air'), 6)[0], /Пропадёт «Демон»/)
grant(p, card(p, 'air'), 8, 6)
assert.equal(active(p, 'demon'), false)
assert.equal(p.vamp, 0)
assert.equal(replacements(p, card(p, 'shock'), 10).length, 0)
grant(p, card(p, 'shock'), 10)
const e = { type: 0, id: 1, state: 'walk', x: 0, y: 0, z: 1, hp: 500, max: 500 }
for (let i = 0; i < 5; i++) inflict(e, p, 100, true, () => 0)
assert.equal(statusFlags(e), 15)
assert.equal(statusFlags({ charged: 1, stunned: 0 }), 4)
assert.equal(e.doses.length, 3)
assert.equal(unpackScene(packScene([e], [], [], [], [])).enemies[0].status, 15)
const boss = { ...e, type: 4, stunned: 0, burn: null, doses: null }
inflict(boss, p, 100, false, () => 0)
assert.equal(statusTick(boss, .1, passiveHit), .085)
boss.state = 'swing'
assert.equal(statusTick(boss, .1, passiveHit), .1)
let total = 0
for (let i = 0; i < 250; i++) {
  const dt = statusTick(e, .02, (_, n, guest) => {
    assert.ok(guest)
    total += n
  })
  if (i === 0) assert.equal(dt, 0)
  if (i === 55) assert.ok(Math.abs(dt - .014) < 1e-6)
}
assert.equal(total, 270) // Both poison ticks during the initial freeze are doubled.
assert.equal(statusFlags(e), 0)
const player = fresh()
Object.assign(game, { hero: player, p: player, stage: 1, enemies: [e], particles: [], stains: [], loot: [],
  ammo: guns.map(g => [g.mag, 100]), kills: 0, points: 0, elapsed: 1, mode: 'play', slot: 0, bullets: [] })
add(player, 'air')
player.y = .8
jump()
assert.ok(player.vy > 0)
player.vy = -2
jump()
assert.equal(player.vy, -2)
player.y = 0
const second = { ...e, id: 2, z: 2 }
game.enemies.push(second)
assert.equal(updateBullet({ x: 0, y: .5, z: 0, vx: 0, vy: 0, vz: 50, age: 0, pierce: 1, damage: 10 }, .06), false)
assert.equal(e.hp, 490)
assert.equal(second.hp, 490)
add(player, 'thorns')
harm(20, player, 2)
assert.equal(second.hp, 484)
assert.equal(e.hp, 490)
for (const key of ['power', 'head', 'skin', 'health', 'boss', 'medic', 'heal']) add(player, key, 3)
assert.equal(player.max, 174)
afterWave(player)
combatTick(player, 3, true)
assert.equal(player.hp, 144)
game.ammo[0][0] = 10
strike(e, 500, 0, 1, 1, true, false, { slot: 0 })
assert.equal(game.ammo[0][0], 11)
game.enemies = [boss]
boss.hp = 500
strike(boss, 100, 0, 1, 1)
assert.ok(Math.abs(boss.hp - 351.2) < 1e-6)
const ally = game.friend = fresh()
add(player, 'supplies')
add(ally, 'supplies')
add(ally, 'engineer')
teamWave(player, 6)
assert.equal(player.grenades, 2)
assert.equal(player.armor, 10)
add(player, 'medicTeam')
player.hp = 50
collect({ x: 0, z: 0, k: 0, life: 10 }, 0)
assert.equal(ally.hp, 96)
add(player, 'mark')
add(ally, 'cross')
assert.equal(teamHit(player, e, true), 1)
assert.equal(teamHit(ally, e, false), 1.625)
game.elapsed += 2
assert.equal(teamHit(ally, e, false), 1.3)
game.elapsed += 4
assert.equal(teamHit(ally, e, false), 1)
console.log('Slot swaps, Bali bonus, elemental status, penetration, reflection, combos and team effects OK')

const db = new Map([['rush.combo.storm', 'true']])
const localStorage = { getItem: k => db.get(k) ?? null, setItem: (k, v) => db.set(k, v) }
const client = await createClient({ localStorage })
const { observe, count, discovery } = client.get('upgrades/collection')
const { combos } = client.get('balance/builds')
const node = id => client.document.getElementById(id)
node('collection').onclick()
node('tab3').onclick()
assert.equal(count('storm'), 1)
assert.match(node('recipes').innerHTML, /Ураган/)
const secrets = combos.filter(c => c.secret)
assert.equal(secrets.length, 6)
for (const c of secrets) {
  if (c.key !== 'storm') {
    assert.ok(!node('recipes').innerHTML.includes(c.name))
    assert.ok(!node('recipes').innerHTML.includes(c.text))
  }
  const p = fresh()
  const before = count(c.key)
  const [a, b] = c.keys.map(k => info(k).id)
  p.levels[a] = 1
  observe(p)
  p.levels[b] = 1
  observe({ ...p, practice: true })
  assert.equal(count(c.key), before)
  observe(p)
  observe(p)
  assert.equal(count(c.key), before + 1)
  assert.equal(discovery(p, 1)?.key, before ? undefined : c.key)
  assert.equal(discovery(p, 5), undefined)
  delete p.levels[a]
  observe(p)
  p.levels[a] = 1
  observe(p)
  assert.equal(count(c.key), before + 2)
  assert.equal(discovery(p, 6), undefined)
}
const all = { levels: Object.fromEntries(catalog.map(q => [q.id, 3])) }
observe(all)
assert.equal(discovery(all, 0).key, combos[0].key)
assert.equal(discovery(all, 3).key, combos[1].key)
const next = await createClient({ localStorage })
next.document.getElementById('collection').onclick()
assert.match(next.document.getElementById('modal').innerHTML, /33 из 33.*100%/)
assert.equal(next.get('upgrades/collection').count('storm'), 4)
console.log('Collection, six secrets, replacement, practice, legacy flags and reload OK')
