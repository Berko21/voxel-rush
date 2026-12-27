import { resetMarks } from './wall-marks.js'
import { resetImpacts } from './impacts.js'
import { results } from '../ui/results.js'
import { clearVisuals } from '../upgrades/support.js'
import { inventory } from '../upgrades/panel.js'
import { guns } from '../balance/weapons.js'
import { field } from '../enemies/navigation.js'
import { wave } from '../enemies/waves.js'
import { play, toggleSound } from './audio.js'
import { renderer } from './graphics.js'
import { floor, max } from './math.js'
import { game } from './state.js'
import { get, save } from './storage.js'
import { guest } from '../multiplayer/team.js'
import { captureMouse, resetMouse } from '../player/mouse.js'
import { bindMouseSettings, mouseSettings } from '../ui/mouse-settings.js'
import { release } from '../player/input.js'
import { $, hide, modal, note, show } from '../ui/dom.js'
import { api, ranks } from '../ui/leaderboard.js'
import { bindQuality, picker } from '../ui/quality.js'
import { fullscreen, identify, menu } from '../ui/menu.js'

export const clock = (t) =>
  String(floor(t / 60)).padStart(2, '0') + ':' + String(floor(t) % 60).padStart(2, '0')
export function stop(next) {
  game.mode = next
  release()
  resetMouse()
  if (document.pointerLockElement) document.exitPointerLock()
  show('hud', false)
}
export function over() {
  stop('dead')
  play(170, 0.7, 0.12, 'triangle', 35)
  if (game.hero?.practice) {
    modal('<h2>Полигон</h2><p>Волна ' + game.stage + ' · Убийств ' + game.kills +
      '</p>' + results() + '<p>Результат тренировки не учитывается в рейтинге.</p><button class="orange" id="ok">В меню</button>', menu)
    return
  }
  let score = game.points + floor(game.elapsed) * 5
  if (game.room) {
    modal(
      '<h2>Бой окончен</h2><div class="big">' +
        score +
        ' очков</div><p>Командный результат · Волна ' +
        game.stage +
        ' · Убийств ' +
        game.kills +
        '</p>' + results() + '<button class="orange" id="ok">В меню</button>',
      menu, true,
    )
    return
  }
  const key = 'best.' + game.activeName.toLowerCase(),
    best = max(get(key, 0), score)
  save(key, best)
  modal(
    '<h2>Игра окончена</h2><div class="big">' +
      score +
      ' очков</div><p>' +
      clock(game.elapsed) +
      ' в бою · Убийств ' +
      game.kills +
      ' · Волна ' +
      game.stage +
      '</p><p>Личный рекорд на устройстве · ' +
      best +
      '</p>' + results() + '<p class="sub" id="saved">Сохраняю результат…</p><button class="orange" id="again">Ещё раз</button><div class="two"><button id="board">Топ-5</button><button id="back">В меню</button></div>',
    menu,
  )
  $('again').onclick = start
  $('board').onclick = ranks
  $('back').onclick = menu
  const status = $('saved'),
    data = { score, seconds: floor(game.elapsed), kills: game.kills, bossKills: game.bossKills },
    name = game.activeName
  game.pending = game.round
    .then(async (game) => {
      if (!game) throw Error()
      let rows = await api({ ...data, id: game.id }),
        idx = rows.findIndex((q) => q.name.toLowerCase() === name.toLowerCase())
      status.textContent = idx < 0 ? 'Счёт сохранён · Вне топ-5' : 'Место в рейтинге · ' + (idx + 1)
    })
    .catch(() => {
      status.textContent = 'Нет связи с рейтингом. Рекорд сохранён на устройстве.'
    })
}
export function pause() {
  if (game.mode !== 'play') return
  stop('paused')
  modal(
    '<h2>Пауза</h2>' +
      (guest() ? '<p>Бой идёт. Общая пауза доступна ведущему.</p>' : '') +
      '<p>Волна ' +
      game.stage +
      ' · Броня ' +
      game.p.armor +
      ' · Убийств ' +
      game.kills +
      '</p><p>Вампиризм +' +
      game.p.vamp +
      ' HP · Урон ×' +
      game.p.damage.toFixed(2) +
      '</p><button class="orange" id="resume">Продолжить</button>' +
      (!game.touch ? mouseSettings() : '') + inventory(game.p) + '<div class="two"><button id="pauseSound">' +
      (game.sound ? 'Звук включён' : 'Звук выключен') +
      '</button><button id="pauseFull">На весь экран</button></div>' +
      '<p class="sub">Качество графики</p>' + picker +
      '<button id="exit">В меню без сохранения</button>',
    resume,
  )
  bindQuality()
  if (!game.touch) bindMouseSettings()
  $('resume').focus?.({preventScroll:true})
  $('resume').onclick = resume
  $('exit').onclick = menu
  $('pauseSound').onclick = toggleSound
  $('pauseFull').onclick = fullscreen
}
export function resume() {
  hide()
  show('hud', true)
  game.mode = 'play'
  game.last = performance.now()
  game.fpsStart = null
  if (!game.touch) captureMouse()
}
export function start() {
  game.eventHistory = {}
  game.event = ''
  game.intro = game.eventTime = 0
  game.meteors = []
  const name = identify()
  if (!name) return
  play(340, 0.13, 0.06, 'square', 670)
  show('screen', true)
  show('lobby', false)
  show('tools', false)
  game.render ??= renderer($('screen'))
  game.render.resize()
  if (game.touch && !document.fullscreenElement && document.documentElement.requestFullscreen)
    document.documentElement
      .requestFullscreen()
      .then(() => screen.orientation?.lock?.('landscape'))
      .catch(() => {})
  game.round = game.room ? null : api({ name, season: 'night02' }).catch(() => null)
  clearVisuals()
  game.offered = null
  game.p = game.hero = {
    skin: game.skinIndex,
    nick: name,
    frags: 0,
    sync: 0,
    kx: 0,
    kz: 0,
    reserve: 0,
    x: 0,
    z: -3,
    y: 0,
    vy: 0,
    yaw: 0,
    pitch: 0,
    levels: {},
    hp: 100,
    max: 100,
    speed: 5.7,
    armor: 0,
    damage: 1,
    rate: 1,
    velocity: 1,
    vamp: 0,
    immune: 0,
    grenades: 2,
  }
  game.friend = game.room
    ? { ...game.p, levels: {}, x: 1.42, nick: game.room.peer.nick, skin: game.room.peer.skin }
    : null
  if (game.room) {
    game.room.active = true
    game.room.lastRemote = performance.now()
    game.gear = {
      slot: game.room.peer.gun === 1 ? 1 : 0,
      ammo: guns.map((g) => [g.mag, g.mag * 4]),
      reloading: 0,
      cool: 0,
      throwWait: 0,
      trigger: false,
      queued: false,
      kick: 0,
      weaponDelay: 0,
    }
    if (game.room.side === 'guest') {
      game.p.x = 1.42
      game.friend.x = 0
    }
    game.hero = game.p
  }
  game.enemies = []
  game.bullets = []
  resetImpacts()
  resetMarks()
  game.handMotion = game.inspectStart = game.hotShot = game.frostShot = null
  game.barrelHeat = game.frostHeat = 0
  game.shells = []
  game.shotPhase = game.hitKind = 0
  game.particles = []
  game.loot = []
  game.slot = game.first
  game.ammo = guns.map((g) => [g.mag, g.mag * 4])
  game.elapsed =
    game.points =
    game.kills =
    game.bob =
    game.stage =
    game.kick =
    game.hit =
    game.hurt =
    game.reloading =
    game.cool =
    game.info =
    game.weaponDelay =
      0
  game.bombs = []
  game.rings = []
  game.stains = []
  game.throwWait = game.shake = game.bossKills = game.siren = 0
  field(game.p)
  if (!guest()) wave(1)
  release()
  resume()
  game.room?.link?.wake()
  note(game.touch ? 'Веди пальцем справа для обзора' : 'WASD · Мышь для обзора · ЛКМ огонь · Esc настройки', 3)
}
