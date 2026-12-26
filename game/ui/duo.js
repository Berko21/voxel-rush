import { game } from '../engine/state.js'
import { kinds, marker } from '../multiplayer/markers.js'
import { canHelp } from '../multiplayer/rescue.js'
import { guest } from '../multiplayer/team.js'
import { $, put, show } from './dom.js'

export function duoHud() {
  const p = game.p, ally = game.friend
  show('partner', !!ally)
  show('markTarget', !!ally && game.touch && (p.hp > 0 || p.down > 0))
  const nearby = canHelp(p, ally)
  show('helpAlly', nearby)
  show('markers', !!ally)
  if (!ally) return []
  const down = p.hp <= 0 ? p : ally.hp <= 0 ? ally : null
  const pct = Math.floor((down?.progress || 0) * 100)
  if (nearby) $('helpAlly').textContent = (game.touch ? 'Удерживай' : 'Удерживай E') + ' · Поднять ' + pct + '%'
  const distance = o => Math.round(Math.hypot(o.x - p.x, o.z - p.z)) + ' м'
  $('partner').textContent = down?.down > 0 ?
    '✚ ' + (down === p ? 'Ты ранен' : ally.nick + ' · ' + distance(ally)) + ' · ' +
      Math.ceil(down.down) + ' с' + (pct ? ' · ' + pct + '%' : '') :
    p.hp <= 0 ? 'Вернёшься после волны' :
      ally.nick + ' · ' + (ally.hp > 0 ? Math.ceil(ally.hp) + ' HP' : 'выбыл')
  $('partner').classList.toggle('injured', down?.down > 0)
  const marks = [p, ally].map(v => guest() ? v.ping : marker(v))
  put('markers', marks.map((m, i) => m ?
    '<span>' + (i ? '◆ ' : '◇ ') + kinds[m.kind] + ' · ' + distance(m) + '</span>' : '').join(''))
  return marks
}
