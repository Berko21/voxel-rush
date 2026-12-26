import { tuning as t } from '../balance/epic.js'
import { active } from '../balance/builds.js'
import { level } from '../balance/perks.js'
import { shove } from '../upgrades/epic.js'
import { bodyScale } from '../balance/events.js'
import { scale } from '../balance/enemies.js'
import { crunch, play } from '../engine/audio.js'
import { blastProps, burst, strike } from '../engine/damage.js'
import { abs, clamp, cos, hypot, sin } from '../engine/math.js'
import { game } from '../engine/state.js'
import { blocked, clear, houses } from '../maps/city.js'
import { guest } from '../multiplayer/team.js'
import { note } from '../ui/dom.js'

export function toss() {
  if (game.intro > 0) return
  if (guest()) {
    if (game.p.grenades && game.throwWait <= 0 && game.p.hp > 0) {
      game.room.actions.grenade++
      game.throwWait = 0.65
      play(640, 0.14)
      game.room.link.wake()
    }
    return
  }
  if (game.mode !== 'play' || game.throwWait > 0 || game.p.hp <= 0) return
  if (!game.p.grenades) {
    note('Нет гранат')
    return
  }
  game.p.grenades--
  game.throwWait = 0.65
  const v = clamp(game.p.pitch + 0.31, -0.8, 1.25),
    s = 14 * cos(v)
  game.bombs.push({
    gravity: level(game.p, 'gravity'),
    singularity: active(game.p, 'singularity'),
    damage: game.p.damage,
    byGuest: game.p === game.friend,
    x: game.p.x,
    y: game.p.y + 1.46,
    z: game.p.z,
    vx: sin(game.p.yaw) * s,
    vz: cos(game.p.yaw) * s,
    vy: sin(v) * 14,
    life: 1.21,
  })
  play(640, 0.14, 0.045, 'square', 116)
  crunch(0.15, 0.1, 3000)
}
export function grenadeTick(q, dt) {
  let dx = q.vx * dt,
    dz = q.vz * dt
  if (blocked(q.x + dx, q.z, 0.13, q.y)) q.vx *= -0.41
  else q.x += dx
  if (blocked(q.x, q.z + dz, 0.13, q.y)) q.vz *= -0.41
  else q.z += dz
  q.vy -= 18 * dt
  q.y += q.vy * dt
  if (q.y < 0.23) {
    q.y = 0.23
    q.vy = abs(q.vy) * 0.28
    q.vx *= 0.52
    q.vz *= 0.52
  }
  if (q.y > 5.26 && houses.some((o) => abs(o.x - q.x) < o.w && abs(o.z - q.z) < o.d)) {
    q.y = 5.26
    q.vy *= -0.58
  }
  q.life -= dt
  if (q.gravity && q.life <= t.pullTime)
    shove(q, t.pullRadius[q.gravity - 1], -dt * 10, q.singularity, q.byGuest)
  if (
    q.life > 0 && (q.gravity ||
    !game.enemies.some(
      (e) => hypot(q.x - e.x, q.y - e.y - (e.type === 1 ? 0 : scale[e.type]*bodyScale(game.event,e.type)), q.z - e.z) < .86*bodyScale(game.event,e.type),
    ))
  )
    return true
  burst(q.x, q.y, q.z, 6, 28)
  burst(q.x, q.y, q.z, 7, 18)
  play(148, 0.58, 0.32, 'sawtooth', 24)
  crunch(0.57, 0.72, 1340)
  game.shake = 0.28
  blastProps(q, 6.5, 470 * Math.sqrt(q.damage))
  for (let e of [...game.enemies]) {
    const y = e.y + (e.type === 1 ? 0 : bodyScale(game.event,e.type)),
      d = hypot(e.x - q.x, e.z - q.z, y - q.y)
    if (d < 6.5 && clear(q.x, q.z, e.x, e.z, 0.01, q.y, y))
      strike(e, (470 - 51 * d) * Math.sqrt(q.damage), e.x, y, e.z, false, q.byGuest)
  }
  return false
}
