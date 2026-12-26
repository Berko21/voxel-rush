import { game } from '../engine/state.js'
import { proc } from '../balance/perks.js'

// A projectile rolls once per element on each distinct target. Damage over
// time retains the shooter for scoring and cannot trigger a second proc.
export function statusFlags(e) {
  return (e.burn || e.scorchedUntil > game.eventTime ? 1 : 0) | (e.frozen > 0 ? 2 : 0) | (e.stunned > 0 || e.charged > 0 ? 4 : 0) | (e.doses?.length ? 8 : 0)
}

export function inflict(e, p, hit, byGuest, random = Math.random, force = false) {
  const triggers = key => {
    const chance = proc(p, key)
    return chance > 0 && (force || random() * 100 < chance)
  }
  const fire = triggers('fire'), ice = triggers('ice'), shock = triggers('shock'), poison = triggers('toxin')
  if (fire) e.burn = { byGuest, damage: hit * .2, ticks: 3, in: e.burn?.in ?? 1 }
  if (ice) e.frozen = 2
  if (shock) {
    e.charged = 2
    if (e.type < 3) e.stunned = .5
  }
  if (poison) {
    const doses = e.doses ??= []
    const oldest = doses.length >= 3 ? doses.shift() : null
    doses.push({ byGuest, damage: hit * .1, ticks: 5, in: oldest?.in ?? 1 })
  }
  if ((fire || poison) && e.burn && e.doses?.length) e.chemical = { guest: byGuest, damage: hit * .2 }
  if ((shock || poison) && e.charged > 0 && e.doses?.length) e.neuro = 2
  return {
    thermal: !!((fire || ice) && e.burn && e.frozen > 0),
    super: !!((shock || ice) && e.charged > 0 && e.frozen > 0),
    shock,
  }
}

export function statusTick(e, dt, damage) {
  function advance(dot) {
    dot.in -= dt
    while (dot.in <= 1e-8 && dot.ticks && e.hp > 0) {
      dot.in++
      dot.ticks--
      damage(e, dot.damage * (dot !== e.burn && e.frozen > 0 ? 2 : 1), dot.byGuest)
    }
    return dot.ticks > 0
  }
  if (e.burn && !advance(e.burn)) e.burn = null
  if (e.doses?.length) e.doses = e.doses.filter(advance)
  if (e.charged > 0) e.charged -= dt
  if (e.neuro > 0) e.neuro -= dt
  const frozen = e.frozen > 0
  if (frozen) e.frozen = e.frozen - dt < 1e-8 ? 0 : e.frozen - dt
  if (e.stunned > 0) {
    e.stunned = Math.max(0, e.stunned - dt)
    return 0
  }
  // Keep boss telegraphs, dashes and jump arcs on their original clock.
  return frozen && e.state === 'walk' ? dt * (e.type > 2 ? .85 : .7) : dt
}
