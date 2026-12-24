import { steer } from '../enemies/navigation.js'
import { crunch, play } from '../engine/audio.js'
import { PI, abs, clamp, cos, hypot, sin } from '../engine/math.js'
import { game } from '../engine/state.js'
import { note } from '../ui/dom.js'

export function chinazavr(e, dt, d, a, visible) {
  if (e.state === 'jump') {
    const phase = clamp(1 - e.time / 0.95, 0, 1)
    e.y = sin(phase * PI) * 1.36
    if (e.time > 0) {
      if (phase < 0.56 && d > 3.5) steer(e, game.p, dt, 2.3)
      if (phase < 0.59 && e.cycle !== 2) e.aim = a
      return
    }
    e.y = 0
    e.state = 'recover'
    e.time = 0.52
    let high = e.cycle === 2
    game.rings.push({
      x: e.x,
      z: e.z,
      radius: 0,
      sourceId: e.id,
      high,
      angle: e.aim,
      hit: 0,
      power: e.power + (high ? 10 : 0),
    })
    play(high ? 95 : 142, 0.5, 0.21, 'sawtooth', 24)
    crunch(0.36, 0.52, 950)
    game.shake = 0.21
    e.cycle = (e.cycle + 1) % 3
    e.wait = e.cycle === 0 ? 2.8 : 1.38
    return
  }
  if (d < 15 && visible && e.wait <= 0) {
    e.state = 'jump'
    e.time = 0.95
    e.aim = a
    note(
      e.cycle === 2
        ? 'Высокая волна · Встань в зелёный сектор'
        : 'Топот ' + (e.cycle + 1) + ' / 3 · Прыгай!',
      1.45,
    )
    play(175, 0.39, 0.117, 'square', e.cycle === 2 ? 730 : 350)
  } else if (d > 2.5 || !visible) steer(e, game.p, dt, 1.48)
}
export function shockHit(r, p) {
  const u = p.x - r.x,
    v = p.z - r.z,
    d = hypot(u, v)
  if (abs(r.radius - d) > 0.35 + r.radius * 0.035) return false
  if (!r.high) return p.y < 0.48
  return sin(r.angle) * u + cos(r.angle) * v < d * 0.852
}
