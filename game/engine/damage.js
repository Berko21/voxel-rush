import { healPlayer } from '../upgrades/healing.js'
import { recruit } from '../upgrades/allies.js'
import { tuning as t } from '../balance/epic.js'
import { bulletEffects, deathEffects, elementalHit, shove, trace } from '../upgrades/epic.js'
import { active } from '../balance/builds.js'
import { partner, shared, teamHit } from '../upgrades/team.js'
import { inflict } from '../upgrades/elements.js'
import { guns } from '../balance/weapons.js'
import { magazine, bonus, factor, level } from '../balance/perks.js'
import { blockHit, onHit, onKill } from '../upgrades/effects.js'
import { names } from '../balance/enemies.js'
import { crunch, play } from './audio.js'
import { PI, atan2, cos, floor, hypot, max, min, r, sin } from './math.js'
import { game } from './state.js'
import { clear, damageProp, props } from '../maps/city.js'
import { team } from '../multiplayer/team.js'
import { note } from '../ui/dom.js'

export function burst(x, y, z, k, n) {
  for (let i = 0; i < n; i++)
    game.particles.push({
      x,
      y,
      z,
      vx: (r() - 0.5) * 6,
      vy: r() * 4,
      vz: (r() - 0.5) * 6,
      k,
      life: 0.14 + r() * 0.36,
    })
}
export function hitProp(o, amount) {
  if (!damageProp(o, amount)) return
  const car = o.kind === 'car'
  burst(o.x, o.h / 2, o.z, car ? 6 : 2, car ? 22 : 10)
  burst(o.x, o.h / 2, o.z, 7, 8)
  crunch(.22, .24, car ? 420 : 1400)
}
export function blastProps(at, range, damage) {
  for (const o of props) {
    if (!o.hp || Math.abs(o.x - at.x) > range || Math.abs(o.z - at.z) > range) continue
    const y = o.h * .5
    if (hypot(o.x - at.x, o.z - at.z, y - at.y) > range) continue
    // Trace to the near face so the target does not shield itself.
    const dx = at.x - o.x, dz = at.z - o.z
    const f = Math.min(1, 1.02 / max(Math.abs(dx) / o.w, Math.abs(dz) / o.d))
    if (clear(at.x, at.z, o.x + dx*f, o.z + dz*f, 0, at.y, y)) hitProp(o, damage)
  }
}
export function harm(amount, v = game.p, sourceId, projectile = false) {
  const p = v
  if (p.immune > 0 || p.hp <= 0) return false
  const shield = level(p, 'shield') && !p.shieldWait
  const blocked = blockHit(p)
  const mirror = level(p, 'mirror')
  if (projectile && mirror && ((shield && active(p, 'reflect')) || Math.random() < t.mirrorChance[mirror - 1])) {
    const shooter = game.enemies.find(e => e.id === sourceId)
    const from = { x: p.x, y: p.y + 1, z: p.z }
    if (shooter && clear(p.x, p.z, shooter.x, shooter.z, .01, from.y, shooter.y + 1))
      trace(from, shooter, amount, p === game.friend, 1)
    return false
  }
  if (blocked) return false
  const oldHP = p.hp
  let mitigation = factor(p, 'skin') * (level(p, 'speedDemon') ? 1.75 : 1)
  if (p.armor > 0 && active(p, 'armored')) mitigation *= .9
  if (shared(p, 'brothers') && hypot(p.x - partner(p).x, p.z - partner(p).z) <= 6) mitigation *= .85
  if (mitigation !== 1) amount = Math.max(1, Math.round(amount * mitigation))
  let spent = min(amount, p.armor)
  p.armor -= spent
  const reactive = level(p, 'reactive')
  if (spent > 0 && !p.armor && reactive) shove({ x: p.x, y: p.y + 1, z: p.z }, t.knockRadius[reactive - 1], 2.6)
  p.hp = max(0, p.hp - (amount - spent))
  p.immune = 0.38
  onHit(p, oldHP)
  if (sourceId != null && level(p, 'thorns')) {
    const source = game.enemies.find(e => e.id === sourceId)
    if (source) passiveHit(source, min(amount, oldHP + spent) * bonus(p, 'thorns') / 100, p === game.friend)
  }
  if (v === game.hero) game.hurt = 0.42
  game.shake = 0.12
  play(spent ? 420 : 113, 0.22, 0.14, 'sawtooth', 42)
  crunch(0.23, 0.32, spent ? 3500 : 620)
  return true
}
export function kill(e, byGuest, direct = false) {
  const index = game.enemies.indexOf(e)
  if (index < 0) return
  game.enemies.splice(index, 1)
  game.kills++
  let t = e.type,
    value = [100, 175, 300, 1500, 1500, 1500, 1500][t]
  if (t > 2) game.bossKills++
  if (game.event === 'gold' || (game.event === 'elite' && e.id % 3 === 1)) value = min(300, value * 2)
  game.points += value
  const v = byGuest ? game.friend : game.hero
  v.frags = (v.frags || 0) + 1
  onKill(v)
  if (game.event === 'vampire') healPlayer(v, 5)
  recruit(v, e)
  deathEffects(e, v, byGuest, direct)
  note('+' + value + ' · ' + names[t], 0.82)
  burst(e.x, e.y + 0.75, e.z, t === 1 ? 6 : 4, t > 2 ? 30 : 11)
  if (t === 1) crunch(0.26, 0.29, 1700)
  let chance = r()
  const drop = (.22 + bonus(v, 'drop') / 100) * (game.event === 'gold' ? 2 : 1)
  if (chance < drop) {
    chance *= .22 / drop
    const k = chance < 0.046 ? 2 : chance < 0.109 ? 0 : 1
    for (let i = 0; i <= level(v, 'gold'); i++) {
      if (k === 0 && game.loot.filter(o => o.k === 0).length >= 4) break
      if (k === 2 && !team().some(p => p.grenades < 4)) break
      game.loot.push({ x: e.x + i * .35, z: e.z, k, life: 30 })
    }
  }
  play(t > 2 ? 220 : 760, t > 2 ? 0.6 : 0.14, 0.065, 'triangle', t > 2 ? 800 : 190)
}
export function passiveHit(e, damage, byGuest) {
  if (e.hp <= 0 || !game.enemies.includes(e)) return
  e.hp -= damage
  e.blink = .07
  if (e.hp <= 0) kill(e, byGuest)
}

