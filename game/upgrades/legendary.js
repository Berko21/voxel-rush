import { tuning as t } from '../balance/epic.js'
import { active } from '../balance/builds.js'
import { level } from '../balance/perks.js'
import { game } from '../engine/state.js'
import { team } from '../multiplayer/team.js'
import { blast, center, ignite, targets, trace } from './epic.js'

const near = (p, e, r) => Math.hypot(p.x - e.x, p.z - e.z) <= r
export function cluster(enemies) {
  let best, high = 0
  for (const e of enemies) {
    const count = enemies.filter(o => near(e, o, t.orbitRadius)).length
    if (count > high) { best = e; high = count }
  }
  return best
}
function due(p, key, dt, seconds) {
  if (!level(p, key)) return false
  const name = key + 'Clock'
  p[name] = (p[name] ?? seconds) - dt
  if (p[name] > 1e-8 || !game.enemies.length) return false
  p[name] = seconds
  return true
}
export function worldTick(dt) {
  let scale = 1
  game.freeze = false
  game.haste = false
  for (const p of team()) {
    if (p.hp <= 0) continue
    const guest = p === game.friend
    if (level(p, 'timeLord')) {
      p.timeCycle = (p.timeCycle || 0) + dt
      if (p.timeCycle >= 20 - 1e-8) {
        p.timeCycle = Math.max(0, p.timeCycle - 20)
        p.timeStarted = true
      }
      if (p.timeStarted && p.timeCycle < 4 - 1e-8) game.freeze = true
      else game.haste = true
    }
    if (p.slowTime > 0 && level(p, 'slow')) scale = .3
    if (p.reborn) {
      p.reborn = false
      blast({ x: p.x, y: 1, z: p.z }, 6, 300 * p.damage, guest)
    }
    if (due(p, 'emp', dt, 20)) {
      for (const e of game.enemies)
        if (e.type < 3 && near(p, e, 12)) e.stunned = 2
      game.bullets = game.bullets.filter(b => !((b.enemy || b.stone) && near(p, b, 12)))
    }
    if (due(p, 'orbit', dt, 25)) {
      const target = cluster(game.enemies)
      const at = center(target)
      blast(at, t.orbitRadius, t.orbitDamage * p.damage, guest, true)
      if (active(p, 'world')) ignite(at, 45 * p.damage, guest, true)
    }
    if (due(p, 'satellite', dt, 15)) {
      p.laserTicks = t.satelliteTicks
      p.laserWait = 0
    }
    if (level(p, 'satellite') && p.laserTicks > 0 && (p.laserWait -= dt) <= 0) {
      p.laserWait += .25
      p.laserTicks--
      const e = game.enemies.reduce((a, b) => !a || a.hp < b.hp ? b : a, null)
      if (e) trace({ x: e.x, y: 14, z: e.z }, e, t.satelliteDamage / t.satelliteTicks * p.damage, guest, 1)
    }
  }
  return scale
}
export function dragonWave(p, yaw) {
  const at = { x: p.x, y: p.y + 1.55, z: p.z }
  for (const e of targets(at, 14)) {
    const angle = Math.atan2(e.x - p.x, e.z - p.z)
    if (Math.cos(angle - yaw) < .8) continue
    e.burn = { ticks: 3, damage: 14 * p.damage, byGuest: p === game.friend, in: 1 }
    trace(at, e, 55 * p.damage, p === game.friend, 2)
  }
}
