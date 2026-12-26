import { explosion } from '../engine/impacts.js'
import { bodyScale } from '../balance/events.js'
import { active } from '../balance/builds.js'
import { radius } from '../balance/enemies.js'
import { tuning as t } from '../balance/epic.js'
import { level } from '../balance/perks.js'
import { game } from '../engine/state.js'
import { burst, passiveHit } from '../engine/damage.js'
import { clear, move } from '../maps/city.js'

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export const center = e => ({ x: e.x, y: e.y + (e.type === 1 ? 0 : e.type >= 3 ? 1.8 : bodyScale(game.event, e.type)), z: e.z })
export function targets(from, range, exclude = []) {
  return game.enemies.filter(e => {
    if (e.hp <= 0 || exclude.includes(e) || distance(from, e) > range) return false
    const to = center(e)
    return clear(from.x, from.z, to.x, to.z, .01, from.y, to.y)
  }).sort((a, b) => distance(from, a) - distance(from, b))
}

// Secondary hits are instantaneous. Only primary shots enter the perk pipeline.
export function trace(from, e, damage, guest, color = 0, source) {
  const to = center(e)
  const rays = game.rays ??= []
  if (rays.length >= t.rayLimit) rays.shift()
  rays.push({ from, to, color, life: .14 })
  passiveHit(e, damage, guest, source)
}
export function blast(at, range, damage, guest, orbital = false, source) {
  explosion(at,range,false,orbital)
  burst(at.x, at.y, at.z, 6, 5)
  burst(at.x, at.y, at.z, 7, 3)
  for (const e of targets(at, range)) passiveHit(e, damage, guest, source)
}
export function ignite(at, damage, guest, laser = false, source) {
  const zones = game.zones ??= []
  if (zones.length === t.zoneLimit) zones.shift()
  zones.push({ ...at, laser, source, y: .25, range: t.blastRadius, damage, guest, life: t.burnTime, wait: .5 })
}
export function deathEffects(e, p, guest, direct, source) {
  const rank = level(p, 'grind')
  if (e.burn && e.doses?.length && e.chemical)
    ignite(center(e), e.chemical.damage, e.chemical.guest, false, source || e.chemical.source)
  const pulled = e.singularity && e.singularity.until >= game.elapsed
  if (pulled || (direct && rank && Math.random() < t.grindChance[rank - 1])) {
    // Drain on the next tick. Each dead actor can enter this queue only once.
    ;(game.detonations ??= []).push({ at: center(e), damage: Math.min(160, e.max * .55),
      source, guest: pulled ? e.singularity.guest : guest })
  }
}
export function tickFields(dt) {
  if (game.rays?.length) game.rays = game.rays.filter(r => (r.life -= dt) > 0)
  if (game.detonations?.length) {
    const pending = game.detonations
    game.detonations = []
    for (const d of pending) blast(d.at, 3, d.damage, d.guest, false, d.source)
  }
  if (!game.zones?.length) return
  for (const z of [...game.zones]) {
    z.life -= dt
    z.wait -= dt
    if (z.wait > 1e-8) continue
    z.wait += .5
    for (const e of targets(z, z.range)) passiveHit(e, z.damage, z.guest, z.source)
  }
  game.zones = game.zones.filter(z => z.life > 1e-8)
}

export function shove(at, range, force, singularity = false, guest = false) {
  for (const e of targets(at, range)) {
    if (e.type >= 3) continue
    const dist = distance(e, at)
    if (singularity) e.singularity = { until: game.elapsed + 1.2, guest }
    if (dist < .01) continue
    const amount = force < 0 ? -Math.min(-force, Math.max(0, dist - .55)) : force
    const steps = Math.ceil(Math.abs(amount) / .18)
    if (!steps) continue
    const k = amount / (dist * steps)
    const dx = (e.x - at.x) * k, dz = (e.z - at.z) * k
    for (let i = 0; i < steps; i++) move(e, dx, dz, radius[e.type])
  }
}

export function electric(from, e, damage, guest, source) {
  trace(from, e, damage * (e.burn && e.charged > 0 ? 2 : 1), guest, 1, source)
}
function arcs(e, n, damage, guest, exclude = [], source) {
  const at = center(e)
  for (const other of targets(at, t.chainRange, [e, ...exclude]).slice(0, n))
    electric(at, other, damage, guest, source)
}
export function elementalHit(e, damage, guest, flags, source) {
  if (flags.thermal) blast(center(e), 3, damage * .6, guest, false, source)
  if (flags.super) arcs(e, 2, damage * .4, guest, [], source)
  if (flags.shock && e.hp > 0) {
    const at = center(e)
    electric({ ...at, y: at.y + 1.6 }, e, damage * .25, guest, source)
  }
}
export function pulse(p, rank, guest) {
  const at = { x: p.x, y: p.y + 1, z: p.z }
  const group = targets(at, t.auraRadius[rank - 1])
  for (const e of group) electric(at, e, t.auraPower[rank - 1], guest)
  if (group.length && active(p, 'tesla')) arcs(group[0], 2, t.auraPower[rank - 1], guest, group)
}
function every(p, key, period) {
  p[key] = ((p[key] || 0) + 1) % period
  return p[key] === 0
}
export function armShot(p, slot, last) {
  const power = p.overload?.[slot] > 0
  if (power) p.overload[slot]--
  const seek = level(p, 'seek'), explosive = level(p, 'blast')
  return {
    power,
    seek: !!seek && every(p, 'seekCount', t.seekEvery[seek - 1]),
    explosive: !!explosive && every(p, 'blastCount', t.explosionEvery[explosive - 1]),
    jackpot: last && active(p, 'jackpot'),
    elements: active(p, 'lord') && every(p, 'lordCount', 10),
  }
}
export function detonateShot(at, b, p) {
  if (b.anti) {
    b.anti = false
    shove(at, 8, -7)
    blast(at, 5, b.damage * 4, b.byGuest)
  }
  if (!b.explosive && !b.jackpot) return
  const fire = b.explosive && active(p, 'napalm')
  b.explosive = b.jackpot = false
  blast(at, t.blastRadius, b.damage * t.blastScale, b.byGuest)
  if (fire) ignite(at, b.damage * .15, b.byGuest)
}
export function bulletEffects(e, p, b, damage) {
  const rank = level(p, 'chainBolt')
  if (rank && every(p, 'boltCount', t.chainEvery[rank - 1])) arcs(e, 3, damage * .65, b.byGuest)
  if (level(p, 'single') && !b.headBlast && b.headshot) {
    b.headBlast = true
    blast(center(e), 3, b.damage * .5, b.byGuest)
  }
  if (b.spent) return
  if (active(p, 'doom')) blast(center(e), 4, b.damage * .3, b.byGuest)
  b.spent = true
  const at = center(e)
  const bounce = level(p, 'bounce'), shards = level(p, 'shards')
  if (bounce || shards) {
    const others = targets(at, t.bounceRange, [e, ...(b.hit || [])])
    if (bounce && others.length) {
      const scale = active(p, 'pool') && b.pierce ? 1 : t.bounce[bounce - 1]
      trace(at, others[0], damage * scale, b.byGuest)
    }
    if (shards) {
      for (const other of others.filter(o => o.hp > 0 && distance(at, o) <= 6).slice(0, t.fragmentCount[shards - 1] + (active(p, 'storm') ? 2 : 0)))
        trace(at, other, damage * t.fragmentScale, b.byGuest, 2)
    }
  }
  detonateShot(at, b, p)
}
