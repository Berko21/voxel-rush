import assert from 'node:assert/strict'
import { createClient } from './client.mjs'
const { game, get } = await createClient()
const { catalog, makeCard, magazine } = get('balance/perks')
const { grant, onKill, onHit, combatTick } = get('upgrades/effects')
const { rollDeal, rollTeam } = get('upgrades/deal')
function player(...keys) {
  const p = { x: 0, y: 0, z: 0, hp: 100, max: 100, armor: 0, yaw: 0, pitch: 0, immune: 0, levels: {} }
  for (const key of keys) {
    const q = catalog.find(c => c.key === key)
    assert.ok(q, key)
    grant(p, makeCard(p, q, q.tier), 40)
  }
  return p
}
const wide = player('fourth')
assert.equal(rollDeal(wide, 1).length, 4)
assert.equal(rollTeam(wide).length, 4)
const { guns } = get('balance/weapons')
const { worldTick } = get('upgrades/legendary')
const { active, changes } = get('balance/builds')
const { supportTick, readVisuals, visuals, clearVisuals } = get('upgrades/support')
const { fire } = get('weapons/guns')
const { updateBullet } = get('weapons/projectiles')
const { jump } = get('player/input')
const { healPlayer } = get('upgrades/healing')
const { inventory } = get('upgrades/panel')
const gambler = player('gambler')
for (let w = 1; w <= 6; w++) {
  const cards = rollDeal(gambler, w)
  assert.equal(cards.length, 3)
  assert.ok(cards.every(c => c.tier === (w % 3 ? 0 : 3)))
}
const limited = player('single')
assert.equal(limited.damage, 10)
assert.ok(guns.every(g => magazine(limited, g) === 1))
const fast = player('speedDemon')
game.p = fast
fast.y = 1
jump()
jump()
fast.vy = -1
jump()
assert.equal(fast.vy, -1)
assert.equal(fast.rate, 2)
const reload = player('infinite', 'rage')
assert.equal(active(reload, 'frenzy'), true)
for (let i = 0; i < 5; i++) onKill(reload)
assert.equal(reload.freeTime, 8)
combatTick(reload, 8, true)
assert.equal(reload.freeTime, 0)
const tank = player('blood', 'overflow')
healPlayer(tank, 20)
assert.equal(tank.armor, 20)
const twins = player('twins')
assert.ok(!inventory(twins).includes('Ураган'))
assert.ok(!changes(twins, { id:104, steps:1 }, null).join('').includes('Ураган'))
const shield = player('undying')
shield.hp = 0
onHit(shield, 30)
assert.equal(shield.hp, 1)
assert.equal(shield.immune, 5)
const phoenix = player('phoenix')
phoenix.hp = 0
onHit(phoenix, 100)
assert.equal(phoenix.hp, 100)
function reset(p) {
  clearVisuals()
  Object.assign(game,{p,hero:p,friend:null,stage:1,elapsed:1,slot:0,ammo:guns.map(g=>[g.mag,100]),
    bullets:[],kills:0,points:0,enemies:[],particles:[],stains:[],loot:[],bossKills:0})
}
function spawn(z,hp=1000) {
  const e={x:0,y:0,z,type:0,hp,max:hp}
  game.enemies.push(e)
  return e
}
reset(phoenix)
spawn(2,100)
worldTick(.01)
assert.equal(game.kills,1)
phoenix.hp = 0
onHit(phoenix, 100)
assert.equal(phoenix.hp,0)
reset(player('orbit','satellite','emp'))
const near = spawn(3), far = spawn(15,2000)
spawn(4)
game.bullets.push({enemy:true,x:1,z:0},{enemy:false,x:0,z:1})
worldTick(25)
assert.equal(game.bullets.length,1)
assert.equal(near.hp,740)
assert.equal(near.stunned,2)
assert.equal(far.hp,1975)
assert.equal(game.zones.length,1)
reset(player('army','drone','turret'))
game.friend=player('army','drone','turret')
spawn(4)
supportTick(.02)
assert.equal(game.helpers.length,10)
readVisuals(visuals())
assert.equal(game.helpers.length,10)
reset(player('cursed'))
fire()
assert.equal(game.ammo[0][0],30)
game.bullets[0].age=5
updateBullet(game.bullets[0],.01)
assert.equal(game.p.hp,99)
reset(player('slow'))
game.p.hp=20
onHit(game.p,100)
assert.equal(worldTick(.01),.3)
combatTick(game.p,5,true)
assert.equal(worldTick(.01),1)
console.log('Legendaries, fourth card, secrets, deals, timers and duo formations OK')
