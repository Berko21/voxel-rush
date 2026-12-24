import { proc } from '../balance/perks.js'

// A projectile rolls once per element on each distinct target. Damage over
// time retains the shooter for scoring and cannot trigger a second proc.
export function statusFlags(e) {
  return (e.burn ? 1 : 0) | (e.frozen > 0 ? 2 : 0) | (e.stunned > 0 ? 4 : 0) | (e.doses?.length ? 8 : 0)
}

export function inflict(e, p, hit, byGuest, random = Math.random) {
  const triggers = key => {
    const chance = proc(p, key)
    return chance > 0 && random() * 100 < chance
  }
  if (triggers('fire')) e.burn = { byGuest, damage: hit * .2, ticks: 3, in: e.burn?.in ?? 1 }
  if (triggers('ice')) e.frozen = 2
  if (e.type < 3 && triggers('shock')) e.stunned = .5
  if (triggers('toxin')) {
    const doses = e.doses ??= []
    const oldest = doses.length >= 3 ? doses.shift() : null
    doses.push({ byGuest, damage: hit * .1, ticks: 5, in: oldest?.in ?? 1 })
  }
}

export function statusTick(e, dt, damage) {
  function advance(dot) {
    dot.in -= dt
    while (dot.in <= 1e-8 && dot.ticks && e.hp > 0) {
      dot.in++
      dot.ticks--
      damage(e, dot.damage, dot.byGuest)
    }
    return dot.ticks > 0
  }
  if (e.burn && !advance(e.burn)) e.burn = null
  if (e.doses?.length) e.doses = e.doses.filter(advance)
  const frozen = e.frozen > 0
  if (frozen) e.frozen = Math.max(0, e.frozen - dt)
  if (e.stunned > 0) {
    e.stunned = Math.max(0, e.stunned - dt)
    return 0
  }
  // Keep boss telegraphs, dashes and jump arcs on their original clock.
  return frozen && e.state === 'walk' ? dt * (e.type > 2 ? .85 : .7) : dt
}
