import { duoHud } from './duo.js'
import { jackpotTime, safeRadius, outside, labels, bossPace, survival } from '../balance/events.js'
import { armorLimit } from '../balance/perks.js'
import { hints, names, plan, sweep } from '../balance/enemies.js'
import { guns } from '../balance/weapons.js'
import { atan2, ceil, cos, floor, hypot, max } from '../engine/math.js'
import { clock } from '../engine/session.js'
import { game } from '../engine/state.js'
import { $, put, show } from './dom.js'
import { discovery } from '../upgrades/collection.js'
import { radar } from './radar.js'

function eventText() {
  if (game.event === 'anomaly') return 'Смена через ' + ceil(10-game.eventTime%10) + ' с'
  if (game.event === 'jackpot') return game.jackpotWon ? 'Джекпот · Награда получена' :
    game.eventTime >= jackpotTime ? 'Бегун сбежал' : 'Джекпот · ' + ceil(jackpotTime-game.eventTime) + ' с'
  if (game.event === 'radiation' && game.zone) {
    const radius = safeRadius(game.zone,game.eventTime)
    if (outside(game.zone,game.eventTime,game.p))
      return 'Газ! До круга ' + ceil(hypot(game.p.x-game.zone.x,game.p.z-game.zone.z)-radius) + ' м'
    return 'Безопасный радиус · ' + ceil(radius) + ' м'
  }
  return labels[game.event]
}

export function drawHud(nearest, angle) {
  const marks = duoHud()
  const mapVisible = game.event !== 'fog' || game.rest > 0
  show('radar', mapVisible)
  if (mapVisible) radar(marks)
  const unlocked = discovery(game.hero, game.elapsed)
  show('unlock', !!unlocked)
  if (unlocked) put('unlock', '◆ Синергия открыта · ' + unlocked.name + ' · ' + unlocked.text)
  const danger = game.enemies.find(
    (e) =>
      e.state === 'swing' &&
      e.type === 4 &&
      hypot(game.p.x - e.x, game.p.z - e.z) < sweep &&
      cos(atan2(game.p.x - e.x, game.p.z - e.z) - e.aim) > 0.03,
  )
  show('evade', !!danger)
  if (danger) $('evade').textContent = 'Выйди из зоны · ' + max(0.1, danger.time / bossPace).toFixed(1) + ' с'
  const a = game.ammo[game.slot]
  put(
    'health',
    '<div><em>♥</em> ' +
      game.p.hp +
      ' / ' +
      game.p.max +
      '</div><div class="bar"><div style="width:' +
      (game.p.hp / game.p.max) * 100 +
      '%"></div></div><div class="blue">♦ ' +
      game.p.armor +
      ' / ' +
      armorLimit(game.p) +
      '</div><div class="bar"><div style="background:#44ceff;width:' +
      (game.p.armor / (1.5 * game.p.max)) * 100 +
      '%"></div></div>',
  )
  put(
    'stats',
    '<b>' +
      (game.rest
        ? 'Сбор · ' + ceil(game.rest) + ' с'
        : game.event === 'horde' ? 'Орда · ' + max(0,ceil(survival-game.eventTime)) + ' с'
        : 'Волна ' +
          game.stage +
          '　' +
          (game.total - game.waiting.length - game.enemies.length) +
          '/' +
          game.total) +
      '</b><br>' +
      (game.points + floor(game.elapsed) * 5) +
      ' очк.　' +
      clock(game.elapsed) +
      (game.event && !game.rest ? '<br><b>' + eventText() + '</b>' : ''),
  )
  put(
    'ammo',
    guns[game.slot].name + '<br><b>' + (game.event === 'overdrive' && !game.rest ? '∞' : game.reloading ? 'Зарядка…' : a[0] + ' / ' + a[1]) + '</b>',
  )
  put('amount', game.p.grenades + ' / 4')
  $('toss').classList.toggle('empty', game.p.grenades === 0 || game.throwWait > 0)
  let active = game.enemies.filter((e) => e.type > 2 || (['bounty','jackpot'].includes(game.event) && e.id === 1))
  put(
    'bossbar',
    active
      .map(
        (e) =>
          '<div>' +
          (game.event === 'bounty' ? 'Цель охоты' : game.event === 'jackpot' ? 'Золотой бегун' : names[e.type]) + (game.event === 'echo' && e.id === 2 ? ' · Архив' : '') +
          ' · ' +
          ceil(e.hp) +
          '<div class="bar"><div style="width:' +
          max(0, e.hp / e.max) * 100 +
          '%"></div></div></div>',
      )
      .join(''),
  )
  show('alarm', !!game.warning)
  if (game.warning) {
    const t = plan(game.stage + 1)[0]
    put(
      'alarm',
      '<span>⚠ УГРОЗА · УГРОЗА ⚠</span><strong>' +
        game.warning +
        '</strong><small>' +
        hints[t] +
        '</small>',
    )
  }
  $('vignette').style.opacity = game.hurt * 1.8
  const marker = $('ping')
  const kind = game.hit > 0 ? (game.hitKind === 2 ? 'kill' : game.hitKind === 1 ? 'head' : 'body') : ''
  if (marker.className !== kind) marker.className = kind
  if (kind) {
    marker.style.opacity = Math.min(1,game.hit*16)
    marker.style.transform = 'rotate(45deg) scale(' + (1+Math.max(0,game.hit-.09)*2.5) + ')'
  }
  $('aim').style.transform = 'scale(' + (1+game.kick*.22) + ')'
  $('threat').style.transform = 'rotate(' + angle + 'rad)'
  put('threat', nearest < 12 && cos(angle) < 0.67 ? '<b></b>' : '')
  show('message', game.info > 0 && !game.warning)
}

export function performanceLabel(fps, room) {
  const label = fps + ' FPS'
  if (!room) return label
  const ping = Number.isFinite(room.rtt) ? Math.round(room.rtt) : '…'
  return label + (room.direct ? ' · P2P · ' : room.socketActive ? ' · WS · ' : ' · Сервер · ') + ping + ' мс'
}

export function updatePerformance(now) {
  let fps = '…'
  if (game.fpsStart == null) {
    show('network', true)
  } else {
    game.fpsFrames++
    const elapsed = now - game.fpsStart
    if (elapsed < 500) return
    fps = Math.round((1000 * game.fpsFrames) / elapsed)
  }
  game.fpsStart = now
  game.fpsFrames = 0
  const status = performanceLabel(fps, game.friend && game.room)
  if ($('network').textContent !== status) $('network').textContent = status
}
