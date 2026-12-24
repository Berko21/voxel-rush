import { radius } from '../balance/enemies.js'
import { aimAt } from '../enemies/attacks.js'
import { steer } from '../enemies/navigation.js'
import { crunch, play } from '../engine/audio.js'
import { burst, harm } from '../engine/damage.js'
import { clamp, cos, sin } from '../engine/math.js'
import { game } from '../engine/state.js'
import { blocked, clear } from '../maps/city.js'
import { note } from '../ui/dom.js'

export function ernarius(e, dt, d, a, visible) {
  const t = e.type
  if (e.state === 'dashWarn') {
    if (e.time <= 0) {
      e.state = 'dash'
      e.time = 0.59
      play(220, 0.43, 0.16, 'sawtooth', 55)
      crunch(0.45, 0.3)
    }
    return
  }
  if (e.state === 'dash') {
    if (d < 2 && visible) {
      harm(e.power + 9, game.p, e.id)
      e.time = 0
    }
    let x = sin(e.aim) * dt * 19,
      z = cos(e.aim) * dt * 19
    if (blocked(e.x + x, e.z + z, radius[t])) e.time = 0
    else {
      e.x += x
      e.z += z
    }
    if (e.time <= 0) {
      e.state = 'lift'
      e.time = 1.35
      aimAt(e, a)
      crunch(0.45, 0.44)
      burst(e.x + sin(a), 0.25, e.z + cos(a), 2, 20)
      note('Глыба · Выйди из круга!', 1.42)
    }
    return
  }
  if (e.state === 'lift') {
    if (e.time > 0.72) aimAt(e, a)
    if (e.time <= 0) {
      const x = e.x + sin(e.aim) * 1.16,
        z = e.z + cos(e.aim) * 1.16
      game.bullets.push({
        stone: true,
        sourceId: e.id,
        x,
        z,
        y: 3.98,
        x0: x,
        z0: z,
        tx: e.tx,
        tz: e.tz,
        duration: clamp(d / 16.8, .425, 1.06),
        age: 0,
        damage: e.power + 5,
      })
      play(182, 0.39, 0.13, 'sawtooth', 47)
      e.state = 'recover'
      e.time = 0.91
      e.wait = 2.5
    }
    return
  }
  if (d <= 16 && visible && e.wait <= 0 && clear(e.x, e.z, game.p.x, game.p.z, radius[t])) {
    e.state = 'dashWarn'
    e.aim = a
    e.time = 0.81
    play(87, 0.6, 0.11, 'sawtooth', 310)
    note('Рывок · Уходи в сторону!', 0.85)
  } else if (d < 2.2 && visible) {
    e.state = 'swing'
    e.time = 0.33
    e.aim = a
    play(85, 0.25, 0.07, 'triangle', 275)
  } else steer(e, game.p, dt, 1)
}
