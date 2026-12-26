import { allies } from './allies.js'
import { active } from '../balance/builds.js'
import { tuning as t } from '../balance/epic.js'
import { level } from '../balance/perks.js'
import { game } from '../engine/state.js'
import { blocked, clear } from '../maps/city.js'
import { team } from '../multiplayer/team.js'
import { pulse, targets, trace } from './epic.js'

function fire(unit, rank, owner, guest, dt) {
  const drone = unit.kind === 0
  unit.flash = Math.max(0, unit.flash - dt)
  unit.wait -= dt
  if (unit.wait > 0) return
  const enemy = targets(unit, drone ? t.droneRange[rank - 1] : t.turretRange)[0]
  if (!enemy) {
    unit.wait = .14
    return
  }
  unit.yaw = Math.atan2(enemy.x - unit.x, enemy.z - unit.z)
  unit.wait = (drone ? t.droneDelay : t.turretDelay) / (active(owner, 'auto') ? 1.3 : 1)
  unit.flash = .09
  const damage = unit.wing ? t.armyDamage : (drone ? t.droneDamage : t.turretDamage)[rank - 1]
  if (drone && active(owner, 'cryo')) enemy.frozen = 2
  const { x, y, z } = unit
  trace({ x, y, z }, enemy, damage * owner.damage * (drone && active(owner, 'swarm') ? 1.5 : 1), guest, drone ? 1 : 2)
}

export function supportTick(dt) {
  const units = game.helpers = []
  for (const p of team()) {
    if (p.hp <= 0) continue
    const guest = p === game.friend
    allies(p, guest, dt, units)
    const drone = level(p, 'drone'), turret = level(p, 'turret'), aura = level(p, 'aura')
    if (drone) {
      const unit = p.droneUnit ??= { kind: 0, yaw: p.yaw, wait: 0, flash: 0 }
      const side = guest ? -1 : 1
      const x = p.x + side * Math.cos(p.yaw) * 1.45, z = p.z - side * Math.sin(p.yaw) * 1.45
      unit.y = p.y + 2.16 + Math.sin(game.elapsed * 3.6) * .09
      const free = !blocked(x, z, .28, unit.y) && clear(p.x, p.z, x, z, .22, unit.y)
      unit.x = free ? x : p.x
      unit.z = free ? z : p.z
      units.push(unit)
      fire(unit, drone, p, guest, dt)
    }
    if (level(p, 'army')) {
      p.wing ??= [0, 1, 2].map(i => ({ kind: 0, wing: true, yaw: p.yaw, wait: i * .18, flash: 0 }))
      for (const [i, u] of p.wing.entries()) {
        const angle = game.elapsed * .8 + i * Math.PI * 2 / 3
        const x = p.x + Math.sin(angle) * 1.8, z = p.z + Math.cos(angle) * 1.8
        u.y = p.y + 2.85 + .15 * Math.sin(angle)
        const free = !blocked(x, z, .3, u.y) && clear(p.x, p.z, x, z, .24, u.y)
        u.x = free ? x : p.x + Math.sin(angle) * .25
        u.z = free ? z : p.z + Math.cos(angle) * .25
        units.push(u)
        fire(u, 1, p, guest, dt)
      }
    }
    if (turret) {
      p.turretWait = Math.max(0, (p.turretWait || 0) - dt)
      if (p.turretUnit && (p.turretUnit.life -= dt) <= 0) p.turretUnit = null
      if (!p.turretWait && p.y < .1 && game.enemies.length) {
        p.turretUnit = { kind: 1, x: p.x, y: .91, z: p.z, yaw: p.yaw, wait: 0, life: t.turretLife, flash: 0 }
        p.turretWait = t.turretCooldown[turret - 1]
      }
      if (p.turretUnit) {
        units.push(p.turretUnit)
        fire(p.turretUnit, turret, p, guest, dt)
      }
    }
    if (aura) {
      p.auraWait = (p.auraWait ?? 2) - dt
      if (p.auraWait <= 0) {
        pulse(p, aura, guest)
        p.auraWait = 2
      }
    }
  }
}

// Snapshots contain only visible transforms, never timers or targeting state.
const q = n => Math.round(n * 100) / 100
const point = v => [q(v.x), q(v.y), q(v.z)]
export function visuals() {
  return {
    support: game.helpers?.length ? game.helpers.map(u => [u.kind, ...point(u), q(u.yaw), +(u.flash > 0), ...(u.kind === 2 ? [u.skin] : [])]) : undefined,
    trails: game.rays?.length ? game.rays.slice(-8).map(r => [...point(r.from), ...point(r.to), r.color]) : undefined,
    fields: game.zones?.length ? game.zones.map(z => [q(z.x), q(z.z), z.range, +!!z.laser]) : undefined,
  }
}
export function readVisuals(s) {
  game.helpers = (s.support || []).slice(0, 22).map(([kind, x, y, z, yaw, flash, skin]) => ({ kind, x, y, z, yaw, flash, skin }))
  game.rays = (s.trails || []).slice(-8).map(([x, y, z, a, b, c, color]) =>
    ({ from: { x, y, z }, to: { x: a, y: b, z: c }, color, life: .14 }))
  game.zones = (s.fields || []).slice(0, t.zoneLimit).map(([x, z, range, laser]) => ({ x, z, range, laser }))
}
export function clearVisuals() {
  game.rays = []
  game.zones = []
  game.detonations = []
  game.helpers = []
}
