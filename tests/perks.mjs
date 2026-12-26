import assert from 'node:assert/strict'
import { createClient } from './client.mjs'
const { game, document, get } = await createClient()
game.render = { canvas: {}, resize() {} }
document.getElementById('nick').value = 'Solo'
get('engine/session').start()
const { finishWave } = get('enemies/waves')
const { pick } = get('upgrades/choices')
game.stage = 2
game.trigger = game.queued = true
finishWave()
assert.equal(game.mode, 'upgrade', 'Even waves must also offer a choice')
assert.equal(game.trigger, false)
assert.equal(game.queued, false)
assert.match(document.getElementById('modal').innerHTML, /Подтвердить/)
const { grant, afterWave, combatTick, shotDamage, onKill, blockHit, revive } = get('upgrades/effects')
const { rollDeal } = get('upgrades/deal')
const { perks, catalog, level, makeCard, magazine, loadTime, bonus } = get('balance/perks')
const { mythChance } = get('balance/rarity')
const { guns } = get('balance/weapons')
const fresh = () => ({ levels: {}, hp: 50, max: 100, armor: 0, damage: 1, vamp: 0 })
function apply(p, key, tier) {
  const q = catalog.find(c => c.key === key)
  grant(p, makeCard(p, q, tier ?? q.tier))
}
// Start again at wave 1 for a complete run of 40 consecutive choices.
pick(game.offered, 0)
get('engine/session').start()
game.stage = 1
finishWave()
const old = game.offered
pick(old, 0)
pick(old, 0)
assert.equal(game.mode, 'play')
assert.equal(Object.keys(game.p.levels).length, 1)
for (let w = 2; w <= 40; w++) {
  game.stage = w
  game.rest = 0
  finishWave()
  assert.equal(game.mode, 'upgrade')
  assert.equal(game.offered.length, level(game.p, 'fourth') ? 4 : 3)
  assert.equal(new Set(game.offered.map(c => c.id)).size, game.offered.length)
  if (w % 10 === 0 && !level(game.p, 'gambler')) assert.ok(game.offered.some(c => c.tier >= 2))
  pick(old, 0)
  assert.equal(game.mode, 'upgrade')
  const remove = get('balance/builds').replacements(game.p, game.offered[0], w)[0]?.id
  pick(game.offered, 0, remove)
  while (game.mode === "upgrade") pick(game.offered, 0, get("balance/builds").replacements(game.p, game.offered[0], w)[0]?.id)
  assert.equal(game.rest, 5)
}
assert.equal(catalog.filter(q => q.tier === 0).length, 20)
assert.equal(new Set(catalog.map(q => q.key)).size, catalog.length)
for (const q of catalog) {
  const p = fresh()
  apply(p, q.key)
  assert.equal(level(p, q.key), 1)
  assert.ok(Number.isFinite(p.damage) && p.hp <= p.max)
  if (q.cap === 1) assert.equal(makeCard(p, q, q.tier), null)
}
const p = fresh()
apply(p, 'power')
apply(p, 'power', 1)
assert.equal(level(p, 'power'), 3)
assert.equal(p.damage, 1.21)
apply(p, 'heal', 1)
apply(p, 'heal', 1)
assert.equal(makeCard(p, perks[18], 1), null)
apply(p, 'heal')
assert.equal(makeCard(p, perks[18], 0), null)
afterWave(p)
assert.equal(p.hp, 65)
p.hp = 99
afterWave(p)
assert.equal(p.hp, 100)
apply(p, 'mag', 1)
apply(p, 'reload', 1)
assert.equal(magazine(p, guns[0]), 36)
assert.equal(loadTime(p, guns[0]), 1.7 * .86)
p.armor = 149
assert.equal(makeCard(p, perks[0], 1), null)
apply(p, 'armor')
assert.equal(p.armor, 150)
apply(p, 'glass')
assert.equal(p.max, 30)
assert.equal(p.armor, 0)
assert.equal(makeCard(p, perks[0], 0), null)
assert.equal(makeCard(p, perks[19], 0), null)
assert.equal(makeCard(p, perks[28], 1), null)
assert.equal(makeCard(p, perks[50], 4), null)
const nextMyth = makeCard(p, perks[51], 4)
assert.throws(() => grant(p,nextMyth,70), /Invalid replacement/)
assert.throws(() => grant(p,nextMyth,70,11), /Invalid replacement/)
apply(p,'health')
grant(p,nextMyth,70,50)
assert.equal(p.max,108)
assert.equal(p.armor,150)
assert.equal(p.damage,2.5 * (1 + bonus(p,'power')/100))
assert.equal(p.vamp,3)
const myths = catalog.filter(q => q.tier === 4)
for (const old of myths) {
  const owner = fresh()
  apply(owner,old.key)
  for (const wave of [10,20,30,40,50,60,70,80]) {
    const offer = rollDeal(owner,wave,()=>mythChance(wave)-.00001)
    assert.equal(offer.filter(c=>c.tier===4).length,1)
    assert.notEqual(offer[0].id,old.id)
    assert.ok(!rollDeal(owner,wave,()=>mythChance(wave)).some(c=>c.tier===4))
    assert.ok(!rollDeal(owner,wave,()=>0,null,true).some(c=>c.tier===4))
  }
  for (const next of myths) {
    if (next===old) continue
    const a=fresh(), b=fresh()
    apply(a,old.key)
    grant(a,makeCard(a,next,4),40,old.id)
    apply(b,next.key)
    assert.deepEqual(a.levels,b.levels)
    for(const key of ['max','damage','vamp','speed','rate','velocity'])
      assert.equal(a[key],b[key],old.key+' to '+next.key+' '+key)
  }
}
const health = fresh()
apply(health,'heart')
apply(health,'immortal')
apply(health,'health')
grant(health,makeCard(health,perks[311],4),20,52)
assert.equal(health.max,183)
assert.equal(health.heartBonus,75)
afterWave(health,21)
assert.equal(health.max,181)
grant(health,makeCard(health,perks[51],4),30,311)
assert.equal(health.max,183)
console.log('All 132 mythic swaps, default odds, exclusions and HP changes OK')
const contract = fresh()
apply(contract, 'contract')
combatTick(contract, 1, false)
assert.equal(contract.hp, 50)
combatTick(contract, 1, true)
assert.equal(contract.hp, 48)
onKill(contract)
assert.equal(contract.hp, 51)
const immortal = fresh()
apply(immortal, 'immortal')
immortal.hp = 0
revive(immortal)
assert.equal(immortal.hp, 200)
immortal.hp = 0
revive(immortal)
assert.equal(immortal.hp, 0)
for (let i = 0; i < 5; i++) afterWave(immortal)
revive(immortal)
assert.equal(immortal.hp, 200)
const special = fresh()
apply(special, 'shield')
assert.equal(blockHit(special), true)
assert.ok(!blockHit(special))
apply(special, 'justice')
for (let i = 1; i <= 7; i++) assert.equal(shotDamage(special, false), i === 7 ? 3 : 1)
const lucky = fresh()
apply(lucky, 'luck', 1)
assert.equal(bonus(lucky, 'luck'), 10)
assert.equal(rollDeal(lucky, 2, () => 0)[0].tier, 1)
assert.ok(rollDeal(fresh(), 10, () => 0).some(c => c.tier === 4))
assert.deepEqual([5, 10, 30, 60, 70, 80].map(mythChance), [0, .02, .06, .12, .15, .15])
const dry = fresh()
for (let w = 1; w <= 20; w++) rollDeal(dry, w, () => .2)
assert.equal(dry.dryWaves, 20)
assert.ok(rollDeal(dry, 21, () => .2).some(c => c.tier === 3))
assert.equal(dry.dryWaves, 0)
console.log('Every wave, unique offers, caps, guaranteed rewards, five rarities and confirmed deals OK')

