import { champions } from '../assets/models.js'
import { bossHead } from '../assets/npcs.js'
import { names } from '../balance/enemies.js'
import { outside, briefing, events, introTime } from '../balance/events.js'
import { $, put } from '../ui/dom.js'
import { game } from './state.js'

const portraits = new WeakMap()
function portrait(mesh) {
  if (portraits.has(mesh)) return portraits.get(mesh)
  const src = mesh.triangles || mesh, points = []
  const stride = mesh.triangles ? 18 : 24
  for (let i = 0; i < src.length; i += stride) {
    if (stride === 24 && (src[i+1]+src[i+7]+src[i+13]+src[i+19])/4 < 1.81) continue
    points.push(...src.subarray(i, i + stride))
  }
  // Center each head independently. The old models use feet as their origin.
  const low = [Infinity, Infinity, Infinity], high = low.map(n => -n)
  for (let i = 0; i < points.length; i += 6) for (let j = 0; j < 3; j++) {
    low[j] = Math.min(low[j], points[i+j])
    high[j] = Math.max(high[j], points[i+j])
  }
  const size = Math.max(high[0]-low[0], high[1]-low[1], .01)
  for (let i = 0; i < points.length; i += 6) for (let j = 0; j < 3; j++)
    points[i+j] = (points[i+j] - (low[j]+high[j])/2) / size
  const data = new Float32Array(points)
  const head = mesh.triangles ? { triangles: data } : data
  portraits.set(mesh, head)
  return head
}
export function encounter() {
  const active = game.intro > 0
  const card = active && game.event !== 'echo'
  $('screen').classList.toggle('briefing', card)
  $('hud').classList.toggle('briefing', card)
  $('screen').classList.toggle('duel', active)
  $('screen').classList.toggle('moon', game.event === 'moon' && !game.rest)
  $('hud').classList.toggle('duel', active)
  $('screen').classList.toggle('blackout', !active && game.event === 'blackout' && !game.rest)
  $('screen').classList.toggle('gas', !!(!active && game.event === 'radiation' && !game.rest && game.zone && outside(game.zone,game.eventTime,game.p)))
  if (!active) return false
  if (card) {
    const [title, hint, tint] = events[game.event]
    const el = $('dialogue')
    el.style.color = tint
    put('dialogue', '<small>Волна ' + game.stage + ' · Событие</small><strong>' + title +
      '</strong><span>' + hint + '</span><i></i>')
    el.lastElementChild?.style.setProperty('transform', 'scaleX(' + game.intro / briefing(game.event) + ')')
    return true
  }
  const type = game.enemies[0]?.type
  const old = champions[type - 3]
  if (!old) return false
  const seconds = introTime - game.intro
  const reply = seconds >= 2
  const ratio = innerWidth / innerHeight
  const k = Math.min(.78, ratio * .54)
  const offset = Math.min(.85, ratio * .58)
  const { begin, draw, end } = game.render
  begin(0, 0, 0, 0, 0)
  for (const side of [-1, 1]) {
    const speaker = (side === 1) === reply
    const head = side === 1 ? old : bossHead(type) || old
    draw(portrait(head), side * offset, .14 + .026 * Math.sin(seconds * 4 + side), 1.86,
      Math.PI + side * .42, k * (speaker ? 1.12 : .88), true, speaker ? .045 * Math.sin(seconds * 21) : 0)
  }
  end()
  put('dialogue', '<small>' + names[type] + (reply ? ' · Архив' : ' · Сейчас') +
    '</small><strong>' + (reply ? 'Хз, походу, с шансом в 1% мы появляемся вдвоём.' : 'А ты кто такой?') + '</strong>')
  return true
}
