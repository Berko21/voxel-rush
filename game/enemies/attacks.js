import { hypot, max } from '../engine/math.js'
import { game } from '../engine/state.js'

export function shootAt(e, y, speed, damage, water = false) {
  const dx = e.tx - e.x,
    dz = e.tz - e.z,
    dy = e.ty - y,
    k = speed / max(0.1, hypot(dx, dy, dz))
  game.bullets.push({
    x: e.x,
    y,
    z: e.z,
    vx: dx * k,
    vy: dy * k,
    vz: dz * k,
    age: 0,
    enemy: true,
    bossShot: e.type > 2,
    sourceId: e.id,
    damage,
    water,
    angle: e.aim,
  })
}
export function aimAt(e, a) {
  e.aim = a
  e.tx = game.p.x
  e.tz = game.p.z
  e.ty = game.p.y + 1
}