// Two existing touches (walk + fire), release over the panel, then a fresh choice.
let now = 0
const events = {}
const touch = await createClient({
  performance: { now: () => now },
  addEventListener: (name, fn, capture) => { if (capture === true) events[name] = fn },
})
const buttons = [0, 1, 2].map(() => ({ setAttribute(k, v) { this[k] = v } }))
touch.document.querySelectorAll = s => s === '[data-pick]' ? buttons : []
const node = id => touch.document.getElementById(id)
function tap(b) {
  b.onpointerdown({ button: 0 })
  b.onclick({ detail: 1 })
}
Object.assign(touch.game, { p: fresh(), mode: 'play', slot: 0, stage: 2, touch: true, trigger: true })
touch.game.hero = touch.game.p
events.pointerdown({ pointerId: 1 })
events.pointerdown({ pointerId: 2 })
touch.get('upgrades/choices').upgrade()
assert.equal(touch.game.trigger, false)
now = 600
events.pointerup({ pointerId: 1 })
tap(buttons[0])
assert.equal(buttons[0]['aria-pressed'], undefined)
events.pointercancel({ pointerId: 2 })
buttons[1].onclick({ detail: 1 })
assert.equal(buttons[1]['aria-pressed'], undefined)
tap(buttons[0])
tap(buttons[1])
assert.equal(buttons[0]['aria-pressed'], 'false')
assert.equal(buttons[1]['aria-pressed'], 'true')
assert.equal(touch.game.mode, 'upgrade')
const chosen = touch.game.offered[1]
tap(node('confirmPick'))
assert.equal(touch.game.mode, 'play')
assert.equal(touch.game.p.levels[chosen.id], chosen.steps)
const kept = JSON.stringify(touch.game.p.levels)
touch.get('upgrades/choices').upgrade()
now += 510
tap(node('skipPick'))
tap(node('confirmPick'))
assert.equal(touch.game.mode, 'upgrade')
tap(node('decline'))
now += 510
tap(node('skipPick'))
now += 510
tap(node('confirmPick'))
assert.equal(touch.game.mode, 'play')
assert.equal(JSON.stringify(touch.game.p.levels), kept)
let deals = 0
touch.get('upgrades/panel').renderOffer([makeCard(fresh(), perks[50], 4)], () => deals++)
tap(buttons[0])
assert.equal(buttons[0]['aria-pressed'], 'false')
now += 510
tap(buttons[0])
tap(node('confirmPick'))
assert.equal(node('decline').hidden, false)
tap(node('decline'))
now += 510
assert.equal(deals, 0)
tap(node('confirmPick'))
tap(node('confirmPick'))
assert.equal(deals, 0, 'A double tap must not buy a deal')
now += 510
tap(node('confirmPick'))
assert.equal(deals, 1)
touch.game.p = fresh()
apply(touch.game.p,'glass')
let swap
touch.get('upgrades/panel').renderOffer([nextMyth],(i,id)=>{swap=id})
now += 510
tap(buttons[0])
assert.match(node('preview').textContent,/Стеклянная пушка/)
tap(node('confirmPick'))
tap(node('decline'))
assert.equal(swap,undefined)
now += 510
tap(node('confirmPick'))
tap(node('confirmPick'))
assert.equal(swap,undefined)
now += 510
tap(node('confirmPick'))
assert.equal(swap,50)
console.log('Touch release, card switching, confirmation, cancellation and double tap OK')

const capped = fresh()
capped.armor = 150
for (const q of catalog) if (q.tier < 4 && Number.isFinite(q.cap)) capped.levels[q.id] = q.cap
capped.dryWaves = 20
const depleted = rollDeal(capped, 70, () => .9)
assert.equal(depleted.length, 1)
assert.equal(perks[depleted[0].id].key, 'power')
const single = rollDeal(capped, 70, () => 0)
assert.equal(single.length, 2)
assert.equal(single.filter(c => c.tier === 4).length, 1)
assert.ok(single.some(c => c.tier !== 4))
const rolls = fresh()
// Test relative weight at fixed gray rarity rather than mixing with blue rolls.
let hits = 0
for (let i = 0; i < 1920; i++) {
  let first = true
  rolls.dryWaves = 0
  const result = rollDeal(rolls, 2, () => first ? (first = false, 0) : (i + .5) / 1920)
  if (result[0].id === 23) hits++
}
assert.equal(hits, 20)
console.log('Exhausted inventory, optional deal, and starting luck weight OK')
