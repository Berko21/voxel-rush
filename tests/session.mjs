import { strict as assert } from 'node:assert'
import { createClient } from './client.mjs'
const { game, document, get } = await createClient()
const element = (id) => document.getElementById(id)
const noop = () => {}
let draws = 0
game.render = {
  canvas: {},
  resize: noop,
  begin: noop,
  end: noop,
  weapon: noop,
  background: (fn) => fn(game.render.draw),
  draw(model, ...args) {
    draws++
    assert(model.length > 0)
    for (const value of args) if (typeof value === 'number') assert(Number.isFinite(value))
  },
}
element('nick').value = 'Test'
element('start').onclick()
assert.equal(game.stage, 1)
assert.equal(game.mode, 'play')
assert.equal(game.loot.length, 4)
get('engine/loop').frame(game.last + 16)
assert(draws > 0)
assert.match(element('stats').innerHTML, /Волна 1/)
element('pause').onclick()
assert.equal(game.mode, 'paused')
element('resume').onclick()
assert.equal(game.mode, 'play')
const active = game.p
const ammo = game.ammo
game.friend = { ...active }
game.gear = { ammo: [[3, 5]], slot: 1 }
const { asPartner } = get('multiplayer/team')
assert.throws(
  () =>
    asPartner(() => {
      assert.equal(game.p, game.friend)
      game.slot = 2
      throw new Error('cancel')
    }),
  /cancel/,
)
assert.equal(game.p, active)
assert.equal(game.slot, 0)
assert.equal(game.gear.slot, 2)
assert.equal(game.ammo, ammo)
console.log('Solo, HUD, scene, pause, resume and partner inventory restoration OK')
