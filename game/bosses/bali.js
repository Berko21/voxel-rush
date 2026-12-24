import { landing, radius } from '../balance/enemies.js'
import { steer } from '../enemies/navigation.js'
import { crunch, play } from '../engine/audio.js'
import { area, burst } from '../engine/damage.js'
import { PI, clamp, cos, max, min, sin } from '../engine/math.js'
import { game } from '../engine/state.js'
import { blocked, clear } from '../maps/city.js'
import { note } from '../ui/dom.js'

export function leapProgress(time) {
  const phase = clamp(1 - time / 1.15, 0, 1)
  return max(0, (phase - .22) / .78)
}

export function bali(e, dt, d, a, visible) {
  const t = e.type
  if (e.state === 'leap') {
    const v = leapProgress(e.time)
    e.y = sin(v * PI) * 3.69
    e.x = e.fromX + (e.tx - e.fromX) * v
    e.z = e.fromZ + (e.tz - e.fromZ) * v
    if (e.time <= 0) {
      e.y = 0
      area(e.x, e.z, landing, e.power, true, e.id)
      burst(e.x, 0.28, e.z, 2, 32)
      play(135, 0.52, 0.24, 'sawtooth', 24)
      crunch(0.44, 0.57)
      game.shake = 0.25
      e.state = 'recover'
      e.time = 0.83
      e.wait = 2.14
    }
    return
  }
  if (e.wait <= 0 && visible && d < 16) {
    e.state = 'leap'
    e.time = 1.15
    e.aim = a
    e.fromX = e.x
    e.fromZ = e.z
    let reach = min(13, d)
    while (
      reach > 0.1 &&
      (blocked(e.x + sin(a) * reach, e.z + cos(a) * reach, radius[t]) ||
        !clear(e.x, e.z, e.x + sin(a) * reach, e.z + cos(a) * reach, radius[t]))
    )
      reach -= 0.1
    reach = max(0, reach)
    e.tx = e.x + sin(a) * reach
    e.tz = e.z + cos(a) * reach
    note('Бали · Выйди из круга!', 1.1)
    play(160, 0.5, 0.12, 'triangle', 550)
  } else if (d > 2 || !visible) steer(e, game.p, dt, 1.23)
}
