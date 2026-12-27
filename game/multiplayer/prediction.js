import { shotPulse } from '../assets/shooting.js'
import { bossPace } from '../balance/events.js'
import { active } from '../balance/builds.js'
import { guns } from '../balance/weapons.js'
import { bang } from '../engine/audio.js'
import { clamp, hypot, max, min } from '../engine/math.js'
import { game } from '../engine/state.js'

// Smooth uneven snapshot delivery, with a hard stop on stale movement.
export function trackInterval(q, interval) {
  if (!(interval > 0 && interval < .36)) {
    q.ahead = .145
    q.spacing = q.jitter = 0
    return
  }
  const previous = q.spacing || interval
  q.spacing = previous * .8 + interval * .2
  q.jitter = (q.jitter || 0) * .8 + Math.abs(interval - previous) * .2
  q.ahead = clamp(1.6 * q.spacing + 2 * q.jitter, .09, .22)
}

export function predict(dt) {
  game.kick = max(0, game.kick - dt * 8)
  game.cool -= dt
  game.throwWait -= dt
  game.weaponDelay = max(0, game.weaponDelay - dt)
  game.reloading = max(0, game.reloading - dt)
  if (
    (game.trigger || game.room.flash) &&
    (game.p.hp > 0 || game.p.down > 0) &&
    !game.reloading &&
    game.cool <= 0 &&
    game.ammo[game.slot][0] > 0
  ) {
    game.kick = 1
    shotPulse()
    bang()
    game.cool = guns[game.slot].delay / game.p.rate / (game.event === 'overdrive' && !game.rest ? 2 : 1) / (game.p.freeTime > 0 && active(game.p, 'frenzy') ? 1.5 : 1)
  }
  game.room.flash = false
  if (performance.now() - game.room.lastRemote > (game.room.ahead ?? .145) * 1000) return
  // Cosmetic timers on the remote avatar never affect local equipment.
  const actor = game.friend
  if (actor.kick > 0) actor.kick = max(0,actor.kick-8*dt)
  if (actor.reloading > 0) actor.reloading = max(0,actor.reloading-dt)
  if (actor.throwWait > 0) actor.throwWait = max(0,actor.throwWait-dt)
  for (const v of [game.friend, ...game.enemies]) {
    if (!v.smooth) continue
    const f = 1 - Math.exp(-dt / v.smooth)
    for (const k of ['x', 'y', 'z']) {
      v.goal[k] += v.vel[k] * dt
      v[k] += (v.goal[k] - v[k]) * f
    }
    if (v.time > 0) v.time = max(0, v.time - dt * (v.type > 2 ? bossPace : v.type === 2 && game.event === 'overdrive' ? 2 : 1))
    if (v.blink > 0) v.blink = max(0, v.blink - dt)
  }
  for (const list of [game.bullets, game.bombs, game.particles]) for (const b of list) {
    if (b.stone) {
      b.age += dt
      const f = min(1, b.age / b.duration)
      b.x = b.x0 + (b.tx - b.x0) * f
      b.z = b.z0 + (b.tz - b.z0) * f
      b.y = 3.56 * (1 - f) + 0.42 + 10 * f * (1 - f)
    } else {
      b.x += b.vx * dt
      b.y += b.vy * dt
      b.z += b.vz * dt
      if (b.life != null) b.life = max(0, b.life - dt)
    }
  }
  for (const ring of game.rings) ring.radius += dt * (ring.high ? 9 : 7.7)
}
export function smoothActor(v, old, interval) {
  if (!old || interval <= 0 || interval > 0.36 || hypot(v.x - old.x, v.z - old.z) > 5) return v
  const raw = { x: v.x, y: v.y, z: v.z },
    goal = { ...raw },
    vel = {}
  for (const k of ['x', 'y', 'z']) {
    vel[k] = clamp((v[k] - (old.raw || old)[k]) / interval, -20, 20)
    v[k] = old[k]
  }
  return Object.assign(v, { raw, goal, vel, smooth: clamp(interval * 0.44, 0.016, 0.05) })
}
