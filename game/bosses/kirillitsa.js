import { sweep } from '../balance/enemies.js'
import { aimAt, shootAt } from '../enemies/attacks.js'
import { steer } from '../enemies/navigation.js'
import { crunch, play } from '../engine/audio.js'
import { ceil, clamp, r } from '../engine/math.js'
import { game } from '../engine/state.js'
import { note } from '../ui/dom.js'

export function kirillitsa(e, dt, d, a, visible) {
  if (e.state === 'jetWarn' || e.state === 'jet') {
    if (e.state === 'jetWarn') {
      if (e.time <= 0) {
        e.state = 'jet'
        e.time = 0.66
        e.next = 0
        crunch(0.7, 0.24, 4500)
      }
    } else {
      if ((e.next -= dt) <= 0) {
        shootAt(e, 1.58, 19.2, ceil(e.power * 0.48), true)
        e.next += 0.048
      }
      if (e.time <= 0) {
        e.state = 'recover'
        e.time = 0.65
        e.wait = 1.4
      }
    }
    return
  }
  e.water = (e.water ?? 3.7) - dt
  if (e.water <= 0 && visible && d < 19) {
    e.state = 'jetWarn'
    aimAt(e, a)
    e.time = 0.83
    e.water = 5.1 + r() * 2.7
    note('Струя · Шаг в сторону!', 0.92)
    play(360, 0.54, 0.08, 'triangle', 950)
    return
  }
  if (d < 3.42 && visible) {
    e.state = 'swing'
    e.time = clamp((sweep - d) / 5.7 + 0.24, 0.45, 0.79)
    e.aim = a
    play(495, e.time, 0.12, 'triangle', 1140)
    play(460, 0.25, 0.07, 'triangle', 275)
  } else steer(e, game.p, dt, d > 3.6 ? 1.59 : 1)
}