export function strike(e, damage, x, y, z, head = false, byGuest = false, bullet = null) {
  if (!game.enemies.includes(e)) return
  const p = byGuest ? game.friend : game.hero
  if (bullet) {
    bullet.headshot = head
    const distance = hypot(x - (bullet.x0 ?? p.x), z - (bullet.z0 ?? p.z))
    if (distance <= 5) damage *= factor(p, 'close')
    if (distance > 20) damage *= factor(p, 'far')
    if (bullet.slot >= 2) damage *= factor(p, 'cowboy')
    if (head && bullet.crit && active(p, 'eagle')) damage *= 1.5
    if (e.type >= 3 && level(p, 'hunt') && (p.hunts = (p.hunts || 0) + 1) % 10 === 0) damage *= 2
    damage *= teamHit(p, e, head)
  }
  if (e.type >= 3) {
    damage *= factor(p, 'boss')
    if (active(p, 'slayer')) damage *= 1.2
    if (shared(p, 'hunters')) damage *= 1.2
  }
  else if (level(p, 'execute') && e.hp < e.max * bonus(p, 'execute') / 100) damage = e.hp
  damage *= head ? 1.65 * factor(p, 'head') : 1
  e.hp -= damage
  const flags = bullet && e.hp > 0 && inflict(e, p, damage, byGuest, Math.random, bullet.elements)
  if (e.hp <= 0 && head && bullet && guns[bullet.slot]) {
    const ammo = (byGuest ? game.gear : game).ammo[bullet.slot]
    const size = magazine(p, guns[bullet.slot])
    const refund = t.headRefund[level(p, 'headhunter') - 1] || 0
    ammo[0] = min(size, ammo[0] + Math.ceil(size * refund) + Number(active(p, 'marksman')))
  }
  e.blink = 0.11
  if (byGuest) game.room.hits = (game.room.hits || 0) + 1
  else game.hit = 0.15
  if (e.type === 1) {
    burst(x, y, z, 0, 7)
    play(1300, 0.07, 0.044, 'square', 550)
  } else {
    burst(x, y, z, 4, 7)
    burst(x, y, z, 5, 5)
    crunch(0.125, 0.45, 1100)
    play(head ? 285 : 185, 0.09, 0.098, 'triangle', 57)
    game.stains.push({
      x: e.x + (r() - 0.5) * 0.53,
      z: e.z + (r() - 0.5) * 0.53,
      life: 16,
      k: floor(r() * 3),
      angle: r() * 6.28,
      size: 0.75 + r() * 0.83,
    })
    if (game.stains.length > 52) game.stains.shift()
  }
  if (e.hp <= 0) kill(e, byGuest, true)
  else if (flags) elementalHit(e, damage, byGuest, flags)
  if (bullet) bulletEffects(e, p, bullet, damage)
}
export function area(x, z, rad, damage, push = false, sourceId) {
  for (const v of team()) {
    const d = hypot(v.x - x, v.z - z)
    if (d > rad || !clear(x, z, v.x, v.z, 0.03, 0.8, 1 + v.y)) continue
    if (harm(damage, v, sourceId) && push) {
      const a = d > 0.01 ? atan2(v.x - x, v.z - z) : v.yaw + PI
      v.kx = sin(a) * 22
      v.kz = cos(a) * 22
      v.vy = 6
      v.sync++
    }
  }
}
