import { bonus, factor, level } from '../balance/perks.js'
import { blockHit, onHit, onKill } from '../upgrades/effects.js'
import { names } from '../balance/enemies.js'
import { crunch, play } from './audio.js'
import { PI, atan2, cos, floor, hypot, max, min, r, sin } from './math.js'
import { game } from './state.js'
import { clear } from '../maps/city.js'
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
export function harm(amount, v = game.p) {
  const p = v
  if (p.immune > 0 || p.hp <= 0 || blockHit(p)) return false
  const oldHP = p.hp
  if (level(p, 'skin')) amount = Math.max(1, Math.round(amount * factor(p, 'skin')))
  let spent = min(amount, p.armor)
  p.armor -= spent
  p.hp = max(0, p.hp - (amount - spent))
  p.immune = 0.38
  onHit(p, oldHP)
  if (v === game.hero) game.hurt = 0.42
  game.shake = 0.12
  play(spent ? 420 : 113, 0.22, 0.14, 'sawtooth', 42)
  crunch(0.23, 0.32, spent ? 3500 : 620)
  return true
}
export function kill(e, byGuest) {
  game.enemies.splice(game.enemies.indexOf(e), 1)
  game.kills++
  let t = e.type,
    value = [100, 175, 300, 1500, 1500, 1500, 1500][t]
  if (t > 2) game.bossKills++
  game.points += value
  const v = byGuest ? game.friend : game.hero
  onKill(v)
  note('+' + value + ' · ' + names[t], 0.82)
  burst(e.x, e.y + 0.75, e.z, t === 1 ? 6 : 4, t > 2 ? 30 : 11)
  if (t === 1) crunch(0.26, 0.29, 1700)
  let chance = r()
  const drop = .22 + bonus(v, 'drop') / 100
  if (chance < drop) {
    chance *= .22 / drop
    const k = chance < 0.046 ? 2 : chance < 0.109 ? 0 : 1
    if (
      (k !== 0 || game.loot.filter((o) => o.k === 0).length < 4) &&
      (k !== 2 || team().some((v) => v.grenades < 4))
    )
      game.loot.push({ x: e.x, z: e.z, k, life: 30 })
  }
  play(t > 2 ? 220 : 760, t > 2 ? 0.6 : 0.14, 0.065, 'triangle', t > 2 ? 800 : 190)
}
export function strike(e, damage, x, y, z, head = false, byGuest = false) {
  if (!game.enemies.includes(e)) return
  const p = byGuest ? game.friend : game.hero
  if (e.type >= 3) damage *= factor(p, 'boss')
  else if (level(p, 'execute') && e.hp < e.max * bonus(p, 'execute') / 100) damage = e.hp
  e.hp -= damage * (head ? 1.65 * factor(p, 'head') : 1)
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
  if (e.hp <= 0) kill(e, byGuest)
}
export function area(x, z, rad, damage, push = false) {
  for (const v of team()) {
    const d = hypot(v.x - x, v.z - z)
    if (d > rad || !clear(x, z, v.x, v.z, 0.03, 0.8, 1 + v.y)) continue
    if (harm(damage, v) && push) {
      const a = d > 0.01 ? atan2(v.x - x, v.z - z) : v.yaw + PI
      v.kx = sin(a) * 22
      v.kz = cos(a) * 22
      v.vy = 6
      v.sync++
    }
  }
}
