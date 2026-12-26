import { level, magazine, loadTime } from '../balance/perks.js'
import { guns } from '../balance/weapons.js'
import { game } from '../engine/state.js'
import { blocked, clear, move } from '../maps/city.js'
import { tuning } from '../balance/epic.js'
import { inflict } from './elements.js'
import { elementalHit, targets, trace } from './epic.js'
import { onHit } from './effects.js'

export function recruit(p, e, random = Math.random) {
  if (!p || p.hp <= 0 || e.type > 2) return
  const king = level(p, 'king')
  const guaranteed = king && (p.royalKills = (p.royalKills || 0) + 1) % 3 === 0
  if (!guaranteed && !(level(p, 'necro') && random() < .15)) return
  const list = p.raised ??= []
  if (list.length >= (king ? 5 : 3)) return
  list.push({ royal: !!guaranteed, kind: 3 + e.type, x: e.x, z: e.z, y: e.type === 1 ? e.y : 1,
    yaw: 0, wait: .25, flash: 0, life: 15, power: e.power || 12 })
}

function copy(p, guest, dt, units) {
  const u = p.copyUnit ??= { kind: 2, yaw: p.yaw, wait: 0, flash: 0 }
  const x = p.x - 1.6 * Math.cos(p.yaw), z = p.z + 1.6 * Math.sin(p.yaw)
  const free = !blocked(x, z, .35, 1) && clear(p.x, p.z, x, z, .3, 1)
  u.x = free ? x : p.x
  u.z = free ? z : p.z
  u.skin = p.skin || 0
  u.y = p.y + 1.3
  if (free) units.push(u)
  u.flash = Math.max(0, u.flash - dt)
  u.wait -= dt
  if (u.wait > 0) return
  const slot = guest ? game.gear.slot : game.slot
  const gun = guns[slot]
  const enemy = targets(u, 24)[0]
  if (!enemy) { u.wait = .12; return }
  if (u.slot !== slot) { u.slot = slot; u.ammo = magazine(p, gun) }
  u.yaw = Math.atan2(enemy.x - u.x, enemy.z - u.z)
  u.flash = .07
  u.wait = gun.delay / p.rate
  if (--u.ammo <= 0) {
    u.wait += loadTime(p, gun)
    u.ammo = magazine(p, gun)
  }
  const damage = gun.damage * p.damage * tuning.cloneDamage
  trace({ x: u.x, y: u.y, z: u.z }, enemy, damage, guest, 1, 'clone')
  if (enemy.hp > 0) {
    const flags = inflict(enemy, p, damage, guest, Math.random, false, 'clone')
    elementalHit(enemy, damage, guest, flags, 'clone')
  }
}

export function allies(p, guest, dt, units) {
  if (level(p, 'clone')) copy(p, guest, dt, units)
  if (!p.raised?.length) return
  for (const u of [...p.raised]) {
    u.life -= dt
    if (u.life <= 0) {
      p.raised.splice(p.raised.indexOf(u), 1)
      if (level(p, 'king') && p.hp > 0) {
        const hp = p.hp
        p.hp = Math.max(0, hp - 3)
        onHit(p, hp)
      }
      continue
    }
    units.push(u)
    u.flash = Math.max(0, u.flash - dt)
    u.wait -= dt
    if (u.wait > 0 || p.hp <= 0) continue
    const target = targets(u, 20)[0]
    const dest = target || p
    const dx = dest.x - u.x, dz = dest.z - u.z
    const distance = Math.hypot(dx, dz)
    u.yaw = Math.atan2(dx, dz)
    if (distance > (target ? (u.kind === 3 ? 1.6 : 12) : 2)) {
      const step = Math.min(.5, distance) / distance
      move(u, dx * step, dz * step, .4)
      u.wait = .1
    } else if (target) {
      u.wait = .85
      u.flash = .1
      trace({ x: u.x, y: u.y, z: u.z }, target, u.power * 2, guest, 1)
    } else u.wait = .15
  }
}
