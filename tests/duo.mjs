import { strict as assert } from 'node:assert'
import { createClient } from './client.mjs'
import { guns } from '../game/balance/weapons.js'
async function client(side) {
  const { game, get } = await createClient()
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
    link: { wake() {} },
  }
  game.render = { canvas: {} }
  return {
    deal(w) {
      game.stage = w
      game.rest = 5
      upgrade()
      assert.equal(game.room.deal.host.length, 3)
      assert.equal(game.room.deal.guest.length, 3)
      assert.notEqual(game.room.deal.host, game.room.deal.guest)
      game.room.deal.host[0] = { id: 0, tier: 0, n: 12 }
      game.room.deal.guest[1] = { id: 3, tier: 0, n: 10 }
    },
    frame() {
      return JSON.parse(JSON.stringify(packet(game.room)))
    },
    receive(s) {
      return guest() ? readState(game.room, s) : readInput(game.room, s)
    },
    choose(i) {
      pick(guest() ? game.room.deal.guest : game.room.deal.host, i)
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
for (const w of [1, 3, 5, 10]) {
  host.deal(w)
  guest.receive(host.frame())
  assert.equal(guest.inspect().mode, 'upgrade')
  if (previous) host.receive(previous)
  if (w < 5) host.choose(0)
  assert.equal(host.inspect().mode, 'upgrade')
  guest.choose(1)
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
  host.receive(previous)
  assert.equal(host.inspect().mode, 'play')
  guest.receive(host.frame())
  assert.equal(guest.inspect().mode, 'play')
  assert.equal(guest.inspect().rest, 5)
  assert.equal(host.inspect().p.damage, 1)
  assert.equal(guest.inspect().p.armor, 0)
  assert.equal(guest.inspect().p.damage, host.inspect().friend.damage)
}
assert.equal(host.inspect().p.armor, 48)
assert(Math.abs(guest.inspect().p.damage - 1.4) < 1e-8)
console.log('Two clients: independent perks, both selection orders, duplicate, lost and stale picks OK')
