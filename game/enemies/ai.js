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
  e.wait -= e.neuro > 0 ? dt * .7 : dt
  e.blink -= dt
  e.swing = max(0, e.swing - dt)
  let visible = d < 26 && clear(e.x, e.z, game.p.x, game.p.z, 0.04, t === 1 ? e.y : 1, 1 + game.p.y)
  if (t > 2) {
    bossTick(e, dt, d, a, visible)
    return
  }
  const step = dt * pace
  if (t === 2) {
    if (e.state === 'aim') {
      e.time -= dt
      if (e.time <= 0) {
        shootAt(e, 1.14, 11.6 + min(3, game.stage * 0.12), e.power)
        e.state = 'walk'
        e.wait = 1.32 + r() * 0.44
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
    if (visible && d < 17 && e.wait <= 0) {
      aimAt(e, a)
      e.state = 'aim'
      e.time = 0.87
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
    if (e.wait <= 0 && visible && d < 20) {
      const dy = game.p.y + 1 - e.y,
        spd = (8.3 + min(7, game.stage * 0.48)) / hypot(d, dy)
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
      e.wait = max(1.13, 2.35 - game.stage * 0.086)
      play(690, 0.23, 0.037, 'sawtooth', 170)
    }
  } else if (d < (t === 2 ? 1.85 : 1.48) && visible) {
    if (e.wait <= 0 && game.p.y < 0.9) {
      harm(e.power, game.p, e.id)
      e.wait = t === 2 ? 1.43 : 1.08
      e.swing = 0.24
    }
  } else steer(e, game.p, step)
}
