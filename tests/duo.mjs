import { strict as assert } from 'node:assert'
import { createClient } from './client.mjs'
import { guns } from '../game/balance/weapons.js'
async function client(side, browser = {}) {
  const { game, get } = await createClient(browser)
  const { makeCard, perks } = get('balance/perks')
  const { upgrade, pick } = get('upgrades/choices')
  const { packet, readInput, readState } = get('multiplayer/sync')
  const { guest } = get('multiplayer/team')
  const { tick } = get('engine/loop')
  game.mode = 'play'
  game.stage = 1
  game.total = 0
  game.hero = game.p = {
    hp: 76,
    max: 100,
    immune: 0,
    armor: 0,
    x: 0,
    z: 0,
    y: 0,
    yaw: 0,
    pitch: 0,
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
  game.friend = { ...game.p, x: 1.4, hp: 85 }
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
  game.enemies = []
  game.slot = 0
  game.ammo = guns.map((g) => [g.mag, 100])
  game.waiting = []
  game.rest = 0
  game.gear = {
    ammo: guns.map((g) => [g.mag, 100]),
    slot: 0,
    throwWait: 0,
    reloading: 0,
    cool: 0,
    weaponDelay: 0,
    kick: 0,
  }
  game.room = {
    side,
    active: true,
    ack: { shot: 0, reload: 0, grenade: 0 },
    actions: { shot: 0, reload: 0, grenade: 0, slot: 0 },
    peer: { nick: 'Duo', skin: 0 },
    link: { wake() {}, close() {} },
  }
  game.render = { canvas: {} }
  return {
    game, get,
    count: get('upgrades/collection').count,
    event(name) { game.event = name; game.eventTime = 1; game.meteors = [{x:1,z:2,left:.8}] },
    eventData() { return [game.event, game.meteors?.length, game.eventTime] },
    deal(w, full = false) {
      game.stage = w
      game.rest = 5
      upgrade()
      assert.equal(game.room.deal.host.length, 3)
      if (w === 15) game.room.deal.host.splice(0, 3, ...[3, 1, 2].map(id => makeCard(game.p, perks[id], 0)))
      assert.equal(game.room.deal.guest.length, game.friend.levels?.[220] ? 4 : 3)
      if (w === 15) {
        game.room.inventoryWave = w * 8
        game.room.deal.guest = [1, 2, 4, 3].map(id => makeCard(game.friend, perks[id], 0))
        return
      }
      assert.notEqual(game.room.deal.host, game.room.deal.guest)
      const d = game.room.deal
      if (full) {
        game.room.inventoryWave = w * 8
        d.host[0] = makeCard(game.hero, perks[66], 1)
        d.guest = [66, 64, 65].map(id => makeCard(game.friend, perks[id], 1))
        return
      }
      // Deterministic offers to check both inventories across waves.
      d.host.splice(0, 3, ...[0, 1, 3].map(id => makeCard(game.p, perks[id], 0)))
      d.guest = [0, 3, 1].map(id => makeCard(game.friend, perks[id], id === 3 ? 1 : 0))
    },
    frame() {
      return JSON.parse(JSON.stringify(packet(game.room)))
    },
    receive(s) {
      return guest() ? readState(game.room, s) : readInput(game.room, s)
    },
    choose(i, remove) {
      pick(guest() ? game.room.deal.guest : game.room.deal.host, i, remove)
    },
    inspect() {
      return { mode: game.mode, stage: game.stage, p: game.p, friend: game.friend, rest: game.rest }
    },
    simulate(dt) {
      tick(dt)
    },
  }
}
const host = await client('host'),
  guest = await client('guest')
let previous
for (const w of [1, 2, 3, 5, 10]) {
  host.deal(w)
  const bad = host.frame()
  bad.cards[1].n = 99999
  guest.receive(bad)
  assert.equal(guest.inspect().mode, 'play')
  guest.receive(host.frame())
  assert.equal(guest.inspect().mode, 'upgrade')
  host.receive({ pick: { wave: w, index: 3 } })
  if (previous) host.receive(previous)
  if (w < 5) host.choose(0)
  assert.equal(host.inspect().mode, 'upgrade')
  guest.choose(1)
  // Escape and backdrop taps both call close. Neither should abandon a submitted pick.
  guest.get('ui/dom').close()
  assert.equal(guest.inspect().mode, 'upgrade')
  guest.choose(0)
  previous = guest.frame()
  assert.equal(previous.pick.index, 1)
  // Drop the first transmission, then resend the choice.
  host.receive(guest.frame())
  if (w >= 5) {
    assert.equal(host.inspect().mode, 'upgrade')
    host.receive(guest.frame())
    host.choose(0)
  }
  if (w % 10 === 5) {
    const next = host.frame()
    assert.equal(next.teamRound, true)
    assert.ok(next.cards.every(card => card.tier === 5))
    host.receive(previous)
    host.choose(0)
    assert.equal(host.inspect().mode, 'upgrade')
    guest.receive(next)
    guest.choose(1)
    host.receive(guest.frame())
  }
  host.receive(previous)
  assert.equal(host.inspect().mode, 'play')
  // Drop the first result and ensure levels are resent until acknowledged.
  assert.ok(host.frame().player.levels)
  guest.receive(host.frame())
  host.receive(guest.frame())
  assert.equal(host.frame().player.levels, undefined)
  assert.equal(guest.inspect().mode, 'play')
  assert.equal(guest.inspect().rest, 5)
  assert.equal(host.inspect().p.damage, 1)
  assert.equal(guest.inspect().p.armor, 0)
  assert.equal(guest.inspect().p.damage, host.inspect().friend.damage)
}
assert.equal(host.inspect().p.armor, 60)
assert(Math.abs(guest.inspect().p.damage - 1.7) < 1e-8)
assert.equal(guest.inspect().p.levels[3], 10)
assert.equal(host.inspect().p.levels[0], 5)
assert.equal(host.inspect().p.levels[3], undefined)
assert.equal(guest.inspect().p.levels[0], undefined)
console.log('Two clients: independent perks, both selection orders, duplicate, lost and stale picks OK')

// Both players receive a full rare inventory. Upgrading is slot-neutral.
// A forged or delayed removal cannot discard another player's item.
const a = host.inspect().p
const b = host.inspect().friend
for (const p of [a, b]) {
  for (const id of [24, 25, 26, 27, 28, 60, 61]) p.levels[id] = 1
}
host.deal(12, true)
guest.receive(host.frame())
host.choose(0, 24)
guest.choose(0, 0)
assert.equal(guest.frame().pick, null)
host.receive({ pick: { wave: 12, index: 0, remove: 3 } })
assert.equal(host.inspect().mode, 'upgrade')
guest.choose(0, 25)
host.receive(guest.frame())
guest.receive(host.frame())
assert.equal(host.inspect().mode, 'play')
assert.equal(a.levels[24], undefined)
assert.equal(a.levels[25], 1)
assert.equal(b.levels[24], 1)
assert.equal(b.levels[25], undefined)
assert.equal(guest.inspect().p.levels[25], undefined)
assert.equal(guest.inspect().p.levels[66], 1)
console.log('Independent replacements and invalid slot rejection OK')
const beforeSkip = JSON.stringify([a.levels,b.levels])
host.deal(13)
guest.receive(host.frame())
host.choose(-1)
host.receive({pick:{wave:13,index:-1,remove:24}})
assert.equal(host.inspect().mode,'upgrade')
guest.choose(-1)
const skipped = guest.frame()
host.receive(skipped)
host.receive(skipped)
guest.receive(host.frame())
assert.equal(host.inspect().mode,'play')
assert.equal(guest.inspect().mode,'play')
assert.equal(JSON.stringify([a.levels,b.levels]),beforeSkip)
b.levels[220] = 1
b.levels[12] = 3
host.deal(15)
guest.receive(host.frame())
host.choose(0)
guest.choose(3)
host.receive(guest.frame())
const extra = host.frame()
assert.equal(extra.teamRound, true)
assert.equal(extra.cards.length, 4)
guest.receive(extra)
const fourthId = extra.cards[3].id
guest.choose(3)
host.receive(guest.frame())
host.choose(0)
guest.receive(host.frame())
assert.equal(guest.inspect().mode, 'play')
assert.equal(guest.inspect().p.levels[fourthId], 1)
assert.equal(a.levels[220], undefined)
guest.receive(host.frame())
assert.equal(guest.count('marksman'), 1)
assert.equal(host.count('marksman'), 0)
console.log('Fourth card for guest only in both reward rounds OK')

const leader = await client('host'), partner = await client('guest')
leader.inspect().friend.levels = {305:1,218:1}
leader.deal(5)
partner.receive(leader.frame())
leader.choose(1)
partner.choose(1)
let prior = partner.frame()
leader.receive(prior)
for (const round of [1,2]) {
  const offer = leader.frame()
  assert.equal(offer.round,round)
  leader.receive(prior)
  assert.equal(leader.frame().round, round)
  partner.receive(offer)
  partner.choose(0)
  prior = partner.frame()
  assert.equal(prior.pick.round, round)
  leader.receive(prior)
}
assert.equal(leader.frame().teamRound,true)
partner.receive(leader.frame())
leader.choose(0)
partner.choose(0)
leader.receive(partner.frame())
partner.receive(leader.frame())
assert.equal(partner.inspect().mode,'play')
assert.equal(leader.inspect().mode,'play')
assert.equal(leader.inspect().p.levels[305], undefined)
leader.inspect().p.levels = {305:1}
leader.inspect().friend.levels = {}
leader.deal(6)
partner.receive(leader.frame())
leader.choose(1)
partner.choose(1)
leader.receive(partner.frame())
const waiting = leader.frame()
assert.equal(waiting.cards.length,0)
partner.receive(waiting)
leader.choose(0)
partner.receive(leader.frame())
assert.equal(partner.inspect().mode,'play')
console.log('Independent bonus rounds, stacked choices, replay rejection and partner wait OK')
const hunter = await client('host'), buddy = await client('guest')
hunter.event('meteor')
buddy.receive(hunter.frame())
assert.deepEqual(buddy.eventData(),['meteor',1,1])
hunter.event('bounty')
hunter.inspect().friend.levels={305:1,218:1}
hunter.deal(5)
buddy.receive(hunter.frame())
hunter.choose(0)
buddy.choose(0)
hunter.receive(buddy.frame())
for (const n of [1,2,3]) {
  const packet=hunter.frame()
  assert.equal(packet.round,n)
  if(n===1) assert.ok(packet.cards.length===3 && packet.cards.every(c=>c.tier===2))
  buddy.receive(packet)
  buddy.choose(0)
  if(n===1) hunter.choose(0)
  hunter.receive(buddy.frame())
}
assert.ok(hunter.frame().teamRound)
buddy.receive(hunter.frame())
buddy.choose(0)
hunter.choose(0)
hunter.receive(buddy.frame())
buddy.receive(hunter.frame())
assert.equal(buddy.inspect().mode,'play')
console.log('Meteor sync and bounty plus scientist, jackpot and team choices OK')

// Both role directions, including a missing key release and restored weapon.
const leader2 = await client('host'), partner2 = await client('guest')
const h = leader2.game, g = partner2.game
const { rescueTick, canHelp } = leader2.get('multiplayer/rescue')
h.hero.pitch = .2
h.reloading = .84
const reloadFrame = leader2.frame()
partner2.receive(reloadFrame)
partner2.receive(reloadFrame)
assert.equal(g.friend.reloading,.84)
assert.equal(g.friend.duration,guns[0].load)
assert.equal(g.friend.pitch,.2)
assert.equal(g.reloading,0)
h.reloading = h.hero.pitch = 0
h.friend.hp = 0
h.gear.slot = 1
rescueTick(.01)
partner2.receive(leader2.frame())
assert.equal(g.slot, 3)
assert.ok(g.hero.down > 19)
partner2.get('weapons/guns').swap(0)
assert.equal(g.slot, 3)
g.keys.add('KeyW')
const startZ = g.hero.z
partner2.simulate(.1)
assert.ok(g.hero.z > startZ && g.hero.z - startZ < .16)
g.keys.clear()
g.queued = true
leader2.receive(partner2.frame())
leader2.get('multiplayer/team').asPartner(() => leader2.get('weapons/guns').weaponTick(.25))
assert.equal(h.bullets[0].slot, 3)
h.keys.add('KeyE')
rescueTick(3)
assert.ok(h.friend.progress > 0)
h.hero.x = -3
rescueTick(.02)
assert.equal(h.friend.progress, 0)
h.hero.x = 0
rescueTick(6.99)
assert.equal(h.friend.hp, 0)
rescueTick(.01)
assert.equal(h.friend.hp, 25)
assert.equal(h.friend.immune, 2)
partner2.receive(leader2.frame())
assert.equal(g.slot, 1)
assert.equal(g.room.actions.slot, 1)
h.keys.clear()
h.hero.hp = 0
h.hero.x = -1
h.friend.levels = {90: 1}
h.room.inventoryWave = 2
rescueTick(.01)
partner2.receive(leader2.frame())
assert.ok(canHelp(h.friend, h.hero))
g.keys.add('KeyE')
leader2.receive(partner2.frame())
rescueTick(.5)
h.room.lastRemote -= 600
rescueTick(.5)
assert.equal(h.hero.progress, 0)
leader2.receive(partner2.frame())
rescueTick(4)
assert.equal(h.hero.hp, 50)
assert.equal(h.hero.immune, 4)
g.keys.clear()
h.friend.hp = 0
rescueTick(20)
assert.equal(h.friend.down, 0)
assert.equal(canHelp(h.hero, h.friend), false)
leader2.get('enemies/waves').finishWave()
assert.equal(h.friend.hp, 50)
assert.equal(h.gear.slot, 1)
assert.equal(h.mode, 'upgrade')
console.log('Downed movement, pistol, interruptions, both rescues and wave return OK')

const lead = await client('host'), peer = await client('guest')
const a1 = lead.game, b1 = peer.game
a1.friend.x = b1.p.x = 0
a1.loot.push({k: 0, x: 0, z: 4})
b1.p.pitch = Math.atan2(.5 - 1.55, 4)
peer.get('multiplayer/markers').requestMark()
const msg = peer.frame()
lead.receive(msg)
peer.receive(lead.frame())
assert.equal(b1.p.ping.kind, 2)
a1.elapsed++
lead.receive(msg)
assert.equal(a1.friend.marker.until, 6)
a1.loot.length = 0
assert.equal(lead.frame().player.marker, undefined)
a1.enemies.push({x:0,y:0,z:5,type:0,hp:50,id:1})
lead.get('multiplayer/markers').requestMark()
assert.equal(lead.frame().host.marker.kind, 1)
a1.enemies[0].x = 1
assert.equal(lead.frame().host.marker.x, 1)
a1.elapsed += 6
assert.equal(lead.frame().host.marker, undefined)
a1.hero.hp = a1.friend.hp = 0
lead.simulate(.01)
assert.equal(a1.mode,'dead')
console.log('Host and guest markers, duplicate input, moving targets and simultaneous defeat OK')

// A choice made while the previous HTTP poll is in flight should not wait for
// the next 150 ms idle interval. Use a fake clock and the real transport pump.
let now = 0, timer
const sent = [], inflight = []
const net = await createClient({
  performance: { now: () => now },
  setTimeout(fn, ms) { timer = { fn, ms }; return timer },
  clearTimeout() { timer = null },
})
const q = { side: 'guest', peer: {}, noRTC: true }
const pump = net.get('multiplayer/link').link(q, {
  active: () => false,
  snapshot: () => ({ pick: q.pick }),
  exchange(packet) {
    sent.push(packet)
    return new Promise(resolve => inflight.push(resolve))
  },
})
q.pick = { wave: 2, index: 1 }
now = 25
pump.wake()
timer.fn()
assert.equal(sent.length, 1)
now = 60
inflight.shift()({})
await new Promise(resolve => setImmediate(resolve))
assert.equal(timer.ms, 0)
timer.fn()
assert.equal(sent.length, 2)
assert.equal(sent[1].pick.index, 1)
pump.close()
inflight.shift()({})
console.log('Urgent choice leaves as soon as the busy relay becomes available OK')

// Joining writes a profile before the guest can start its numbered polls.
// Time spent waiting alone must not count as a connection outage.
now = 0
const waitingHost = { side:'host', noRTC:true }
let reply = {}, losses = 0, deliveries = 0
const lobbyLink = net.get('multiplayer/link').link(waitingHost, {
  active: () => false,
  snapshot: () => ({ profile: {} }),
  exchange: async () => reply,
  peer(profile) { waitingHost.peer = profile },
  receive() { deliveries++ },
  lost() { losses++ },
})
async function pollLobby(time, packet) {
  now = time
  reply = { packet }
  timer.fn()
  await new Promise(resolve => setImmediate(resolve))
}
await new Promise(resolve => setImmediate(resolve))
for (let t=500; t<45000; t+=500) await pollLobby(t, null)
const profile = { nick:'Guest' }
await pollLobby(45000, { profile })
assert.equal(waitingHost.peer, profile)
await pollLobby(45055, { profile })
assert.equal(losses, 0, 'late join must not close the room before first guest input')
await pollLobby(45200, { profile, seq:1 })
await pollLobby(45400, { profile, seq:1 })
assert.equal(deliveries, 1)
await pollLobby(67201, { profile, seq:1 })
assert.equal(losses, 1, 'duplicate packets must not keep a disconnected guest alive')
lobbyLink.close()
console.log('Late lobby join, first guest input and real disconnect OK')

// Fixed storm layout so the 12-marker sync test cannot lose a random placement.
let stormSeed = 42
const stormMath = Object.create(Math)
stormMath.random = () => ((stormSeed = (Math.imul(1664525, stormSeed) + 1013904223) >>> 0) / 4294967296)
const owner = await client('host', {Math: stormMath}), visitor = await client('guest')
const match = owner.game
match.hero.nick = 'Host'
match.friend.nick = 'Guest'
match.hero.levels = {3: 3}
match.friend.levels = {1: 2}
visitor.game.hero.nick = 'Guest'
visitor.game.room.peer.nick = 'Host'
const city = owner.get('maps/city')
const remoteCity = visitor.get('maps/city')
const bench = city.obstacles.find(o => o.h === .73)
const car = city.obstacles.find(o => o.h === 1.83)
const shoot = (o, damage) => owner.get('weapons/projectiles').updateBullet({
  x:o.x, y:o.h/2, z:o.z-o.d-.1, vx:0, vy:0, vz:20, age:0, damage,
}, .02)
shoot(car, 100)
assert.ok(city.blocked(car.x, car.z))
shoot(car, 100)
assert.ok(city.blocked(car.x, car.z))
owner.get('weapons/grenades').grenadeTick({
  x:bench.x, z:bench.z+1, y:.5, vx:0, vy:0, vz:0, life:0, damage:1,
}, .01)
assert.ok(city.blocked(bench.x, bench.z))
assert.equal(match.kills, 0)
match.event = 'meteor'
match.rest = 0
const { startEvent, eventTick } = owner.get('enemies/events')
startEvent()
eventTick(.5)
assert.equal(match.meteors.length, 6)
eventTick(1.61)
eventTick(1)
assert.equal(match.meteors.length, 12)
visitor.receive(owner.frame())
assert.equal(visitor.game.meteors.filter(m => m.left < 0).length, 6)
assert.equal(visitor.game.meteors.filter(m => m.left > 0).length, 6)
assert.ok(remoteCity.blocked(bench.x, bench.z))
assert.ok(remoteCity.blocked(car.x, car.z))
assert.equal(owner.frame().result, undefined)
for (const byGuest of [true, false, true]) {
  const enemy = {type:0, x:0, y:0, z:4, hp:1}
  match.enemies.push(enemy)
  owner.get('engine/damage').kill(enemy, byGuest)
}
match.mode = 'dead'
visitor.receive(owner.frame())
assert.equal(visitor.game.hero.frags, 2)
assert.equal(visitor.game.friend.frags, 1)
for (const side of [owner, visitor]) {
  const html = side.get('ui/results').results()
  assert.match(html, /Guest<b>Убийств · 2.*?Здоровье ×2/)
  assert.match(html, /Host<b>Убийств · 1.*?Калибр ×3/)
}
console.log('Static cover, meteor sync, remote map and personal end results OK')

const { encoder, decoder } = owner.get('multiplayer/delta')
const encode = encoder()
let decode = decoder(), ack = 0, bytes = 0, packed = 0
for (let seq = 1; seq <= 300; seq++) {
  const stage = seq < 173 ? 4 : 5
  const units = Array.from({length:32 - (seq % 7 === 0 ? 1 : 0)}, (_, i) =>
    [i+1, 0, i + seq / 10, 0, seq, 'walk', 0, 0, 0, 0, seq, 0, null, null, 100, 100])
  if (seq % 5 === 0) units[1].push(null, 2)
  const msg = { stage, mode:'play', seq, units }
  bytes += JSON.stringify(msg).length
  encode(msg, ack)
  packed += JSON.stringify(msg).length
  if (seq === 173) assert.ok(!msg.base)
  if (seq % 11 === 1) continue
  if (seq === 39) decode = decoder()
  const wire = JSON.parse(JSON.stringify(msg))
  ack = decode(wire)
  if (wire.base && !ack) {
    assert.equal(seq, 39)
    continue
  }
  assert.equal(JSON.stringify(wire.units), JSON.stringify(units))
}
assert.ok(packed < bytes * .7)
const { trackInterval } = owner.get('multiplayer/prediction')
const timing = {}
trackInterval(timing,.033)
assert.equal(timing.ahead,.09)
trackInterval(timing,.3)
assert.ok(timing.ahead > .145 && timing.ahead <= .22)
trackInterval(timing, 2)
assert.equal(timing.ahead,.145)
console.log('Acknowledged rosters, lost frames, decoder reset, stage boundary and jitter limits OK')

const shooter = await client('guest'), authority = await client('host')
for (const kind of [0,1,2]) {
  authority.game.elapsed += .3
  authority.get('engine/feedback').reportHit(true,kind === 1,kind === 2)
  shooter.game.hit = 0
  const state = authority.frame()
  shooter.receive(state)
  assert.equal(shooter.game.hitKind,kind)
  assert.ok(shooter.game.hit>0)
  shooter.game.hit = 0
  shooter.receive(state)
  assert.equal(shooter.game.hit,0)
}
console.log('Guest hit types and duplicate marker suppression OK')

const fxHost = await client('host'), fxGuest = await client('guest')
const fx = fxHost.game
fx.enemies = [0,1,2].map((type,i) => ({x:i-1,y:type===1?1:0,z:2,id:i+1,type,hp:1,max:1}))
fxHost.get('weapons/grenades').grenadeTick({
  x:0,y:1,z:2,vx:0,vy:0,vz:0,life:0,damage:1,
},.01)
assert.equal(fx.enemies.length,0)
assert.equal(fx.kills,3)
const frameFX = fxHost.frame()
assert.deepEqual(frameFX.impacts.map(row=>row[1]),[4,0,1,2])
fxGuest.receive(frameFX)
fxGuest.receive(frameFX)
assert.equal(fxGuest.game.impacts.length,4)
assert.equal(fxGuest.game.enemies.length,0)
for (const view of [fxHost,fxGuest]) {
  const calls = []
  view.game.elapsed += .31
  view.get('assets/impacts').drawImpacts((...args)=>calls.push(args),view.get('engine/scene').drawActor)
  assert.ok(calls.some(c=>c[7]>0.6))
  assert.equal(view.game.kills,3)
}
fx.stage++
fxHost.get('engine/impacts').resetImpacts()
fxGuest.receive(fxHost.frame())
assert.equal(fxGuest.game.impacts.length,0)
console.log('Grenade multikill, immediate removal, visual falls, duplicate packets and stage reset OK')

const mythHost = await client('host'), mythGuest = await client('guest')
const mythGame = mythHost.game
const { makeCard: makeMyth, perks: pool } = mythHost.get('balance/perks')
for (const player of [mythGame.hero,mythGame.friend])
  mythHost.get('upgrades/effects').grant(player,makeMyth(player,pool[52],4))
mythHost.deal(20)
const deal = mythGame.room.deal
deal.guest[0] = makeMyth(mythGame.friend,pool[51],4)
mythGuest.receive(mythHost.frame())
mythHost.choose(-1)
mythHost.receive({pick:{index:0,wave:20,remove:50}})
assert.equal(mythGame.mode,'upgrade')
mythGuest.choose(0,52)
const submitted = mythGuest.frame()
mythHost.receive(submitted)
mythHost.receive(submitted)
mythGuest.receive(mythHost.frame())
assert.equal(mythGame.hero.max,200)
assert.equal(mythGame.friend.max,100)
assert.equal(mythGame.friend.damage,2.5)
assert.equal(mythGuest.game.p.levels[51],1)
assert.equal(mythGuest.game.p.levels[52],undefined)
assert.equal(mythGuest.game.mode,'play')
console.log('Independent mythic skip and swap, forged and repeated picks OK')

{
  const host=await client('host'), guest=await client('guest')
  host.event('radiation')
  host.game.zone={x:-15,z:23,start:34}
  guest.receive(host.frame())
  assert.deepEqual({...guest.game.zone},host.game.zone)
  host.event('jackpot')
  host.game.jackpotWon=true
  host.deal(7)
  guest.receive(host.frame())
  assert.equal(guest.game.zone,null)
  host.choose(0)
  guest.choose(1)
  host.receive(guest.frame())
  const prize=host.frame()
  assert.equal(prize.round,1)
  assert.ok(prize.cards.length && prize.cards.every(c=>c.tier>=3))
  guest.receive(prize)
  host.choose(-1)
  guest.choose(-1)
  host.receive(guest.frame())
  guest.receive(host.frame())
  assert.equal(guest.game.mode,'play')
}

// Only the guest's own grenade is covered by its first-person launch pose.
const sceneWire=leader2.get('multiplayer/link')
const launch={x:0,y:1.46,z:0,vx:0,vy:4,vz:13,life:1.2}
const grenadePacket=sceneWire.packScene([],[],[launch,{...launch,byGuest:true},
  {...launch,byGuest:true,life:.95}],[],[])
for (let repeat=0;repeat<2;repeat++) {
  const bombs=partner2.get('multiplayer/link').unpackScene(grenadePacket).bombs
  assert.equal(bombs.length,3)
  assert.equal(bombs[0].localLaunch,undefined)
  assert.equal(bombs[1].localLaunch,1)
  assert.equal(bombs[2].localLaunch,undefined)
}
