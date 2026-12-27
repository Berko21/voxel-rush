import { bomber, safeRadius, meteorRadius } from '../balance/events.js'
import { PI, abs, hypot, max, min } from '../engine/math.js'
import { game } from '../engine/state.js'
import { obstacles } from '../maps/city.js'
import { $ } from './dom.js'

export const map = $('radar').getContext('2d')
export function radar(marks = []) {
  map.clearRect(0, 0, 192, 192)
  map.save()
  map.translate(96, 96)
  map.rotate(-game.p.yaw)
  const dx = (x) => (x - game.p.x) * 4.25,
    dz = (z) => (game.p.z - z) * 4.25
  if (game.event === 'radiation' && game.zone && !game.rest) {
    const x = dx(game.zone.x), z = dz(game.zone.z), f = min(1,77/max(1,hypot(x,z)))
    map.beginPath()
    map.arc(x,z,safeRadius(game.zone,game.eventTime)*4.25,0,2*PI)
    map.strokeStyle = '#c5ff46'
    map.lineWidth = 3
    map.stroke()
    map.rect(-150,-150,300,300)
    map.fillStyle = '#a3ea3166'
    map.fill('evenodd')
    map.fillStyle = '#c5ff46'
    map.fillRect(x*f-4,z*f-4,8,8)
  }
  map.fillStyle = '#9aa9bd'
  for (const o of obstacles)
    if (abs(o.x - game.p.x) < 32 && abs(o.z - game.p.z) < 32)
      map.fillRect(dx(o.x) - o.w * 4.25, dz(o.z) - o.d * 4.25, max(2, o.w * 8.5), max(2, o.d * 8.5))
  for (const o of game.loot) {
    if (game.event === 'vampire' && !game.rest && o.k === 0) continue
    if (o.k === 3) {
      const x = dx(o.x), z = dz(o.z), f = min(1,80/max(1,hypot(x,z)))
      map.fillStyle = '#60ffd7'
      map.fillRect(x*f-7,z*f-7,14,14)
      map.fillStyle = '#10322b'
      map.fillRect(x*f-5,z*f-1,10,2)
      map.fillRect(x*f-1,z*f-5,2,10)
      continue
    }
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
  for (const m of game.meteors || []) {
    map.fillStyle = m.left > 0 ? '#ff122b88' : '#ff8618bb'
    map.beginPath()
    map.arc(dx(m.x),dz(m.z),4.25*meteorRadius,0,2*PI)
    map.fill()
  }
  for (const e of game.enemies) {
    const x = dx(e.x),
      z = dz(e.z),
      f = min(1, 85 / (hypot(x, z) || 1))
    const gold = game.event === 'jackpot' && e.id === 1
    map.fillStyle = gold ? '#ffe435' : game.event === 'kamikaze' && bomber(e.id) ? '#ffefe4' : game.event === 'bounty' && e.id === 1 ? '#62ffcd' : e.type >= 3 ? '#ffb739' : e.type === 1 ? '#fb81ef' : '#ff4949'
    map.beginPath()
    map.arc(x * f, z * f, gold || e.type > 2 || (game.event === 'bounty' && e.id === 1) ? 9 : 5, 0, 2 * PI)
    map.fill()
  }
  if (game.friend) {
    const x = dx(game.friend.x),
      z = dz(game.friend.z),
      f = min(1, 83 / max(1, hypot(x, z)))
    if (game.friend.down > 0) {
      map.fillStyle = '#ff3656'
      map.fillRect(x*f-10, z*f-4, 20, 8)
      map.fillRect(x*f-4, z*f-10, 8, 20)
    } else if (game.friend.hp > 0) {
      map.fillStyle = '#3ffffa'
      map.fillRect(x * f - 6, z * f - 6, 12, 12)
    }
  }
  for (const m of marks) {
    if (!m) continue
    const x = dx(m.x), z = dz(m.z), f = min(1, 80 / max(1, hypot(x, z)))
    map.save()
    map.translate(x*f, z*f)
    map.rotate(PI/4 + game.p.yaw)
    map.strokeStyle = '#ffd454'
    map.lineWidth = 4
    map.strokeRect(-10, -10, 20, 20)
    map.restore()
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
