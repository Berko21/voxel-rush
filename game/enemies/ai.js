import { bomber, fuseTime, bossPace } from '../balance/events.js'
import { bossTick } from '../bosses/shared.js'
import { aimAt, shootAt } from './attacks.js'
import { steer } from './navigation.js'
import { play } from '../engine/audio.js'
import { harm } from '../engine/damage.js'
import { atan2, hypot, max, min, r, sin } from '../engine/math.js'
import { game } from '../engine/state.js'
import { clear, move } from '../maps/city.js'

export function enemyTick(e, dt, pace = 1) {
  const dx = game.p.x - e.x,
    dz = game.p.z - e.z,
    d = hypot(dx, dz) || 0.001,
    t = e.type,
    a = atan2(dx, dz)
  if (t > 2) dt *= bossPace
  const attack = t === 2 && game.event === 'overdrive' ? 2 * dt : dt
  e.wait -= e.neuro > 0 ? attack * .7 : attack
  e.blink -= dt
  e.swing = max(0, e.swing - dt)
  let visible = d < (t === 1 ? 40 : t === 2 ? 34 : 26) && clear(e.x, e.z, game.p.x, game.p.z, 0.04, t === 1 ? e.y : game.event === 'tiny' ? .5 : 1, 1 + game.p.y)
  if (t > 2) {
    bossTick(e, dt, d, a, visible)
    return
  }
  const step = dt * pace
  if (game.event === 'jackpot' && e.id === 1) {
    // Circle obstacles instead of running against the same wall.
    for (const turn of [0, .8, -.8, 1.6, -1.6, 2.4, -2.4, Math.PI]) {
      const angle = a + turn
      const x = -sin(angle), z = -Math.cos(angle)
      if (!clear(e.x,e.z,e.x+x,e.z+z,.4)) continue
      move(e,x*step*e.speed,z*step*e.speed,.38)
      break
    }
    return
  }
  if (game.event === 'kamikaze' && bomber(e.id)) {
    if (e.state === 'fuse') return
    if (visible && d <= 3) {
      e.state = 'fuse'
      e.time = fuseTime
      e.aim = a
    } else steer(e,game.p,step)
    return
  }
  if (t === 2) {
    if (e.state === 'aim') {
      e.time -= attack
      if (e.time <= 0) {
        shootAt(e, game.event === 'tiny' ? .57 : 1.14, 13.9 + min(3.6, game.stage * .144), e.power)
        e.state = 'walk'
        e.wait = .82 + r() * 0.44
        e.swing = 0.16
        play(510, 0.21, 0.071, 'sawtooth', 88)
      }
      return
    }
    if (!visible || d > 11) steer(e, game.p, step)
    else {
      const strafe = sin(e.phase + game.elapsed * 1.7) * 1.82,
        back = d < 5 ? -2.4 : 0
      move(e, (step * (dx * back + dz * strafe)) / d, (step * (dz * back - dx * strafe)) / d, 0.42)
    }
    if (visible && e.wait <= 0) {
      aimAt(e, a)
      e.state = 'aim'
      e.time = .37
      play(600, 0.14, 0.04, 'triangle', 900)
    }
    return
  }
  if (t === 1) {
    e.y = 3.14 + 0.43 * sin(game.elapsed * 1.8 + e.phase)
    if (!visible || d > 9.4) steer(e, game.p, step)
    else {
      const dir = d < 5 ? -1 : 0,
        drift = sin(game.elapsed * 0.9 + e.phase) * 1.8
      move(
        e,
        step * ((dx / d) * dir * e.speed + (dz / d) * drift),
        step * ((dz / d) * dir * e.speed - (dx / d) * drift),
        0.49,
      )
    }
    if (e.wait <= 0 && visible) {
      const dy = game.p.y + 1 - e.y,
        spd = (10 + min(8, game.stage * 0.56)) / hypot(d, dy)
      game.bullets.push({
        x: e.x,
        z: e.z,
        y: e.y,
        vx: dx * spd,
        vy: dy * spd,
        vz: dz * spd,
        age: 0,
        enemy: true,
        sourceId: e.id,
        damage: e.power,
      })
      e.wait = max(.94, 1.96 - game.stage * .072)
      play(690, 0.23, 0.037, 'sawtooth', 170)
    }
  } else if (d < (t === 2 ? 1.85 : 1.48) && visible) {
    if (e.wait <= 0 && game.p.y < 0.9) {
      harm(e.power, game.p, e.id)
      e.wait = .9
      e.swing = 0.24
    }
  } else steer(e, game.p, step)
}
