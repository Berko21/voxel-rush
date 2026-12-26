import { crawlSpeed } from '../balance/duo.js'
import { jump } from './input.js'
import { active } from '../balance/builds.js'
import { factor } from '../balance/perks.js'
import { abs, cos, hypot, max, sin } from '../engine/math.js'
import { game } from '../engine/state.js'
import { move } from '../maps/city.js'

export function localMotion(dt) {
  if (game.p.hp <= 0 && !game.p.down) return
  let right = game.ax + (game.keys.has('KeyD') ? 1 : 0) - (game.keys.has('KeyA') ? 1 : 0),
    forward = game.az + (game.keys.has('KeyW') ? 1 : 0) - (game.keys.has('KeyS') ? 1 : 0)
  if (game.keys.has('ArrowLeft')) game.p.yaw -= dt * 2
  if (game.keys.has('ArrowRight')) game.p.yaw += dt * 2
  let speed = (game.p.speed * dt) / max(1, hypot(right, forward))
  if (game.p.rushTime > 0) speed *= factor(game.p, 'rush')
  if (game.p.y > 0 && active(game.p, 'athlete')) speed *= 1.2
  if (game.p.down) speed = crawlSpeed * dt / max(1, hypot(right, forward))
  move(
    game.p,
    (cos(game.p.yaw) * right + sin(game.p.yaw) * forward) * speed,
    (cos(game.p.yaw) * forward - sin(game.p.yaw) * right) * speed,
    0.34,
  )
  if (abs(game.p.kx) + abs(game.p.kz) > 0.01) {
    move(game.p, game.p.kx * dt, game.p.kz * dt, 0.34)
    game.p.kx *= Math.exp(-4 * dt)
    game.p.kz *= Math.exp(-4 * dt)
  }
  game.p.vy -= dt * (game.event === 'gravity' && !game.rest ? 17 / 3 : 17)
  game.p.y = max(0, game.p.y + game.p.vy * dt)
  if (game.p.y === 0) {
    game.p.vy = 0
    game.p.airUsed = false
    if (game.keys.has('Space') || game.jumpId != null) jump()
  }
  game.bob += speed * hypot(right, forward) * 1.95
}
