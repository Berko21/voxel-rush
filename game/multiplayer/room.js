import { start, stop } from '../engine/session.js'
import { game } from '../engine/state.js'
import { link } from './link.js'
import { packet, readInput, readState } from './sync.js'
import { guest } from './team.js'
import { $, hide, modal, show, toast } from '../ui/dom.js'
import { menu } from '../ui/menu.js'
import { showSkins, skins } from '../ui/skins.js'

export async function exchange(action, session, packet) {
  const res = await fetch('/api/room', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, code: session.code, key: session.key, packet }, (_, v) =>
      typeof v === 'number' ? Math.round(v * 1000) / 1000 : v,
    ),
    signal: AbortSignal.timeout(7000),
    keepalive: action === 'leave',
  })
  if (!res.ok) throw Error(String(res.status))
  const data = await res.json()
  if (data.packet) data.packet = JSON.parse(data.packet)
  return data
}
export function leaveRoom() {
  const old = game.room
  game.room = null
  old?.link?.close()
  if (old?.key) exchange('leave', old, {}).catch(() => {})
}
export function disconnect(msg) {
  const done = game.mode === 'dead'
  leaveRoom()
  if (!done) {
    stop('menu')
    menu()
    toast(msg)
  }
}
export function peerProfile(a) {
  if (
    !a ||
    typeof a.nick !== 'string' ||
    !/^[-\p{L}\p{N}_ .]{1,16}$/u.test(a.nick) ||
    ![0, 1, 2, 3].includes(a.skin) ||
    ![0, 1, 2, 3].includes(a.gun)
  )
    throw Error('profile')
  return { nick: a.nick, skin: a.skin, gun: a.gun, touch: !!a.touch }
}
export async function connect(action, code) {
  if (action === 'join' && !/^[0-9A-F]{8}$/.test(code)) {
    toast('Нужен код из 8 символов')
    return
  }
  if (
    action === 'join' &&
    game.touch &&
    !document.fullscreenElement &&
    document.documentElement.requestFullscreen
  )
    document.documentElement
      .requestFullscreen()
      .then(() => screen.orientation?.lock?.('landscape'))
      .catch(() => {})
  const session = (game.room = {
    code,
    side: action === 'create' ? 'host' : 'guest',
    me: { nick: game.activeName, skin: game.skinIndex, gun: game.first, touch: game.touch },
    actions: { reload: 0, grenade: 0, slot: game.first, shot: 0 },
    ack: { reload: 0, grenade: 0, shot: 0 },
  })
  modal('<h2>Подключение…</h2>', menu)
  try {
    const data = await exchange(action, session, { profile: session.me })
    if (game.room !== session) return
    session.code = data.code
    session.key = data.key
    session.socket = data.socket === true
    session.last = performance.now()
    if (data.packet) session.peer = peerProfile(data.packet.profile)
    modal(
      '<h2>Комната</h2><div class="big" id="code"></div><p id="who">Ждём второго игрока…</p><button class="orange" id="invite">Скопировать ссылку</button><button id="begin" hidden>Начать бой</button><button id="ok">Выйти</button>',
      menu,
    )
    $('code').textContent = session.code
    $('invite').onclick = async () => {
      const url = location.origin + '/?room=' + session.code
      try {
        await navigator.clipboard.writeText(url)
        toast('Ссылка скопирована')
      } catch {
        prompt('Приглашение', url)
      }
    }
    $('begin').onclick = () => {
      if (session.peer && !guest()) {
        hide()
        start()
      }
    }
    session.link = link(session, {
      snapshot: () => packet(session),
      exchange: (msg) => exchange(session.side, session, msg),
      active: () => session.active && game.mode === 'play',
      peer: (profile) => {
        session.peer = peerProfile(profile)
        lobby(session)
      },
      receive: (s) => {
        if (guest()) readState(session, s)
        else if (session.active) readInput(session, s)
      },
      lost: () => disconnect('Напарник вышел или связь потеряна'),
    })
    if (session.peer) lobby(session)
  } catch (err) {
    if (game.room === session) {
      leaveRoom()
      showSkins(false, code)
      toast(
        err.message === '409' ? 'Комната занята или закрыта' : 'Ошибка подключения. Попробуй ещё раз',
      )
    }
  }
}
export function lobby(q) {
  if (q.active) return
  $('who').textContent =
    q.peer.nick + ' · ' + skins[q.peer.skin] + (guest() ? ' · Ждём старта' : ' · Готов')
  show('begin', !guest())
  show('invite', false)
}
