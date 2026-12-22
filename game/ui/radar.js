import { PI, abs, hypot, max, min } from '../engine/math.js'
import { game } from '../engine/state.js'
import { obstacles } from '../maps/city.js'
import { $ } from './dom.js'

export const map = $('radar').getContext('2d')
export function radar() {
  map.clearRect(0, 0, 192, 192)
  map.save()
  map.translate(96, 96)
  map.rotate(-game.p.yaw)
  const dx = (x) => (x - game.p.x) * 4.25,
    dz = (z) => (game.p.z - z) * 4.25
  map.fillStyle = '#9aa9bd'
  for (const o of obstacles)
    if (abs(o.x - game.p.x) < 32 && abs(o.z - game.p.z) < 32)
      map.fillRect(dx(o.x) - o.w * 4.25, dz(o.z) - o.d * 4.25, max(2, o.w * 8.5), max(2, o.d * 8.5))
  for (const o of game.loot) {
    map.fillStyle = ['#68ffc4', '#ffdb42', '#a8ed40'][o.k]
    map.fillRect(dx(o.x) - 4, dz(o.z) - 4, 8, 8)
    if (o.home != null) {
      const x = dx(o.x),
        z = dz(o.z),
        f = min(1, 80 / max(1, hypot(x, z)))
      map.fillRect(x * f - 2, z * f - 7, 4, 14)
      map.fillRect(x * f - 7, z * f - 2, 14, 4)
    }
  }
  for (const e of game.enemies) {
    const x = dx(e.x),
      z = dz(e.z),
      f = min(1, 85 / (hypot(x, z) || 1))
    map.fillStyle = e.type >= 3 ? '#ffb739' : e.type === 1 ? '#fb81ef' : '#ff4949'
    map.beginPath()
    map.arc(x * f, z * f, e.type > 2 ? 9 : 5, 0, 2 * PI)
    map.fill()
  }
  if (game.friend) {
    const x = dx(game.friend.x),
      z = dz(game.friend.z),
      f = min(1, 83 / max(1, hypot(x, z)))
    map.fillStyle = '#3ffffa'
    map.fillRect(x * f - 6, z * f - 6, 12, 12)
  }
  map.restore()
  map.beginPath()
  map.moveTo(96, 82)
  map.lineTo(86, 106)
  map.lineTo(96, 102)
  map.lineTo(106, 106)
  map.closePath()
  map.fillStyle = 'white'
  map.fill()
}
