import { wallContact } from '../engine/wall-marks.js'
import { bodyScale } from '../balance/events.js'
import { detonateShot } from '../upgrades/epic.js'
import { blast, scale } from '../balance/enemies.js'
import { crunch } from '../engine/audio.js'
import { area, burst, harm, strike } from '../engine/damage.js'
import { abs, ceil, hypot, min } from '../engine/math.js'
import { game } from '../engine/state.js'
import { blocked } from '../maps/city.js'
import { team } from '../multiplayer/team.js'

// Bound hit compensation to 220 ms. Geometry still blocks projectiles.
export function pastPosition(e, time) {
  const path = e.history
  if (!path?.length || time >= path[path.length - 1].t) return e
  let i = path.length - 1
  while (i > 0 && path[i].t > time) i--
  return path[i]
}
export function updateBullet(b, dt) {
  if (b.stone) return stoneTick(b, dt)
  b.age += dt
  const steps = ceil((hypot(b.vx, b.vy, b.vz) * dt) / 0.21)
  const rewind = b.delay > 0 ? new Map(game.enemies.map(e => [e, pastPosition(e, game.elapsed - b.delay)])) : null
  for (let j = 0; j < steps; j++) {
    b.x += (b.vx * dt) / steps
    b.y += (b.vy * dt) / steps
    b.z += (b.vz * dt) / steps
    if (b.y < 0 || b.y > 22 || blocked(b.x, b.z, 0, b.y)) {
      if (b.cursed) missed(b)
      if (!b.enemy && (b.anti || b.explosive || b.jackpot)) {
        const at = { x: b.x - b.vx * dt / steps, y: b.y - b.vy * dt / steps, z: b.z - b.vz * dt / steps }
        detonateShot(at, b, b.byGuest ? game.friend : game.hero)
      }
      if (!b.enemy && b.y <= 22) {
        // Emit just outside the surface so the wall cannot hide the impact.
        const f = dt / steps
        wallContact(b, f)
        const x = b.x-b.vx*f, y = Math.max(.045,b.y-b.vy*f), z = b.z-b.vz*f
        burst(x,y,z,2,2)
        burst(x,y,z,10,4)
        for (let i = game.particles.length-4; i < game.particles.length; i++) {
          const v = game.particles[i]
          v.vx -= b.vx*f*12
          v.vz -= b.vz*f*12
          v.life *= .6
        }
      } else burst(b.x, b.y, b.z, 2, 3)
      return false
    }
    if (b.enemy) {
      for (const v of team())
        if (
          v.hp > 0 &&
          abs(b.y - v.y - 0.9) < 1 &&
          hypot(b.x - v.x, b.z - v.z) < (b.water ? 0.62 : 0.53)
        ) {
          harm(b.damage, v, b.sourceId, true)
          return false
        }
      continue
    }
    for (let i = 0; i < game.enemies.length; i++) {
      const e = game.enemies[i],
        at = rewind?.get(e) || e
      if (b.hit?.includes(e)) continue
      const t = e.type,
        fly = t === 1,
        size = bodyScale(game.event, t),
        h = size * scale[t] * (t >= 3 ? 2.64 : 1.99)
      if (
        (fly ? abs(b.y - at.y) > size * .58 : b.y < at.y || b.y > at.y + h) ||
        hypot(b.x - at.x, b.z - at.z) > size * (fly ? 0.9 : t === 3 ? 1.46 : t === 6 ? 1.35 : scale[t] * 0.56)
      )
        continue
      b.cursed = false
      strike(e, b.damage, b.x, b.y, b.z, !fly && b.y - at.y > h * 0.73, b.byGuest, b)
      if (!b.pierce) return false
      b.pierce--
      ;(b.hit ??= []).push(e)
      i = -1 // Secondary hits may also have removed earlier targets.
    }
  }
  if (b.age >= 5 && b.cursed) missed(b)
  return b.age < 5
}
function missed(b) {
  const p = b.byGuest ? game.friend : game.hero
  p.hp = Math.max(0, p.hp - 1)
  b.cursed = false
}
export function stoneTick(b, dt) {
  const n = ceil(dt * 32)
  for (let i = 0; i < n; i++) {
    b.age += dt / n
    const v = min(1, b.age / b.duration)
    b.x = b.x0 + (b.tx - b.x0) * v
    b.z = b.z0 + (b.tz - b.z0) * v
    b.y = 3.56 * (1 - v) + 0.42 + 10 * v * (1 - v)
    if (v >= 1 || blocked(b.x, b.z, 0.22, b.y)) {
      burst(b.x, b.y, b.z, 2, 29)
      crunch(0.4, 0.48)
      game.shake = 0.18
      area(b.x, b.z, blast, b.damage, false, b.sourceId)
      return false
    }
  }
  return true
}
