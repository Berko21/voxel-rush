import { downTime, sidearm, normal, trained } from '../balance/duo.js'
import { level } from '../balance/perks.js'
import { game } from '../engine/state.js'
import { clear } from '../maps/city.js'

const rules = p => level(p, 'reviver') ? trained : normal
export const eye = p => p.down > 0 ? .73 : 1.55
export function canHelp(p, target) {
  return p.hp > 0 && target?.down > 0 &&
    Math.hypot(p.x - target.x, p.z - target.z, p.y - target.y) <= rules(p).range &&
    clear(p.x, p.z, target.x, target.z, .08, .65)
}

function equip(p, slot) {
  const gear = p === game.hero ? game : game.gear
  gear.slot = slot
  gear.queued = gear.trigger = false
  gear.reloading = gear.weaponDelay = 0
  gear.cool = .2
}

export function recover(p, stats = normal) {
  if (p.savedSlot != null) equip(p, p.savedSlot)
  p.savedSlot = p.down = p.progress = undefined
  p.hp = Math.ceil(p.max * stats.health)
  p.immune = stats.immune
  p.sync++
  game.room.help = false
  game.room.link.wake()
}

// Only the host advances either timer. Zero means out until wave end.
export function rescueTick(dt) {
  const target = game.hero.hp <= 0 ? game.hero : game.friend
  if (target.hp > 0 || target.down === 0) return
  const p = target === game.hero ? game.friend : game.hero
  if (p.hp <= 0) return
  if (target.down == null) {
    target.down = downTime
    target.progress = 0
    target.savedSlot = (target === game.hero ? game : game.gear).slot
    target.vy = target.y = target.kx = target.kz = 0
    target.sync++
    equip(target, sidearm)
    game.room.help = false
    game.room.link.wake()
  }
  const holding = p === game.hero ? game.keys.has('KeyE') || game.helpId != null :
    game.room.help && performance.now() - game.room.lastRemote < 550
  const stats = rules(p)
  if (holding && canHelp(p, target)) {
    target.progress += Math.min(dt, target.down) / stats.seconds
    if (target.progress >= 1 - 1e-8) return recover(target, stats)
  } else target.progress = 0
  target.down = Math.max(0, target.down - dt)
  if (!target.down) {
    target.progress = 0
    game.room.link.wake()
  }
}
