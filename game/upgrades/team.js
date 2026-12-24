import { armorLimit, level, magazine } from '../balance/perks.js'
import { healPlayer } from './healing.js'
import { guns } from '../balance/weapons.js'
import { game } from '../engine/state.js'

export const partner = p => p === game.hero ? game.friend : p === game.friend ? game.hero : null
export const both = p => p?.hp > 0 && partner(p)?.hp > 0
export const shared = (p, key) => !!(both(p) && (level(p, key) || level(partner(p), key)))

export function aid(p, amount) {
  const ally = partner(p)
  if (ally?.hp > 0) healPlayer(ally, Math.round(amount))
}
export function shareAmmo(p, amounts, ammo) {
  if (!level(p, 'smith') || !both(p)) return
  const ally = partner(p)
  ammo?.forEach((a, i) => {
    const capacity = magazine(ally, guns[i]) * 8
    a[1] += Math.min(Math.max(0, capacity - a[1]), Math.floor(amounts[i] / 2))
  })
}
export function teamWave(p, wave) {
  const ally = partner(p)
  if (!ally) return
  if (level(ally, 'engineer')) p.armor = Math.min(armorLimit(p), p.armor + 10)
  if (wave % 3 === 0 && shared(p, 'supplies')) p.grenades = Math.min(4, p.grenades + 1)
}
export function teamHit(p, e, head) {
  if (!both(p)) return 1
  const side = p === game.hero ? 0 : 1
  let multiplier = 1
  if (head && level(p, 'mark')) (e.marks ??= [0, 0])[side] = game.elapsed + 5
  if (e.marks?.[1 - side] > game.elapsed) multiplier *= 1.3
  if (shared(p, 'cross')) {
    const times = e.cross ??= [0, 0]
    if (times[1 - side] > game.elapsed) multiplier *= 1.25
    times[side] = game.elapsed + 1
  }
  return multiplier
}
