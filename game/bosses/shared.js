import { sweep } from '../balance/enemies.js'
import { bali } from './bali.js'
import { chinazavr } from './chinazavr.js'
import { ernarius } from './ernarius.js'
import { kirillitsa } from './kirillitsa.js'
import { crunch, play } from '../engine/audio.js'
import { harm } from '../engine/damage.js'
import { atan2, cos, hypot } from '../engine/math.js'
import { clear } from '../maps/city.js'
import { team } from '../multiplayer/team.js'

export function bossTick(e, dt, d, a, visible) {
  const t = e.type
  e.time -= dt
  if (e.state === 'swing') {
    if (e.time <= 0) {
      e.swing = 0.31
      for (const v of team()) {
        let x = v.x - e.x,
          z = v.z - e.z
        if (
          hypot(x, z) < (t === 4 ? sweep : 2.72) &&
          cos(atan2(x, z) - e.aim) > 0.03 &&
          clear(e.x, e.z, v.x, v.z, 0.04, 1, 1 + v.y)
        )
          harm(e.power, v, e.id)
      }
      play(t === 4 ? 820 : 145, 0.25, 0.103, t === 4 ? 'triangle' : 'sawtooth', 68)
      crunch(0.21, 0.28, t === 4 ? 2900 : 620)
      e.state = 'recover'
      e.time = t === 4 ? 0.57 : 0.4
      e.wait = 1.3
    }
    return
  }
  if (e.state === 'recover') {
    if (e.time <= 0) e.state = 'walk'
    return
  }
  switch (t) {
    case 3:
      return ernarius(e, dt, d, a, visible)
    case 4:
      return kirillitsa(e, dt, d, a, visible)
    case 5:
      return chinazavr(e, dt, d, a, visible)
    case 6:
      return bali(e, dt, d, a, visible)
  }
}
